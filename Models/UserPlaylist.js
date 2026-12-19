const mongoose = require("mongoose");

const SongSchema = new mongoose.Schema({
  songId: { type: String, required: true }, // URL or unique identifier
  title: { type: String, required: true },
  artist: { type: String, required: true },
  url: { type: String, required: true },
  duration: { type: String, default: "0:00" },
  thumbnail: { type: String, default: null },
  addedAt: { type: Date, default: Date.now },
});

const UserPlaylistSchema = new mongoose.Schema({
  userId: { type: String, required: true },
  guildId: { type: String, default: null }, // null = global playlist
  name: { type: String, required: true },
  description: { type: String, default: "" },
  songs: [SongSchema],
  isPublic: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

// Compound index for quick lookup
UserPlaylistSchema.index({ userId: 1, guildId: 1, name: 1 });

module.exports = mongoose.model("UserPlaylist", UserPlaylistSchema);
