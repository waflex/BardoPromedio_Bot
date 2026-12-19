const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const { checkVoiceChannel, checkQueue } = require("../../Utils/musicUtils");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("stop")
    .setDescription("Detiene la reproducción y limpia la cola."),

  async execute(interaction) {
    console.log("[/stop] Ejecutado por:", interaction.user.tag);

    const voiceChannel = interaction.member.voice.channel;
    if (!voiceChannel) {
      return interaction.reply({ content: "Debes estar en un canal de voz.", ephemeral: true });
    }

    const queue = interaction.client.distube.getQueue(interaction);
    if (!queue) {
      return interaction.reply({ content: "No hay música reproduciéndose.", ephemeral: true });
    }

    console.log("[/stop] Stopping queue:", queue.id);
    queue.stop();

    await interaction.reply({ content: "⏹️ Reproducción detenida y cola limpiada." });
  },
};
