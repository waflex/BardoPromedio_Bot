const { SlashCommandBuilder } = require("discord.js");
const MusicHistory = require("../../Models/MusicHistory");
const { title } = require("../../Utils/playerUI");

module.exports = {
  data: new SlashCommandBuilder().setName("history").setDescription("Consulta las últimas canciones de este servidor").setDMPermission(false),
  async execute(interaction) {
    await interaction.deferReply({ flags: 64 });
    const history = await MusicHistory.getLast(interaction.guildId, 10);
    const rows = history.map(song => `• **${title(song.title, 70)}** · <t:${Math.floor(new Date(song.playedAt).getTime() / 1000)}:R>`);
    await interaction.editReply({ content: `## 📖 Crónicas de la taberna\n${rows.join("\n") || "Todavía no hay interpretaciones registradas."}`, allowedMentions: { parse: [] } });
  },
};
