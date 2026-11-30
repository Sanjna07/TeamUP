const express = require("express");
const cors = require("cors");
const { createProxyMiddleware } = require("http-proxy-middleware");

const app = express();
app.use(cors({ origin: "*" }));

app.get("/healthz", (req, res) => {
  res.json({ status: "ok", service: "gateway" });
});

const routes = [
  { path: "/api/auth", target: process.env.AUTH_SERVICE_URL },
  { path: "/api/rooms", target: process.env.ROOM_SERVICE_URL },
  { path: "/api/messages", target: process.env.CHAT_SERVICE_URL },
  { path: "/api/matchmaking", target: process.env.MATCHMAKING_SERVICE_URL },
  { path: "/api/events", target: process.env.EVENTS_SERVICE_URL },
];

for (const { path, target } of routes) {
  if (!target) continue;
  app.use(
    path,
    createProxyMiddleware({
      target,
      changeOrigin: true,
      pathRewrite: (p) => `${path}${p}`,
    })
  );
}

// WebSocket / Socket.IO proxy to chat-service
const wsProxy = process.env.CHAT_SERVICE_URL
  ? createProxyMiddleware({
      target: process.env.CHAT_SERVICE_URL,
      changeOrigin: true,
      ws: true,
      pathRewrite: (p) => `/socket.io${p}`,
    })
  : null;

if (wsProxy) {
  app.use("/socket.io", wsProxy);
}

const PORT = process.env.PORT || 10000;
const server = app.listen(PORT, () => {
  console.log(`[Gateway] Running on port ${PORT}`);
});

if (wsProxy) {
  server.on("upgrade", (req, socket, head) => {
    if (req.url.startsWith("/socket.io")) {
      wsProxy.upgrade(req, socket, head);
    }
  });
}
