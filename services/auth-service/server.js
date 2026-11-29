const express = require("express");
const mongoose = require("mongoose");
const dotenv = require("dotenv");
const cors = require("cors");

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

// Routes
app.use("/api/auth", require("./routes/authRoutes"));

// Health check
app.get("/healthz", (req, res) => res.json({ status: "ok", service: "auth-service" }));

// Connect DB then start Neo4j
const { initNeo4j } = require("./config/neo4j");

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("[Auth Service] MongoDB Connected");
    initNeo4j();
  })
  .catch((err) => console.error("[Auth Service] MongoDB error:", err));

const PORT = process.env.PORT || 5001;
app.listen(PORT, () => console.log(`[Auth Service] Running on port ${PORT}`));
