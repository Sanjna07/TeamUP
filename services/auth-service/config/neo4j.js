const neo4j = require("neo4j-driver");
require("dotenv").config();

let driver;

const initNeo4j = async () => {
  if (!process.env.NEO4J_URI || !process.env.NEO4J_USER || !process.env.NEO4J_PASSWORD) {
    console.warn("[Auth Neo4j] Credentials not found. Skipping Neo4j init.");
    return;
  }

  try {
    driver = neo4j.driver(
      process.env.NEO4J_URI,
      neo4j.auth.basic(process.env.NEO4J_USER, process.env.NEO4J_PASSWORD)
    );

    const session = driver.session();
    const result = await session.run("RETURN 1 AS num");
    console.log(`[Auth Neo4j] Connected. Test=${result.records[0].get("num").toNumber()}`);

    await session.run(`CREATE CONSTRAINT user_id IF NOT EXISTS FOR (u:User) REQUIRE u.id IS UNIQUE`);
    await session.run(`CREATE CONSTRAINT room_id IF NOT EXISTS FOR (r:Room) REQUIRE r.id IS UNIQUE`);
    await session.run(`
      CREATE VECTOR INDEX user_embedding IF NOT EXISTS
      FOR (u:User) ON (u.embedding)
      OPTIONS { indexConfig: {
        \`vector.dimensions\`: 768,
        \`vector.similarity_function\`: 'cosine'
      }}
    `);

    console.log("[Auth Neo4j] Constraints and Vector Index ready.");
    await session.close();
  } catch (err) {
    console.error("[Auth Neo4j] Init error:", err);
  }
};

const getNeo4jSession = () => {
  if (!driver) throw new Error("Neo4j Driver not initialized.");
  return driver.session();
};

const closeNeo4j = async () => {
  if (driver) {
    await driver.close();
    console.log("[Auth Neo4j] Connection closed.");
  }
};

module.exports = { initNeo4j, getNeo4jSession, closeNeo4j };
