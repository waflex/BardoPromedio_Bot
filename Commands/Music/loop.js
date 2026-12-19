const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const { checkVoiceChannel, checkQueue } = require("../../Utils/musicUtils");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("loop")
    .setDescription("Activa o desactiva el modo de repetición.")
    .addStringOption((option) =>
      option
        .setName("modo")
        .setDescription("Modo de repetición: off, song, queue")
        .setRequired(true)
        .addChoices(
          { name: "Desactivado", value: "0" },
          { name: "Repetir canción", value: "1" },
          { name: "Repetir cola", value: "2" }
        )
    ),

  async execute(interaction) {
    console.log("[/loop] Ejecutado por:", interaction.user.tag);

    const voiceChannel = interaction.member.voice.channel;
    if (!voiceChannel) {
      return interaction.reply({ content: "Debes estar en un canal de voz.", ephemeral: true });
    }

    const queue = interaction.client.distube.getQueue(interaction);
    if (!queue) {
      return interaction.reply({ content: "No hay música reproduciéndose.", ephemeral: true });
    }

    const mode = parseInt(interaction.options.getString("modo"));
    console.log("[/loop] Setting repeat mode:", mode);
    queue.setRepeatMode(mode);

    const modeText = mode === 1 ? "🔂 Repetir canción activado" : mode === 2 ? "🔁 Repetir cola activado" : "➡️ Repetición desactivada";

    await interaction.reply({ content: modeText });
  },
};
