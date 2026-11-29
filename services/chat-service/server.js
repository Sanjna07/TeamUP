const express = require("express");
const mongoose = require("mongoose");
const dotenv = require("dotenv");
const cors = require("cors");
const http = require("http");
const { Server } = require("socket.io");

dotenv.config();

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

app.use(cors());
app.use(express.json());

// REST endpoints for message history
app.use("/api/messages", require("./routes/messageRoutes"));

// Health check
app.get("/healthz", (req, res) => res.json({ status: "ok", service: "chat-service" }));

// ── Socket.IO: all real-time events ────────────────────────────────────────────
const { saveMessage } = require("./controllers/messageController");

io.on("connection", (socket) => {
  console.log("[Chat] User connected:", socket.id);

  socket.on("join_room", (room) => {
    socket.join(room);
    console.log(`[Chat] Socket joined room: ${room}`);
  });

  socket.on("send_message", async (data) => {
    console.log("[Chat] Message received:", data);
    const { room, sender, content, receiver, type } = data;

    const savedMsg = await saveMessage(data);
    const broadcastData = savedMsg
      ? { ...data, _id: savedMsg._id, createdAt: savedMsg.createdAt }
      : data;

    if (type === "community") {
      io.to(room).emit("receive_message", broadcastData);
    } else if (type === "personal") {
      io.to(receiver).emit("receive_message", broadcastData);
      io.to(sender._id || sender).emit("receive_message", broadcastData);
    }

    // Notification
    if (receiver) {
      io.to(receiver).emit("notification", {
        from: sender,
        content: `New ${type} message from ${sender.name}`,
        type,
        roomId: type === "community" ? room : null,
        senderId: type === "personal" ? (sender._id || sender) : null
      });
    }
  });

  socket.on("send_friend_request", (data) => {
    const { fromUser, toId } = data;
    io.to(toId).emit("notification", {
      from: fromUser,
      content: `${fromUser.name} sent you a friend request!`,
      type: "friend_request",
      fromId: fromUser._id
    });
  });

  socket.on("accept_friend_request", (data) => {
    const { fromId, toUser } = data;
    io.to(fromId).emit("notification", {
      from: toUser,
      content: `${toUser.name} accepted your friend request!`,
      type: "friend_accepted"
    });
    io.to(fromId).emit("refresh_friends");
  });

  socket.on("disconnect", () => {
    console.log("[Chat] User disconnected:", socket.id);
  });
});

// ── Database ───────────────────────────────────────────────────────────────────
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log("[Chat Service] MongoDB Connected"))
  .catch((err) => console.error("[Chat Service] MongoDB error:", err));

const PORT = process.env.PORT || 5003;
server.listen(PORT, () => console.log(`[Chat Service] Running on port ${PORT}`));
