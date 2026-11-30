const { getNeo4jSession } = require("../config/neo4j");
const User = require("../models/User");

exports.getRecommendations = async (req, res) => {
  let session;
  try {
    const userId = req.user?.id || req.user?._id;
    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    let { domains, skills } = req.query;
    domains = domains ? domains.split(",") : [];
    skills = skills ? skills.split(",") : [];

    session = getNeo4jSession();

    // Hybrid Matchmaking Cypher Query (identical to monolith)
    const query = `
      MATCH (current:User {id: $userId})

      // 1. Hard Filtering
      MATCH (candidate:User)
      WHERE candidate.id <> $userId
        AND (size($domains) = 0 OR any(d IN $domains WHERE d IN candidate.domains))
        AND (size($skills) = 0 OR any(s IN $skills WHERE s IN candidate.skills))
        AND NOT (current)-[:FRIENDS_WITH]-(candidate)

      // 2. Graph Connectivity Score
      OPTIONAL MATCH (current)-[:FRIENDS_WITH]-(mutual:User)-[:FRIENDS_WITH]-(candidate)
      WITH current, candidate, count(mutual) AS mutualFriendsCount

      OPTIONAL MATCH (current)-[:JOINED_ROOM]->(r:Room)<-[:JOINED_ROOM]-(candidate)
      WITH current, candidate, mutualFriendsCount, count(r) AS sharedRoomsCount

      // 3. Vector Similarity (safe fallback to 0 if embedding missing/mismatched)
      WITH current, candidate, mutualFriendsCount, sharedRoomsCount,
           CASE
             WHEN current.embedding IS NOT NULL
              AND candidate.embedding IS NOT NULL
              AND size(current.embedding) > 0
              AND size(current.embedding) = size(candidate.embedding)
             THEN vector.similarity.cosine(current.embedding, candidate.embedding)
             ELSE 0
           END AS vectorScore

      // 4. Combined Score & Ranking
      WITH candidate, vectorScore, mutualFriendsCount, sharedRoomsCount,
           (COALESCE(vectorScore, 0) * 10) + (mutualFriendsCount * 2) + sharedRoomsCount AS finalScore
      ORDER BY finalScore DESC
      LIMIT 20

      RETURN candidate.id AS id,
             candidate.name AS name,
             candidate.skills AS skills,
             candidate.domains AS domains,
             vectorScore,
             mutualFriendsCount,
             sharedRoomsCount,
             finalScore
    `;

    const params = {
      userId: userId.toString(),
      domains: domains || [],
      skills: skills || []
    };

    const result = await session.run(query, params);

    const matches = result.records.map(record => {
      const vScore = record.get("vectorScore");
      const finalScoreRaw = record.get("finalScore");

      const vScoreNum = typeof vScore === "number" ? vScore : (vScore?.toNumber ? vScore.toNumber() : 0);
      const finalScoreNum = typeof finalScoreRaw === "number" ? finalScoreRaw : (finalScoreRaw?.toNumber ? finalScoreRaw.toNumber() : (finalScoreRaw?.low || 0));

      return {
        id: record.get("id"),
        name: record.get("name"),
        skills: record.get("skills"),
        domains: record.get("domains"),
        scores: {
          vectorSimilarity: vScoreNum,
          mutualFriends: record.get("mutualFriendsCount").toNumber(),
          sharedRooms: record.get("sharedRoomsCount").toNumber(),
          total: finalScoreNum
        }
      };
    });

    // Hydrate profile images and extras from MongoDB
    const matchIds = matches.map(m => m.id);
    const mongoData = await User.find({ _id: { $in: matchIds } }).select("profileImage personality email github linkedIn");

    const hydratedMatches = matches.map(match => {
      const dbData = mongoData.find(u => u._id.toString() === match.id);
      return {
        ...match,
        profileImage: dbData?.profileImage || null,
        personality: dbData?.personality || null,
        email: dbData?.email || null,
        github: dbData?.github || null,
        linkedIn: dbData?.linkedIn || null,
      };
    });

    res.status(200).json({ success: true, recommendations: hydratedMatches });
  } catch (error) {
    console.error("[Matchmaking] Error:", error);
    res.status(500).json({ success: false, message: error.message });
  } finally {
    if (session) await session.close();
  }
};
