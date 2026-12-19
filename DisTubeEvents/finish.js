const { EmbedBuilder } = require("discord.js");

module.exports = async (queue) => {
  console.log("[DisTube - finish] Guild:", queue.id, "Queue finished");

  try {
    const embed = new EmbedBuilder()
      .setTitle("⏹️ Reproducción detenida")
      .setDescription("La cola ha terminado.")
      .setColor("DarkGrey")
      .setTimestamp();

    await queue.textChannel?.send({ embeds: [embed] });
  } catch (error) {
    console.error("[DisTube - finish] Error:", error);
  }
};
