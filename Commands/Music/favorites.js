const { SlashCommandBuilder } = require("discord.js");
const UserPlaylist = require("../../Models/UserPlaylist");
const favorites = require("../../Utils/favorites");
const { musicQueue } = require("../../Utils/musicUtils");
const { title } = require("../../Utils/playerUI");

module.exports = {
  data: new SlashCommandBuilder().setName("favorites").setDescription("Gestiona tu colección personal de canciones")
    .addSubcommand(sub => sub.setName("list").setDescription("Consulta tus favoritas")
      .addIntegerOption(option => option.setName("pagina").setDescription("Página").setMinValue(1)))
    .addSubcommand(sub => sub.setName("add").setDescription("Guarda la canción que está sonando"))
    .addSubcommand(sub => sub.setName("play").setDescription("Reproduce una favorita")
      .addIntegerOption(option => option.setName("numero").setDescription("Número en tu colección").setMinValue(1).setRequired(true)))
    .addSubcommand(sub => sub.setName("remove").setDescription("Quita una favorita")
      .addIntegerOption(option => option.setName("numero").setDescription("Número en tu colección").setMinValue(1).setRequired(true))),
  async execute(interaction) {
    const action = interaction.options.getSubcommand();
    const filter = favorites.filterFor(interaction.user.id);
    if (action === "add") {
      const queue = await musicQueue(interaction);
      if (!queue) return;
      const song = queue.songs[0];
      if (!song.url) return interaction.reply({ content: "La pieza no tiene enlace.", flags: 64 });
      await interaction.deferReply({ flags: 64 });
      const saved = await favorites.save(interaction.user.id, song);
      return interaction.editReply(saved ? "❤️ Guardada en tus favoritas." : "Ya está en tus favoritas.");
    }
    if (action === "play") {
      const channel = interaction.member?.voice?.channel;
      const queue = interaction.guild && interaction.client.distube.getQueue(interaction.guild);
      if (!channel || (queue && queue.voiceChannel?.id !== channel.id)) {
        return interaction.reply({ content: "Entra en el canal de voz del bardo para reproducir una favorita.", flags: 64 });
      }
    }
    await interaction.deferReply({ flags: 64 });
    const list = await UserPlaylist.findOne(filter).lean();
    const songs = list?.songs || [];
    if (action === "list") {
      const pages = Math.max(1, Math.ceil(songs.length / 8));
      const page = Math.min(interaction.options.getInteger("pagina") || 1, pages);
      const rows = songs.slice((page - 1) * 8, page * 8).map((song, index) => `**${(page - 1) * 8 + index + 1}.** ${title(song.title, 80)}`);
      return interaction.editReply({ content: `## ❤️ Mis favoritas\n${rows.join("\n") || "Tu colección está vacía."}\n-# Página ${page}/${pages} · ${songs.length} piezas`, allowedMentions: { parse: [] } });
    }
    const song = songs[interaction.options.getInteger("numero") - 1];
    if (!song) return interaction.editReply("No existe una favorita con ese número.");
    if (action === "remove") {
      await UserPlaylist.updateOne({ _id: list._id, ...filter }, { $pull: { songs: { _id: song._id } } });
      return interaction.editReply({ content: `Eliminada de favoritas: **${title(song.title)}**.`, allowedMentions: { parse: [] } });
    }
    const channel = interaction.member.voice.channel;
    const queue = interaction.client.distube.getQueue(interaction.guild);
    if (!channel || (queue && queue.voiceChannel?.id !== channel.id)) return interaction.editReply("El canal de voz ha cambiado.");
    await interaction.client.distube.play(channel, song.url, { textChannel: interaction.channel, member: interaction.member });
    await interaction.editReply({ content: `🎻 **${title(song.title)}** enviada al repertorio.`, allowedMentions: { parse: [] } });
  },
};
