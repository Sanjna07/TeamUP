const { getNeo4jSession } = require("../config/neo4j");

const syncRoom = async (room) => {
  let session;
  try {
    session = getNeo4jSession();
    const params = {
      id: room._id.toString(),
      name: room.name,
      domain: room.domain
    };

    const query = `
      MERGE (r:Room {id: $id})
      SET r.name = $name, r.domain = $domain
      RETURN r
    `;

    await session.run(query, params);
    console.log(`[Room Neo4j] Upserted Room: ${room.name}`);
  } catch (error) {
    console.error(`[Room Neo4j] Error syncing room:`, error.message);
  } finally {
    if (session) await session.close();
  }
};

const syncRoomJoin = async (userId, roomId) => {
  let session;
  try {
    session = getNeo4jSession();
    const params = {
      userId: userId.toString(),
      roomId: roomId.toString()
    };

    const query = `
      MATCH (u:User {id: $userId})
      MATCH (r:Room {id: $roomId})
      MERGE (u)-[:JOINED_ROOM]->(r)
    `;

    await session.run(query, params);
    console.log(`[Room Neo4j] User ${userId} joined Room ${roomId}`);
  } catch (error) {
    console.error(`[Room Neo4j] Error syncing room join:`, error.message);
  } finally {
    if (session) await session.close();
  }
};

module.exports = { syncRoom, syncRoomJoin };
