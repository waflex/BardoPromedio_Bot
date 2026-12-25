const { SlashCommandBuilder } = require("discord.js");
const { musicQueue } = require("../../Utils/musicUtils");
const { refresh } = require("../../Utils/tavern");

module.exports = {
  data: new SlashCommandBuilder().setName("seek").setDescription("Salta a un momento de la canción")
    .addIntegerOption(option => option.setName("segundos").setDescription("Posición desde el comienzo, en segundos").setMinValue(0).setRequired(true)),
  async execute(interaction) {
    const queue = await musicQueue(interaction, true);
    if (!queue) return;
    const song = queue.songs[0];
    const position = interaction.options.getInteger("segundos");
    if (song.isLive || !song.duration || position >= song.duration) return interaction.reply({ content: "Esa posición está fuera de la duración de la pista o es una emisión en directo.", flags: 64 });
    await interaction.deferReply({ flags: 64 });
    await queue.seek(position);
    await interaction.editReply(`⏩ Posición solicitada: ${position} s.`);
    await refresh(queue);
  },
};
