const mongoose = require("mongoose");

const SongStatsSchema = new mongoose.Schema({
  songId: { type: String, required: true, unique: true }, // URL or identifier
  title: { type: String, required: true },
  artist: { type: String, required: true },
  playCount: { type: Number, default: 0 },
  lastPlayed: { type: Date, default: Date.now },
  addedBy: [{ type: String }], // Array of user IDs who played this song
});

// Index for leaderboard queries
SongStatsSchema.index({ playCount: -1 });
SongStatsSchema.index({ artist: 1, playCount: -1 });

module.exports = mongoose.model("SongStats", SongStatsSchema);
