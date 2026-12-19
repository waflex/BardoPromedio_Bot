const { EmbedBuilder } = require("discord.js");
const UserMusicStats = require("../Models/UserMusicStats");
const SongStats = require("../Models/SongStats");
const ArtistStats = require("../Models/ArtistStats");
const { getQueueId } = require("../Utils/musicUtils");
const { updatePlayerMessage } = require("../Utils/playerUI");
const GuildConfig = require("../Models/GuildConfig");

module.exports = async (queue, song) => {
  console.log("[DisTube - playSong] Guild:", queue.id, "Song:", song.name, "Requested by:", song.user?.tag);

  try {
    // Get queue ID for this song
    const queueId = getQueueId(queue.id, song);

    const embed = new EmbedBuilder()
      .setTitle("▶️ Ahora reproduciendo")
      .setDescription(`**${song.name}**`)
      .addFields(
        { name: "ID en cola", value: `#${queueId}`, inline: true },
        { name: "Duración", value: song.formattedDuration, inline: true },
        { name: "Solicitado por", value: song.user ? song.user.toString() : "Desconocido", inline: true }
      )
      .setColor("Green")
      .setTimestamp();

    await queue.textChannel?.send({ embeds: [embed] });

    // Send player UI with buttons
    try {
      const guildConfig = await GuildConfig.findOne({ guildId: queue.id });

      if (guildConfig?.musicChannelId) {
        // Fixed music channel configured
        const musicChannel = queue.textChannel.guild.channels.cache.get(guildConfig.musicChannelId);
        if (musicChannel) {
          if (guildConfig.musicChannelMessageId) {
            await updatePlayerMessage(queue, musicChannel, guildConfig.musicChannelMessageId);
          } else {
            const playerMsg = await updatePlayerMessage(queue, musicChannel);
            if (playerMsg) {
              guildConfig.musicChannelMessageId = playerMsg.id;
              await guildConfig.save();
            }
          }
        }
      } else {
        // Floating message (send to text channel)
        await updatePlayerMessage(queue, queue.textChannel);
      }
    } catch (playerError) {
      console.error("[playSong] Error updating player:", playerError.message);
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
