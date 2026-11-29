// Read-only reference model for profile hydration after Neo4j query
const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  profileImage: String,
  personality: {
    label: String,
    vector: { energy: Number, planning: Number, collaboration: Number }
  },
  email: String,
  github: String,
  linkedIn: String
}, { strict: false });

module.exports = mongoose.model("User", userSchema);
