const mongoose = require("mongoose");

const ArtistStatsSchema = new mongoose.Schema({
  artist: { type: String, required: true, unique: true },
  playCount: { type: Number, default: 0 },
  songCount: { type: Number, default: 0 }, // Different songs by this artist
  lastPlayed: { type: Date, default: Date.now },
  topSong: { type: String, default: null },
});

// Index for leaderboard
ArtistStatsSchema.index({ playCount: -1 });

module.exports = mongoose.model("ArtistStats", ArtistStatsSchema);
