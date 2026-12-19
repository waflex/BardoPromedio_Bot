const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const { checkVoiceChannel, checkQueue } = require("../../Utils/musicUtils");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("autoplay")
    .setDescription("Activa o desactiva la reproducción automática."),

  async execute(interaction) {
    console.log("[/autoplay] Ejecutado por:", interaction.user.tag);

    const voiceChannel = interaction.member.voice.channel;
    if (!voiceChannel) {
      return interaction.reply({ content: "Debes estar en un canal de voz.", ephemeral: true });
    }

    const queue = interaction.client.distube.getQueue(interaction);
    if (!queue) {
      return interaction.reply({ content: "No hay música reproduciéndose.", ephemeral: true });
    }

    const autoplay = queue.toggleAutoplay();
    console.log("[/autoplay] Toggled autoplay to:", autoplay);

    await interaction.reply({ content: autoplay ? "🎲 Autoplay activado" : "🎲 Autoplay desactivado" });
  },
};
