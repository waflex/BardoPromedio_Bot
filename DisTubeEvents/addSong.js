const { EmbedBuilder } = require("discord.js");

module.exports = async (queue, song) => {
  console.log("[DisTube - addSong] Guild:", queue.id, "Song:", song.name, "Queue size:", queue.songs.length);

  try {
    const embed = new EmbedBuilder()
      .setTitle("🎵 Agregado a la cola")
      .setDescription(`**${song.name}**`)
      .addFields(
        { name: "Duración", value: song.formattedDuration, inline: true },
        { name: "Posición", value: `#${queue.songs.length}`, inline: true }
      )
      .setColor("Blue")
      .setTimestamp();

    await queue.textChannel?.send({ embeds: [embed] });
  } catch (error) {
    console.error("[DisTube - addSong] Error:", error);
  }
};
