const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const UserPlaylist = require("../../Models/UserPlaylist");
const { checkVoiceChannel } = require("../../Utils/musicUtils");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("playlist")
    .setDescription("Gestiona tus playlists personales")
    .addSubcommand((sub) =>
      sub
        .setName("create")
        .setDescription("Crea una nueva playlist")
        .addStringOption((option) =>
          option.setName("nombre").setDescription("Nombre de la playlist").setRequired(true)
        )
        .addStringOption((option) =>
          option.setName("descripcion").setDescription("Descripción de la playlist")
        )
        .addBooleanOption((option) =>
          option.setName("publica").setDescription("¿Hacer la playlist pública?")
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName("add")
        .setDescription("Agrega una canción a tu playlist")
        .addStringOption((option) =>
          option.setName("playlist").setDescription("Nombre de la playlist").setRequired(true)
        )
        .addStringOption((option) =>
          option.setName("cancion").setDescription("Nombre o URL de la canción").setRequired(true)
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName("remove")
        .setDescription("Elimina una canción de tu playlist")
        .addStringOption((option) =>
          option.setName("playlist").setDescription("Nombre de la playlist").setRequired(true)
        )
        .addIntegerOption((option) =>
          option.setName("id").setDescription("ID de la canción a eliminar").setRequired(true)
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName("list")
        .setDescription("Lista tus playlists o canciones en una playlist")
        .addStringOption((option) =>
          option.setName("playlist").setDescription("Nombre de la playlist (opcional)")
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName("delete")
        .setDescription("Elimina una playlist completa")
        .addStringOption((option) =>
          option.setName("playlist").setDescription("Nombre de la playlist").setRequired(true)
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName("play")
        .setDescription("Reproduce una playlist completa")
        .addStringOption((option) =>
          option.setName("playlist").setDescription("Nombre de la playlist").setRequired(true)
        )
    ),

  async execute(interaction) {
    const subcommand = interaction.options.getSubcommand();
    const userId = interaction.user.id;

    try {
      if (subcommand === "create") {
        const name = interaction.options.getString("nombre");
        const description = interaction.options.getString("descripcion") || "";
        const isPublic = interaction.options.getBoolean("publica") || false;

        // Check if playlist already exists
        const exists = await UserPlaylist.findOne({
          userId,
          guildId: null, // Global playlists
          name,
        });

        if (exists) {
          return interaction.reply({
            content: `❌ Ya tienes una playlist llamada **${name}**.`,
            ephemeral: true,
          });
        }

        await UserPlaylist.create({
          userId,
          guildId: null,
          name,
          description,
          isPublic,
          songs: [],
        });

        return interaction.reply({
          content: `✅ Playlist **${name}** creada exitosamente!`,
          ephemeral: true,
        });
      }

      if (subcommand === "add") {
        const playlistName = interaction.options.getString("playlist");
        const songQuery = interaction.options.getString("cancion");

        const playlist = await UserPlaylist.findOne({
          userId,
          guildId: null,
          name: playlistName,
        });

        if (!playlist) {
          return interaction.reply({
            content: `❌ No se encontró la playlist **${playlistName}**.`,
            ephemeral: true,
          });
        }

        // Add song to playlist
        const songId = `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        playlist.songs.push({
          songId,
          title: songQuery, // Will be updated when played
          artist: "Unknown",
          url: songQuery,
          duration: "0:00",
          addedAt: new Date(),
        });

        await playlist.save();

        return interaction.reply({
          content: `✅ Canción agregada a **${playlistName}** con ID #${playlist.songs.length}.`,
          ephemeral: true,
        });
      }

      if (subcommand === "remove") {
        const playlistName = interaction.options.getString("playlist");
        const songId = interaction.options.getInteger("id");

        const playlist = await UserPlaylist.findOne({
          userId,
          guildId: null,
          name: playlistName,
        });

        if (!playlist) {
          return interaction.reply({
            content: `❌ No se encontró la playlist **${playlistName}**.`,
            ephemeral: true,
          });
        }

        if (songId < 1 || songId > playlist.songs.length) {
          return interaction.reply({
            content: `❌ ID inválido. La playlist tiene ${playlist.songs.length} canciones.`,
            ephemeral: true,
          });
        }

        playlist.songs.splice(songId - 1, 1);
        await playlist.save();

        return interaction.reply({
          content: `✅ Canción #${songId} eliminada de **${playlistName}**.`,
          ephemeral: true,
        });
      }

      if (subcommand === "list") {
        const playlistName = interaction.options.getString("playlist");

        if (!playlistName) {
          // List all user playlists
          const playlists = await UserPlaylist.find({ userId, guildId: null });

          if (playlists.length === 0) {
            return interaction.reply({
              content: "❌ No tienes playlists. Usa `/playlist create` para crear una.",
              ephemeral: true,
            });
          }

          const embed = new EmbedBuilder()
            .setTitle("🎵 Tus Playlists")
            .setDescription(playlists.map((p) => `**${p.name}** - ${p.songs.length} canciones`).join("\n"))
            .setColor("Blue")
            .setFooter({ text: "Usa /playlist list <nombre> para ver canciones" });

          return interaction.reply({ embeds: [embed], ephemeral: true });
        } else {
          // List songs in specific playlist
          const playlist = await UserPlaylist.findOne({
            userId,
            guildId: null,
            name: playlistName,
          });

          if (!playlist) {
            return interaction.reply({
              content: `❌ No se encontró la playlist **${playlistName}**.`,
              ephemeral: true,
            });
          }

          if (playlist.songs.length === 0) {
            return interaction.reply({
              content: `📭 La playlist **${playlistName}** está vacía.`,
              ephemeral: true,
            });
          }

          const songList = playlist.songs
            .map((song, index) => `#${index + 1} - **${song.title}** (${song.duration})`)
            .join("\n");

          const embed = new EmbedBuilder()
            .setTitle(`🎵 ${playlist.name}`)
            .setDescription(songList.substring(0, 4096))
            .addFields(
              { name: "Canciones", value: playlist.songs.length.toString(), inline: true },
              { name: "Descripción", value: playlist.description || "Sin descripción", inline: true }
            )
            .setColor("Blue")
            .setFooter({ text: "Usa /playlist remove <playlist> <id> para eliminar" });

          return interaction.reply({ embeds: [embed], ephemeral: true });
        }
      }

      if (subcommand === "delete") {
        const playlistName = interaction.options.getString("playlist");

        const result = await UserPlaylist.deleteOne({
          userId,
          guildId: null,
          name: playlistName,
        });

        if (result.deletedCount === 0) {
          return interaction.reply({
            content: `❌ No se encontró la playlist **${playlistName}**.`,
            ephemeral: true,
          });
        }

        return interaction.reply({
          content: `✅ Playlist **${playlistName}** eliminada exitosamente.`,
          ephemeral: true,
        });
      }

      if (subcommand === "play") {
        const playlistName = interaction.options.getString("playlist");

        const playlist = await UserPlaylist.findOne({
          userId,
          guildId: null,
          name: playlistName,
        });

        if (!playlist) {
          return interaction.reply({
            content: `❌ No se encontró la playlist **${playlistName}**.`,
            ephemeral: true,
          });
        }

        if (playlist.songs.length === 0) {
          return interaction.reply({
            content: `📭 La playlist **${playlistName}** está vacía.`,
            ephemeral: true,
          });
        }

        const voiceChannel = interaction.member.voice.channel;
        if (!voiceChannel) {
          return interaction.reply({
            content: "¡Debes estar en un canal de voz!",
            ephemeral: true,
          });
        }

        await interaction.reply({
          content: `🎵 Reproduciendo playlist **${playlistName}** (${playlist.songs.length} canciones)...`,
          ephemeral: true,
        });

        // Play first song
        const firstSong = playlist.songs[0];
        await interaction.client.distube.play(voiceChannel, firstSong.url, {
          textChannel: interaction.channel,
          member: interaction.member,
        });

        // TODO: Add remaining songs to queue
      }
    } catch (error) {
      console.error("[/playlist] Error:", error);
      return interaction.reply({
        content: `❌ Error: ${error.message}`,
        ephemeral: true,
      });
    }
  },
};