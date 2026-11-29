const cron = require("node-cron");
const Event = require("../models/Event");
const { fetchEventsFromSerper } = require("../services/serperServices");

exports.startEventFetcher = () => {
  // Runs every hour
  cron.schedule("0 * * * *", async () => {
    await exports.runManualFetch();
  });
  console.log("[Events] Cron job scheduled (hourly).");
};

exports.runManualFetch = async () => {
  console.log("[Events] Fetching events via Serper...");

  try {
    const events = await fetchEventsFromSerper();

    if (events && events.length > 0) {
      for (const event of events) {
        try {
          await Event.updateOne(
            { link: event.link },
            { $set: event },
            { upsert: true }
          );
        } catch (err) {
          console.error("[Events] Error updating event:", err.message);
        }
      }
      console.log(`[Events] Processed ${events.length} events ✅`);
    } else {
      console.log("[Events] No events found.");
    }

    // Remove expired events
    await Event.deleteMany({
      registrationDeadline: { $lt: new Date() }
    });
  } catch (error) {
    console.error("[Events] Fetcher error:", error);
  }
};
