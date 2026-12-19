const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const { checkVoiceChannel, checkQueue } = require("../../Utils/musicUtils");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("volume")
    .setDescription("Cambia el volumen de reproducción.")
    .addIntegerOption((option) =>
      option
        .setName("valor")
        .setDescription("Volumen de 0 a 100.")
        .setRequired(true)
        .setMinValue(0)
        .setMaxValue(100)
    ),

  async execute(interaction) {
    console.log("[/volume] Ejecutado por:", interaction.user.tag);

    const voiceChannel = interaction.member.voice.channel;
    if (!voiceChannel) {
      return interaction.reply({ content: "Debes estar en un canal de voz.", ephemeral: true });
    }

    const queue = interaction.client.distube.getQueue(interaction);
    if (!queue) {
      return interaction.reply({ content: "No hay música reproduciéndose.", ephemeral: true });
    }

    const volume = interaction.options.getInteger("valor");
    console.log("[/volume] Setting volume to:", volume);
    queue.setVolume(volume);

    await interaction.reply({ content: `🔊 Volumen establecido a **${volume}%**` });
  },
};
