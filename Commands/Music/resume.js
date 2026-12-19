const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const { checkVoiceChannel, checkQueue } = require("../../Utils/musicUtils");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("resume")
    .setDescription("Reanuda la canción pausada."),

  async execute(interaction) {
    console.log("[/resume] Ejecutado por:", interaction.user.tag);

    const voiceChannel = interaction.member.voice.channel;
    if (!voiceChannel) {
      return interaction.reply({ content: "Debes estar en un canal de voz.", ephemeral: true });
    }

    const queue = interaction.client.distube.getQueue(interaction);
    if (!queue) {
      return interaction.reply({ content: "No hay música reproduciéndose.", ephemeral: true });
    }

    console.log("[/resume] Queue exists, paused:", queue.paused);

    if (!queue.paused) {
      return interaction.reply({ content: "▶️ Ya está reproduciendo.", ephemeral: true });
    }

    queue.resume();
    console.log("[/resume] Reanudado exitosamente");

    await interaction.reply({ content: "▶️ Reproducción reanudada." });
  },
};
