const { SlashCommandBuilder } = require("discord.js");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("join")
    .setDescription("Une al bot a tu canal de voz."),

  async execute(interaction) {
    console.log("[/join] Ejecutado por:", interaction.user.tag);

    const voiceChannel = interaction.member.voice.channel;
    if (!voiceChannel) {
      return interaction.reply({ content: "Debes estar en un canal de voz.", flags: 64 });
    }

    const existingVoice = interaction.client.distube.voices.get(interaction.guild.id);
    if (existingVoice) {
      console.log("[/join] DisTube voice already active in:", existingVoice.channel?.name);
      return interaction.reply({ content: "🎤 Ya estoy en un canal de voz.", flags: 64 });
    }

    console.log("[/join] Joining via DisTube voices.join:", voiceChannel.name);

    try {
      await interaction.client.distube.voices.join(voiceChannel);
      console.log("[/join] DisTube voice join succeeded");
      await interaction.reply({ content: `✅ Me uní a **${voiceChannel.name}**.` });
    } catch (err) {
      console.error("[/join] Error:", err.message);
      await interaction.reply({ content: `❌ Error al unirse: ${err.message}` });
    }
  },
};
