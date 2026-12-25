const { SlashCommandBuilder } = require("discord.js");
const { musicQueue } = require("../../Utils/musicUtils");
const { refresh } = require("../../Utils/tavern");

module.exports = {
  data: new SlashCommandBuilder().setName("shuffle").setDescription("Mezcla las piezas pendientes del repertorio"),
  async execute(interaction) {
    const queue = await musicQueue(interaction, true);
    if (!queue) return;
    if (queue.songs.length < 3) return interaction.reply({ content: "Necesito al menos dos piezas en espera.", flags: 64 });
    await interaction.deferReply({ flags: 64 });
    await queue.shuffle();
    await interaction.editReply("🔀 Repertorio mezclado.");
    await refresh(queue);
  },
};
