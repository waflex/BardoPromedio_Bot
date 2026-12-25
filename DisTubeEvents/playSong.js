const SongStats = require("../Models/SongStats");
const ArtistStats = require("../Models/ArtistStats");
const { refresh } = require("../Utils/tavern");
const MusicHistory = require("../Models/MusicHistory");

module.exports = async (queue, song) => {
  try {
    await refresh(queue);
    if (song.url) {
      await MusicHistory.record(queue.id, {
        title: song.name, url: song.url, duration: song.formattedDuration,
        requestedBy: song.user?.id || "autoplay",
        requestedByTag: song.user?.tag || "Bardo",
      }).catch(error => console.error("[Historial]", error.name));
    }
    // Track stats if we have a user
    if (song.user) {
      // New global stats tracking
      try {
        // Update song stats
        await SongStats.findOneAndUpdate(
          { songId: song.url || song.id || song.name },
          {
            $inc: { playCount: 1 },
            $set: {
              title: song.name,
              artist: song.artist || "Unknown",
              lastPlayed: new Date()
            },
            $addToSet: { addedBy: song.user.id },
          },
          { upsert: true, new: true }
        );

        // Update artist stats
        const artist = song.artist || "Unknown";
        await ArtistStats.findOneAndUpdate(
          { artist: artist },
          {
            $inc: { playCount: 1, songCount: 1 },
            $set: { lastPlayed: new Date(), topSong: song.name },
          },
          { upsert: true, new: true }
        );

        console.log(`[Stats] Tracked: ${song.name} by ${artist}`);
      } catch (statsError) {
        console.error("[DisTube - playSong] Stats error:", statsError.message);
      }
    }
  } catch (error) {
    console.error("[DisTube - playSong] Error:", error);
  }
};
