const { SlashCommandBuilder } = require("discord.js");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("leave")
    .setDescription("Hace que el bot salga del canal de voz y detenga la música."),

  async execute(interaction) {
    console.log("[/leave] Ejecutado por:", interaction.user.tag);

    const voiceChannel = interaction.member.voice.channel;
    if (!voiceChannel) {
      return interaction.reply({ content: "Debes estar en un canal de voz.", flags: 64 });
    }

    const existingVoice = interaction.client.distube.voices.get(interaction.guild.id);
    if (!existingVoice) {
      return interaction.reply({ content: "No estoy en un canal de voz.", flags: 64 });
    }

    console.log("[/leave] Leaving via DisTube voices.leave");
    const queue = interaction.client.distube.getQueue(interaction);
    if (queue) {
      console.log("[/leave] Stopping queue");
      queue.stop();
    }
    interaction.client.distube.voices.leave(interaction.guild);

    await interaction.reply({ content: "👋 He salido del canal de voz." });
  },
};
