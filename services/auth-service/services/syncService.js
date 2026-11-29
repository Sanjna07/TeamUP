const { getNeo4jSession } = require("../config/neo4j");
const { generateUserEmbedding } = require("./embeddingService");

const syncUser = async (user) => {
  let session;
  try {
    session = getNeo4jSession();
    const embedding = await generateUserEmbedding(user);

    const params = {
      id: user._id.toString(),
      name: user.name,
      skills: user.skills || [],
      domains: user.domains || [],
      embedding: embedding || []
    };

    const query = `
      MERGE (u:User {id: $id})
      SET u.name = $name,
          u.skills = $skills,
          u.domains = $domains
          ${embedding ? ", u.embedding = $embedding" : ""}
      RETURN u
    `;

    await session.run(query, params);
    console.log(`[Auth Neo4j] Upserted User: ${user.name}`);
  } catch (error) {
    console.error(`[Auth Neo4j] Error syncing user ${user?._id}:`, error.message);
  } finally {
    if (session) await session.close();
  }
};

const syncFriendship = async (userId1, userId2) => {
  let session;
  try {
    session = getNeo4jSession();
    const params = {
      u1Id: userId1.toString(),
      u2Id: userId2.toString()
    };

    const query = `
      MATCH (u1:User {id: $u1Id})
      MATCH (u2:User {id: $u2Id})
      MERGE (u1)-[:FRIENDS_WITH]-(u2)
    `;

    await session.run(query, params);
    console.log(`[Auth Neo4j] Friends: ${userId1} <-> ${userId2}`);
  } catch (error) {
    console.error(`[Auth Neo4j] Error syncing friendship:`, error.message);
  } finally {
    if (session) await session.close();
  }
};

module.exports = { syncUser, syncFriendship };
