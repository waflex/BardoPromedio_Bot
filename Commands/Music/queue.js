const { SlashCommandBuilder } = require("discord.js");
const { musicQueue, getQueueId } = require("../../Utils/musicUtils");
const { title } = require("../../Utils/playerUI");

module.exports = {
  data: new SlashCommandBuilder().setName("queue").setDescription("Consulta el repertorio de la taberna")
    .addIntegerOption(option => option.setName("pagina").setDescription("Página del repertorio").setMinValue(1)),
  async execute(interaction) {
    const queue = await musicQueue(interaction);
    if (!queue) return;
    const waiting = queue.songs.slice(1);
    const pages = Math.max(1, Math.ceil(waiting.length / 8));
    const page = Math.min(interaction.options.getInteger("pagina") || 1, pages);
    const rows = waiting.slice((page - 1) * 8, page * 8).map(song =>
      `**#${getQueueId(queue.id, song)}** · ${title(song.name, 80)} · ${song.formattedDuration}`);
    await interaction.reply({
      content: `## 📜 El repertorio\n**Tocando:** ${title(queue.songs[0].name)}\n\n${rows.join("\n") || "Sin canciones en espera."}\n-# Página ${page}/${pages} · ${waiting.length} en espera`,
      flags: 64, allowedMentions: { parse: [] },
    });
  },
};
