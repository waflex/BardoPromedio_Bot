const { SlashCommandBuilder } = require("discord.js");
const { musicQueue } = require("../../Utils/musicUtils");
const { title, progress } = require("../../Utils/playerUI");
const { refresh } = require("../../Utils/tavern");

module.exports = {
  data: new SlashCommandBuilder().setName("nowplaying").setDescription("Consulta la interpretación actual"),
  async execute(interaction) {
    const queue = await musicQueue(interaction);
    if (!queue) return;
    const song = queue.songs[0];
    await interaction.reply({ content: `## 🎻 ${title(song.name)}\n${progress(queue, song)}\n-# ${queue.paused ? "Intermedio" : "En el escenario"} · Volumen ${queue.volume}%`, flags: 64, allowedMentions: { parse: [] } });
    await refresh(queue);
  },
};
