const mongoose = require("mongoose");

const GuildConfigSchema = new mongoose.Schema({
  guildId: { type: String, required: true, unique: true },
  musicChannelId: { type: String, default: null }, // Fixed music control channel
  musicChannelMessageId: { type: String, default: null }, // Persistent player message ID
  logChannelId: { type: String, default: null },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model("GuildConfig", GuildConfigSchema);
