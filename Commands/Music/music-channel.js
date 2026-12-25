const { SlashCommandBuilder, ChannelType } = require("discord.js");
const GuildConfig = require("../../Models/GuildConfig");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("music-channel")
    .setDescription("Configura el canal fijo de música (reproductor)")
    .addSubcommand((sub) =>
      sub
        .setName("set")
        .setDescription("Establece el canal fijo para el reproductor")
        .addChannelOption((option) =>
          option
            .setName("canal")
            .setDescription("Canal de texto para el reproductor")
            .addChannelTypes(ChannelType.GuildText)
            .setRequired(true)
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName("unset")
        .setDescription("Desactiva el canal fijo de música")
    )
    .addSubcommand((sub) =>
      sub
        .setName("status")
        .setDescription("Muestra la configuración actual del canal de música")
    ),

  async execute(interaction) {
    const subcommand = interaction.options.getSubcommand();
    const guildId = interaction.guildId;

    try {
      if (subcommand === "set") {
        const channel = interaction.options.getChannel("canal");

        let config = await GuildConfig.findOne({ guildId });
        if (!config) {
          config = new GuildConfig({ guildId });
        }

        if (config.musicChannelId !== channel.id) config.musicChannelMessageId = null;
        config.musicChannelId = channel.id;
        config.updatedAt = new Date();
        await config.save();

        return interaction.reply({
          content: `✅ Canal de música configurado: ${channel}. El reproductor aparecerá allí.`,
          ephemeral: true,
        });
      }

      if (subcommand === "unset") {
        const config = await GuildConfig.findOne({ guildId });
        if (!config || !config.musicChannelId) {
          return interaction.reply({
            content: "❌ No hay un canal de música configurado.",
            ephemeral: true,
          });
        }

        config.musicChannelId = null;
        config.musicChannelMessageId = null;
        config.updatedAt = new Date();
        await config.save();

        return interaction.reply({
          content: "✅ Canal de música desconfigurado. El reproductor será flotante.",
          ephemeral: true,
        });
      }

      if (subcommand === "status") {
        const config = await GuildConfig.findOne({ guildId });

        if (!config || !config.musicChannelId) {
          return interaction.reply({
            content: "📭 No hay un canal de música fijo configurado. El reproductor será flotante.",
            ephemeral: true,
          });
        }

        const channel = interaction.guild.channels.cache.get(config.musicChannelId);
        const channelMention = channel ? channel.toString() : "Canal no encontrado";

        return interaction.reply({
          content: `🎵 Canal de música configurado: ${channelMention}`,
          ephemeral: true,
        });
      }
    } catch (error) {
      console.error("[/music-channel] Error:", error);
      return interaction.reply({
        content: `❌ Error: ${error.message}`,
        ephemeral: true,
      });
    }
  },
};
