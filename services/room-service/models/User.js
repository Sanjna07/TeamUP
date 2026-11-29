// Minimal User model for population (name, profileImage, personality)
const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  name: String,
  profileImage: String,
  personality: {
    label: String,
    vector: { energy: Number, planning: Number, collaboration: Number }
  }
}, { strict: false });

module.exports = mongoose.model("User", userSchema);
