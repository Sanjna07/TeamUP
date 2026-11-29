const neo4j = require("neo4j-driver");
require("dotenv").config();

let driver;

const initNeo4j = async () => {
  if (!process.env.NEO4J_URI || !process.env.NEO4J_USER || !process.env.NEO4J_PASSWORD) {
    console.warn("[Matchmaking Neo4j] Credentials not found. Skipping.");
    return;
  }

  try {
    driver = neo4j.driver(
      process.env.NEO4J_URI,
      neo4j.auth.basic(process.env.NEO4J_USER, process.env.NEO4J_PASSWORD)
    );
    const session = driver.session();
    await session.run("RETURN 1");
    console.log("[Matchmaking Neo4j] Connected.");
    await session.close();
  } catch (err) {
    console.error("[Matchmaking Neo4j] Init error:", err);
  }
};

const getNeo4jSession = () => {
  if (!driver) throw new Error("Neo4j Driver not initialized.");
  return driver.session();
};

const closeNeo4j = async () => {
  if (driver) await driver.close();
};

module.exports = { initNeo4j, getNeo4jSession, closeNeo4j };
