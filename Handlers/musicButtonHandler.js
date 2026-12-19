const { getQueueId, getSongByQueueId } = require("../Utils/musicUtils");
const { updatePlayerMessage } = require("../Utils/playerUI");

module.exports = async (client, interaction) => {
  if (!interaction.isButton()) return;

  const customId = interaction.customId;
  if (!customId.startsWith("music_")) return;

  const queue = client.distube.getQueue(interaction.guild);
  const member = interaction.member;

  // Check if user is in voice channel
  if (!member.voice.channel) {
    return interaction.reply({
      content: "¡Debes estar en un canal de voz!",
      ephemeral: true,
    });
  }

  try {
    switch (customId) {
      case "music_play_pause": {
        if (!queue) {
          return interaction.reply({ content: "No hay música reproduciéndose.", ephemeral: true });
        }

        if (queue.paused) {
          queue.resume();
          await interaction.reply({ content: "▶️ Reproducción reanudada.", ephemeral: true });
        } else {
          queue.pause();
          await interaction.reply({ content: "⏸️ Reproducción pausada.", ephemeral: true });
        }
        break;
      }

      case "music_next": {
        if (!queue || queue.songs.length < 2) {
          return interaction.reply({ content: "No hay más canciones en la cola.", ephemeral: true });
        }
        queue.skip();
        await interaction.reply({ content: "⏭ Canción saltada.", ephemeral: true });
        break;
      }

      case "music_prev": {
        if (!queue || queue.songs.length < 2) {
          return interaction.reply({ content: "No hay canción anterior.", ephemeral: true });
        }
        // DisTube doesn't have built-in prev, but we can skip to previous if available
        await interaction.reply({ content: "⏮ Función anterior no disponible aún.", ephemeral: true });
        break;
      }

      case "music_shuffle": {
        if (!queue || queue.songs.length < 3) {
          return interaction.reply({ content: "Necesitas al menos 3 canciones para mezclar.", ephemeral: true });
        }
        queue.shuffle();
        await interaction.reply({ content: "🔀 Cola mezclada.", ephemeral: true });
        break;
      }

      case "music_fav": {
        if (!queue || !queue.songs[0]) {
          return interaction.reply({ content: "No hay música reproduciéndose.", ephemeral: true });
        }

        const currentSong = queue.songs[0];
        const userId = interaction.user.id;

        // Add to user's favorites playlist or create one
        const UserPlaylist = require("../Models/UserPlaylist");
        let favPlaylist = await UserPlaylist.findOne({
          userId,
          guildId: null,
          name: "Favoritas",
        });

        if (!favPlaylist) {
          favPlaylist = await UserPlaylist.create({
            userId,
            guildId: null,
            name: "Favoritas",
            description: "Mis canciones favoritas",
            isPublic: false,
            songs: [],
          });
        }

        favPlaylist.songs.push({
          songId: `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          title: currentSong.name,
          artist: currentSong.artist || "Unknown",
          url: currentSong.url || currentSong.streamURL,
          duration: currentSong.formattedDuration,
          addedAt: new Date(),
        });

        await favPlaylist.save();

        await interaction.reply({ content: "❤️ Agregado a **Favoritas**.", ephemeral: true });
        break;
      }
    }

    // Update player message after action
    try {
      const updatedQueue = client.distube.getQueue(interaction.guild);
      if (updatedQueue) {
        const guildConfig = await require("../Models/GuildConfig").findOne({
          guildId: interaction.guild.id,
        });

        if (guildConfig?.musicChannelId) {
          const musicChannel = interaction.guild.channels.cache.get(guildConfig.musicChannelId);
          if (musicChannel && guildConfig.musicChannelMessageId) {
            await updatePlayerMessage(
              updatedQueue,
              musicChannel,
              guildConfig.musicChannelMessageId
            );
          }
        }
      }
    } catch (updateError) {
      console.error("[musicButton] Error updating player:", updateError.message);
    }

  } catch (error) {
    console.error("[musicButton] Error:", error);
    if (!interaction.replied) {
      await interaction.reply({
        content: `❌ Error: ${error.message}`,
        ephemeral: true,
      });
    }
  }
};
