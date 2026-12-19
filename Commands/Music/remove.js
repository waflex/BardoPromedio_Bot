const { SlashCommandBuilder } = require("discord.js");
const { checkQueue, getSongByQueueId } = require("../../Utils/musicUtils");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("remove")
    .setDescription("Elimina una canción de la cola usando su ID")
    .addIntegerOption((option) =>
      option.setName("id").setDescription("ID de la canción a eliminar").setRequired(true)
    ),

  async execute(interaction) {
    const queue = checkQueue(interaction.client, interaction);
    if (!queue) return;

    const id = interaction.options.getInteger("id");
    const song = getSongByQueueId(interaction.guildId, id);

    if (!song) {
      return interaction.reply({
        content: `❌ No se encontró ninguna canción con ID #${id}.`,
        ephemeral: true,
      });
    }

    try {
      const queueIndex = queue.songs.findIndex((s) => s.url === song.url);
      if (queueIndex > -1) {
        queue.songs.splice(queueIndex, 1);
        return interaction.reply({
          content: `✅ Canción **${song.title || song.name}** (ID #${id}) eliminada de la cola.`,
          ephemeral: true,
        });
      } else {
        return interaction.reply({
          content: `❌ La canción con ID #${id} ya no está en la cola.`,
          ephemeral: true,
        });
      }
    } catch (error) {
      console.error("[/remove] Error:", error);
      return interaction.reply({
        content: `❌ Error al eliminar: ${error.message}`,
        ephemeral: true,
      });
    }
  },
};
