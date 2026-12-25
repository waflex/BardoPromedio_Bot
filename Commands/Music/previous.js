const { SlashCommandBuilder } = require("discord.js");
const { musicQueue } = require("../../Utils/musicUtils");

module.exports = {
  data: new SlashCommandBuilder().setName("previous").setDescription("Vuelve a interpretar la canción anterior"),
  async execute(interaction) {
    const queue = await musicQueue(interaction, true);
    if (!queue) return;
    if (!queue.previousSongs.length) return interaction.reply({ content: "Todavía no hay una pieza anterior.", flags: 64 });
    await interaction.deferReply({ flags: 64 });
    await queue.previous();
    await interaction.editReply("⏮️ Volviendo a la pieza anterior.");
  },
};
