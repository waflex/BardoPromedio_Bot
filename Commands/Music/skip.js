const { SlashCommandBuilder } = require("discord.js");
const { checkQueue } = require("../../Utils/musicUtils");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("skip")
    .setDescription("Salta a la siguiente canción en la cola"),

  async execute(interaction, client) {
    const queue = checkQueue(client, interaction);
    if (!queue) return;

    if (queue.songs.length < 2) {
      return interaction.reply({
        content: "❌ No hay más canciones en la cola para saltar.",
        ephemeral: true,
      });
    }

    try {
      queue.skip();
      await interaction.reply({
        content: "⏭ Canción saltada.",
        ephemeral: true,
      });
    } catch (error) {
      console.error("[/skip] Error:", error);
      return interaction.reply({
        content: `❌ Error al saltar: ${error.message}`,
        ephemeral: true,
      });
    }
  },
};
