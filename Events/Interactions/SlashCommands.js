const { Events, MessageFlags } = require("discord.js");
const musicButtonHandler = require("../../Handlers/musicButtonHandler");
const cooldowns = new Map();

async function notify(interaction, content) {
  if (interaction.deferred && !interaction.replied) return interaction.editReply({ content });
  const payload = { content, flags: MessageFlags.Ephemeral };
  return interaction.replied ? interaction.followUp(payload) : interaction.reply(payload);
}

module.exports = {
  name: Events.InteractionCreate,
  async execute(interaction, client) {
    try {
      if (interaction.isButton() || interaction.isStringSelectMenu?.()) {
        return await musicButtonHandler(client, interaction);
      }
      if (!interaction.isChatInputCommand()) return;
      const command = client.commands.get(interaction.commandName);
      if (!command) return notify(interaction, "Este comando ya no existe.");
      if (command.developer && interaction.user.id !== "276152647575404544") {
        return notify(interaction, "Este comando es exclusivo del desarrollador.");
      }
      const delay = Number(process.env.COMMAND_COOLDOWN_MS ?? 0);
      if (Number.isSafeInteger(delay) && delay > 0 && delay <= 2147483647) {
        const key = [interaction.guildId, interaction.user.id, interaction.commandName].join(":");
        if (cooldowns.has(key)) return notify(interaction, "Espera un momento antes de repetir el comando.");
        cooldowns.set(key, setTimeout(() => cooldowns.delete(key), delay).unref());
      }
      await command.execute(interaction, client);
      if (["pause", "resume", "loop", "volume", "remove"].includes(interaction.commandName)) {
        const queue = client.distube.getQueue(interaction.guild);
        if (queue) await require("../../Utils/tavern").refresh(queue);
      }
    } catch (error) {
      console.error("[Interaccion]", interaction.commandName ?? "button", error.name, error.code);
      if (interaction.isButton() && interaction.deferred) {
        return interaction.followUp({ content: "No pude actualizar la taberna.", flags: MessageFlags.Ephemeral });
      }
      await notify(interaction, "No pude completar la solicitud. Intenta de nuevo.");
    }
  },
};
