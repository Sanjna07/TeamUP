const express = require("express");
const mongoose = require("mongoose");
const dotenv = require("dotenv");
const cors = require("cors");

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

app.use("/api/matchmaking", require("./routes/matchmakingRoutes"));

app.get("/healthz", (req, res) => res.json({ status: "ok", service: "matchmaking-service" }));

const { initNeo4j } = require("./config/neo4j");

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("[Matchmaking Service] MongoDB Connected");
    initNeo4j();
  })
  .catch((err) => console.error("[Matchmaking Service] MongoDB error:", err));

const PORT = process.env.PORT || 5004;
app.listen(PORT, () => console.log(`[Matchmaking Service] Running on port ${PORT}`));
