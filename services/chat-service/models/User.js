// Minimal User model so Message.populate("sender") works
// chat-service shares the same MongoDB Atlas DB as auth-service
const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  name: String,
  profileImage: String
}, { strict: false });

module.exports = mongoose.model("User", userSchema);
