const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const { checkVoiceChannel, checkQueue } = require("../../Utils/musicUtils");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("pause")
    .setDescription("Pausa la canción actual."),

  async execute(interaction) {
    console.log("[/pause] Ejecutado por:", interaction.user.tag);

    const voiceChannel = interaction.member.voice.channel;
    if (!voiceChannel) {
      return interaction.reply({ content: "Debes estar en un canal de voz.", ephemeral: true });
    }

    const queue = interaction.client.distube.getQueue(interaction);
    if (!queue) {
      return interaction.reply({ content: "No hay música reproduciéndose.", ephemeral: true });
    }

    console.log("[/pause] Queue exists, paused:", queue.paused);

    if (queue.paused) {
      return interaction.reply({ content: "⏸️ Ya está pausada.", ephemeral: true });
    }

    queue.pause();
    console.log("[/pause] Pausado exitosamente");

    await interaction.reply({ content: "⏸️ Reproducción pausada." });
  },
};
