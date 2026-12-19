const { SlashCommandBuilder, MessageFlags } = require("discord.js");
const SongStats = require("../../Models/SongStats");
const ArtistStats = require("../../Models/ArtistStats");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("play")
    .setDescription("Reproduce o encola una canción desde YouTube, Spotify o SoundCloud.")
    .addStringOption((option) =>
      option
        .setName("cancion")
        .setDescription("Nombre o URL de la canción.")
        .setRequired(true)
    ),

  async execute(interaction) {
    console.log("[/play] Ejecutado por:", interaction.user.tag, "en guild:", interaction.guildId);

    const voiceChannel = interaction.member.voice.channel;
    if (!voiceChannel) {
      console.log("[/play] Usuario no está en canal de voz");
      return interaction.reply({
        content: "¡Debes estar en un canal de voz para que pueda unirme!",
        flags: MessageFlags.Ephemeral,
      });
    }

    console.log("[/play] Canal de voz:", voiceChannel.name, "ID:", voiceChannel.id);

    const query = interaction.options.getString("cancion").trim();
    console.log("[/play] Query:", query);

    await interaction.reply({
      content: `🔍 Buscando: **${query}**...`,
      flags: MessageFlags.Ephemeral,
    });

    try {
      console.log("[/play] Llamando a distube.play...");

      await interaction.client.distube.play(voiceChannel, query, {
        textChannel: interaction.channel,
        member: interaction.member,
      });
      await interaction.editReply({ content: "Pista enviada al reproductor." }).catch(() => {});
    } catch (error) {
      console.error("[/play]", error.errorCode ?? error.name);
      await interaction.editReply({
        content: error.errorCode === "NO_RESULT"
          ? "No se encontraron resultados. Prueba con otro nombre o enlace."
          : "No pude reproducir la pista. Prueba con otra fuente.",
      });
    }
  },

  // Post-play hook to track stats (called from DisTube playSong event)
  async trackStats(song, userId) {
    try {
      // Update song stats
      await SongStats.findOneAndUpdate(
        { songId: song.url || song.id },
        {
          $inc: { playCount: 1 },
          $set: { title: song.name, artist: song.artist || "Unknown", lastPlayed: new Date() },
          $addToSet: { addedBy: userId },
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
    } catch (error) {
      console.error("[Stats] Error tracking song:", error.message);
    }
  },
};
