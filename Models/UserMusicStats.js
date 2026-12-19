const { Schema, model } = require("mongoose");

const UserMusicStatsSchema = new Schema(
  {
    userId: { type: String, required: true, index: true },
    guildId: { type: String, required: true, index: true },

    songsPlayed: [{
      title: { type: String, required: true },
      url: { type: String, required: true },
      duration: { type: String, default: "??:??" },
      playCount: { type: Number, default: 1 },
      lastPlayed: { type: Date, default: Date.now },
    }],

    totalPlayTime: { type: Number, default: 0 },
  },
  { timestamps: true }
);

UserMusicStatsSchema.index({ userId: 1, guildId: 1 }, { unique: true });

UserMusicStatsSchema.statics.recordPlay = async function (userId, guildId, song) {
  let stats = await this.findOne({ userId, guildId });

  if (!stats) {
    stats = await this.create({
      userId,
      guildId,
      songsPlayed: [{
        title: song.title,
        url: song.url,
        duration: song.duration,
        playCount: 1,
      }],
    });
  } else {
    const existingSong = stats.songsPlayed.find((s) => s.url === song.url);

    if (existingSong) {
      existingSong.playCount += 1;
      existingSong.lastPlayed = new Date();
    } else {
      stats.songsPlayed.push({
        title: song.title,
        url: song.url,
        duration: song.duration,
        playCount: 1,
      });
    }

    await stats.save();
  }

  return stats;
};

UserMusicStatsSchema.statics.getTopSongs = async function (userId, guildId, limit = 10) {
  const stats = await this.findOne({ userId, guildId }).lean();

  if (!stats || !stats.songsPlayed.length) return [];

  return stats.songsPlayed
    .sort((a, b) => b.playCount - a.playCount)
    .slice(0, limit);
};

module.exports = model("UserMusicStats", UserMusicStatsSchema);
