const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");
const { getQueueId } = require("./musicUtils");

function createPlayerEmbed(queue, currentSong) {
  const embed = new EmbedBuilder()
    .setTitle("🎵 Reproductor de Música")
    .setColor("Blurple")
    .setTimestamp();

  if (!queue || !currentSong) {
    embed.setDescription("No hay música reproduciéndose actualmente.");
    return embed;
  }

  const queueList = queue.songs
    .slice(0, 10) // Show first 10 songs
    .map((song, index) => {
      const id = getQueueId(queue.id, song);
      const prefix = index === 0 ? "▶️" : `${index + 1}.`;
      const userStr = song.user ? `(${song.user.username})` : "";
      return `${prefix} **${song.name}** \`${song.formattedDuration}\` ${userStr} [ID: #${id}]`;
    })
    .join("\n");

  embed
    .setDescription(`**Reproduciendo ahora:**\n▶️ **${currentSong.name}** \`${currentSong.formattedDuration}\`\n\n**Cola (${queue.songs.length} canciones):**\n${queueList || "Vacía"}`)
    .addFields(
      { name: "Volumen", value: `${queue.volume}%`, inline: true },
      { name: "Repetición", value: queue.repeatMode === 0 ? "Desactivada" : queue.repeatMode === 1 ? "Canción" : "Cola", inline: true },
      { name: "Autoplay", value: queue.autoplay ? "Activado" : "Desactivado", inline: true }
    );

  if (currentSong.thumbnail) {
    embed.setThumbnail(currentSong.thumbnail);
  }

  return embed;
}

function createPlayerButtons(queue) {
  const isPlaying = queue && !queue.paused;

  const row = new ActionRowBuilder().addComponents(
    ButtonBuilder()
      .setCustomId("music_prev")
      .setEmoji("⏮")
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(!queue || queue.songs.length < 2),
    ButtonBuilder()
      .setCustomId("music_play_pause")
      .setEmoji(isPlaying ? "⏸️" : "▶️")
      .setStyle(isPlaying ? ButtonStyle.Success : ButtonStyle.Primary),
    ButtonBuilder()
      .setCustomId("music_next")
      .setEmoji("⏭")
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(!queue || queue.songs.length < 2),
    ButtonBuilder()
      .setCustomId("music_shuffle")
      .setEmoji("🔀")
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(!queue || queue.songs.length < 3),
    ButtonBuilder()
      .setCustomId("music_fav")
      .setEmoji("❤️")
      .setStyle(ButtonStyle.Danger)
  );

  return [row];
}

async function updatePlayerMessage(queue, channel, messageId = null) {
  const currentSong = queue?.songs?.[0];
  const embed = createPlayerEmbed(queue, currentSong);
  const components = createPlayerButtons(queue);

  try {
    if (messageId) {
      const message = await channel.messages.fetch(messageId);
      await message.edit({ embeds: [embed], components });
      return message;
    } else {
      const message = await channel.send({ embeds: [embed], components });
      return message;
    }
  } catch (error) {
    console.error("[PlayerUI] Error updating player:", error.message);
    return null;
  }
}

module.exports = {
  createPlayerEmbed,
  createPlayerButtons,
  updatePlayerMessage,
};
