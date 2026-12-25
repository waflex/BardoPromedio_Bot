const path = require("node:path");
const {
  ContainerBuilder, MediaGalleryBuilder, TextDisplayBuilder, ActionRowBuilder,
  ButtonBuilder, ButtonStyle, StringSelectMenuBuilder, MessageFlags, escapeMarkdown,
} = require("discord.js");

function title(text, limit = 95) {
  return escapeMarkdown(Array.from(text || "Sin título").slice(0, limit).join("").replace(/\s+/g, " "));
}

function progress(queue, song) {
  if (song.isLive || !song.duration) return "🔴 En directo";
  const position = Math.max(0, Math.min(16, Math.floor(16 * (queue.currentTime || 0) / song.duration)));
  return `\`${queue.formattedCurrentTime} ${"━".repeat(position)}◆${"─".repeat(16 - position)} ${song.formattedDuration}\``;
}

function button(action, emoji, disabled, label, primary = false) {
  const b = new ButtonBuilder().setCustomId("music_" + action).setEmoji(emoji)
    .setStyle(primary ? ButtonStyle.Primary : ButtonStyle.Secondary).setDisabled(disabled);
  if (label) b.setLabel(label);
  return b;
}

function panel(queue, previousScene, existingUrl) {
  const [song, next] = queue.songs;
  const scene = !song ? "descanso" : queue.paused ? "pausa" : "tocando";
  const name = scene + ".png";
  const box = new ContainerBuilder().setAccentColor(!song ? 0x9380d7 : queue.paused ? 0xffb54e : 0x65e0c3);
  box.addMediaGalleryComponents(new MediaGalleryBuilder().addItems({
    media: { url: scene === previousScene && existingUrl ? existingUrl : "attachment://" + name },
    description: { tocando: "El búho toca el laúd", pausa: "Una jarra en el intermedio", descanso: "El búho duerme" }[scene],
  }));
  const text = content => box.addTextDisplayComponents(new TextDisplayBuilder().setContent(content));
  if (!song) {
    text("## La Taberna del Búho\nEl bardo guardó su laúd. Despiértalo con \u0060/play\u0060.");
  } else {
    const count = queue.songs.length - 1;
    text(`-# LA TABERNA DEL BÚHO   ·   ${queue.paused ? "INTERMEDIO" : "EN EL ESCENARIO"}\n## ${title(song.name)}\n${progress(queue, song)}\n-# Pedido de ${title(song.user?.username || "la casa", 32)}   ·   Volumen ${queue.volume}%   ·   ${["Sin repetir", "Repite pista", "Repite cola"][queue.repeatMode]}`);
    box.addActionRowComponents(new ActionRowBuilder().addComponents(
      button("prev", "⏮️", !queue.previousSongs?.length),
      button("play_pause", queue.paused ? "▶️" : "⏸️", false, queue.paused ? "Seguir" : "Pausa", true),
      button("next", "⏭️", !next),
      button("shuffle", "🔀", count < 2),
      button("fav", "❤️", !song.url),
    ));
    box.addSeparatorComponents(s => s);
    text(next ? `**Después**  ·  ${title(next.name, 65)}\n-# ${count} en espera` : "La próxima pieza la eliges tú. Usa \u0060/play\u0060.");
    box.addActionRowComponents(new ActionRowBuilder().addComponents(
      new StringSelectMenuBuilder().setCustomId("music_menu").setPlaceholder("Explorar la taberna").addOptions(
        { label: "El repertorio", value: "queue", emoji: "📜", description: "Ver la cola y los números de las canciones" },
        { label: "Mis favoritas", value: "favorites", emoji: "❤️", description: "Abrir mi colección privada" },
        { label: "La mesa del bardo", value: "settings", emoji: "🎛️", description: "Cambiar el volumen o la repetición" },
      )));
  }
  const payload = { components: [box], flags: MessageFlags.IsComponentsV2, allowedMentions: { parse: [] } };
  if (scene !== previousScene) {
    payload.files = [{ attachment: path.join(__dirname, "../assets/taberna", name), name }];
    payload.attachments = [];
  }
  return { payload, scene };
}

module.exports = { panel, title, progress };
