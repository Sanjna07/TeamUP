const express = require("express");
const mongoose = require("mongoose");
const dotenv = require("dotenv");
const cors = require("cors");

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

app.use("/api/rooms", require("./routes/roomRoutes"));

app.get("/healthz", (req, res) => res.json({ status: "ok", service: "room-service" }));

const { initNeo4j } = require("./config/neo4j");

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("[Room Service] MongoDB Connected");
    initNeo4j();
  })
  .catch((err) => console.error("[Room Service] MongoDB error:", err));

const PORT = process.env.PORT || 5002;
app.listen(PORT, () => console.log(`[Room Service] Running on port ${PORT}`));
