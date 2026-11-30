require("dotenv").config();
const mongoose = require("mongoose");
const { initNeo4j, getNeo4jSession, closeNeo4j } = require("../config/neo4j");
const { syncUser, syncFriendship } = require("../services/syncService");
const User = require("../models/User");

const runMigration = async () => {
  try {
    console.log("[Migrate] Connecting to MongoDB...");
    await mongoose.connect(process.env.MONGO_URI);
    console.log("[Migrate] MongoDB Connected. Initializing Neo4j...");
    await initNeo4j();

    const users = await User.find({});
    console.log(`[Migrate] Found ${users.length} users. Syncing...`);

    for (const user of users) {
      await syncUser(user);
    }

    console.log("[Migrate] Syncing Friendships...");
    for (const user of users) {
      if (user.friends && user.friends.length > 0) {
        for (const friendId of user.friends) {
          await syncFriendship(user._id, friendId);
        }
      }
    }

    // Read rooms collection directly so auth-service needs no Room model dependency
    const rooms = await mongoose.connection.db.collection("rooms").find({}).toArray();
    console.log(`[Migrate] Found ${rooms.length} rooms. Syncing...`);

    const session = getNeo4jSession();
    try {
      for (const room of rooms) {
        await session.run(
          `MERGE (r:Room {id: $id}) SET r.name = $name, r.domain = $domain RETURN r`,
          { id: room._id.toString(), name: room.name || "", domain: room.domain || "" }
        );
        if (room.members && room.members.length > 0) {
          for (const memberId of room.members) {
            await session.run(
              `MATCH (u:User {id: $userId}) MATCH (r:Room {id: $roomId}) MERGE (u)-[:JOINED_ROOM]->(r)`,
              { userId: memberId.toString(), roomId: room._id.toString() }
            );
          }
        }
      }
    } finally {
      await session.close();
    }

    console.log("[Migrate] Migration completed successfully!");
  } catch (err) {
    console.error("[Migrate] Migration failed:", err);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
    await closeNeo4j();
  }
};

runMigration();
