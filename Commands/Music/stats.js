const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const SongStats = require("../../Models/SongStats");
const ArtistStats = require("../../Models/ArtistStats");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("stats")
    .setDescription("Muestra estadísticas de música")
    .addSubcommand((sub) =>
      sub.setName("top-songs").setDescription("Top canciones más reproducidas")
    )
    .addSubcommand((sub) =>
      sub.setName("top-artists").setDescription("Top artistas más escuchados")
    ),

  async execute(interaction) {
    const subcommand = interaction.options.getSubcommand();

    try {
      if (subcommand === "top-songs") {
        const topSongs = await SongStats.find()
          .sort({ playCount: -1 })
          .limit(10);

        if (topSongs.length === 0) {
          return interaction.reply({
            content: "❌ No hay estadísticas de canciones aún.",
            ephemeral: true,
          });
        }

        const songList = topSongs
          .map(
            (song, index) =>
              `**${index + 1}.** ${song.title} - *${song.artist}* (${song.playCount} reproducciones)`
          )
          .join("\n");

        const embed = new EmbedBuilder()
          .setTitle("🎵 Top Canciones Más Reproducidas")
          .setDescription(songList.substring(0, 4096))
          .setColor("Gold")
          .setFooter({ text: "Estadísticas globales" })
          .setTimestamp();

        return interaction.reply({ embeds: [embed], ephemeral: true });
      }

      if (subcommand === "top-artists") {
        const topArtists = await ArtistStats.find()
          .sort({ playCount: -1 })
          .limit(10);

        if (topArtists.length === 0) {
          return interaction.reply({
            content: "❌ No hay estadísticas de artistas aún.",
            ephemeral: true,
          });
        }

        const artistList = topArtists
          .map(
            (artist, index) =>
              `**${index + 1}.** ${artist.artist} (${artist.playCount} reproducciones, ${artist.songCount} canciones)`
          )
          .join("\n");

        const embed = new EmbedBuilder()
          .setTitle("🎤 Top Artistas Más Escuchados")
          .setDescription(artistList.substring(0, 4096))
          .setColor("Green")
          .setFooter({ text: "Estadísticas globales" })
          .setTimestamp();

        return interaction.reply({ embeds: [embed], ephemeral: true });
      }
    } catch (error) {
      console.error("[/stats] Error:", error);
      return interaction.reply({
        content: `❌ Error: ${error.message}`,
        ephemeral: true,
      });
    }
  },
};
