const express = require("express");
const mongoose = require("mongoose");
const dotenv = require("dotenv");
const cors = require("cors");

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

app.use("/api/events", require("./routes/eventRoutes"));

app.get("/healthz", (req, res) => res.json({ status: "ok", service: "events-service" }));

const { startEventFetcher, runManualFetch } = require("./jobs/eventFetcher");

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("[Events Service] MongoDB Connected");
    // Start hourly cron and do an immediate fetch on boot
    startEventFetcher();
    runManualFetch();
  })
  .catch((err) => console.error("[Events Service] MongoDB error:", err));

const PORT = process.env.PORT || 5005;
app.listen(PORT, () => console.log(`[Events Service] Running on port ${PORT}`));
