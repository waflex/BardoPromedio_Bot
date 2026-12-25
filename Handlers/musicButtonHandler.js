const { ActionRowBuilder, ButtonBuilder, ButtonStyle, MessageFlags } = require("discord.js");
const { refresh, isCurrent } = require("../Utils/tavern");
const { title } = require("../Utils/playerUI");
const { getQueueId } = require("../Utils/musicUtils");
const UserPlaylist = require("../Models/UserPlaylist");
const favorites = require("../Utils/favorites");

function controls(id, buttons) {
  return new ActionRowBuilder().addComponents(buttons.map(([key, label, disabled = false]) =>
    new ButtonBuilder().setCustomId(`music_private:${id}:${key}`).setLabel(label)
      .setStyle(ButtonStyle.Secondary).setDisabled(disabled)));
}

function page(queue, songs, tab, requested, id) {
  const favorites = tab === "favorites";
  const pages = Math.max(1, Math.ceil(songs.length / 6));
  const index = Math.min(pages - 1, Math.max(0, requested));
  const rows = songs.slice(index * 6, index * 6 + 6).map((song, offset) => {
    const key = favorites ? index * 6 + offset + 1 : "#" + getQueueId(queue.id, song);
    return `**${key}**  ${title(favorites ? song.title : song.name, 80)}`;
  });
  const empty = favorites ? "Pulsa el corazón en el escenario para guardar una canción." : "No hay más canciones en espera.";
  return {
    content: `## ${favorites ? "❤️ Mis favoritas" : "📜 El repertorio"}\n${rows.join("\n") || empty}\n-# Página ${index + 1} de ${pages}`,
    components: pages === 1 ? [] : [controls(id, [
      [tab + ":" + (index - 1), "Anterior", index === 0],
      [tab + ":" + (index + 1), "Siguiente", index === pages - 1],
    ])],
  };
}

module.exports = async (client, interaction) => {
  if (!interaction.customId.startsWith("music_")) return;
  const queue = client.distube.getQueue(interaction.guild);
  const [key, panelId, action, number] = interaction.customId.split(":");
  const privateView = key === "music_private";
  const id = privateView ? panelId : interaction.message.id;
  const alert = content => interaction.reply({ content, flags: MessageFlags.Ephemeral });
  if (!queue?.songs.length || !isCurrent(queue, id)) return alert("Este escenario ya cerró. Usa el panel actual.");
  const op = privateView ? action : key === "music_menu" ? interaction.values[0] : key.slice(6);
  const personal = ["queue", "favorites", "fav"].includes(op);
  if (!personal && (!queue.voiceChannel || interaction.member?.voice?.channelId !== queue.voiceChannel.id)) {
    return alert("Únete al canal de voz del bardo para controlar la música.");
  }

  const song = queue.songs[0];
  const filter = favorites.filterFor(interaction.user.id);
  if (privateView || (!personal && op !== "settings")) await interaction.deferUpdate();
  else await interaction.deferReply({ flags: MessageFlags.Ephemeral });
  const show = data => interaction.editReply({ ...data, allowedMentions: { parse: [] } });
  if (op === "fav") {
    if (!song.url) return show({ content: "Esta pista no tiene enlace." });
    const saved = await favorites.save(interaction.user.id, song);
    return show({ content: saved ? "❤️ Guardada en **Favoritas**." : "Ya está en tus favoritas." });
  }
  if (op === "queue" || op === "favorites") {
    const songs = op === "queue" ? queue.songs.slice(1) : (await UserPlaylist.findOne(filter).lean())?.songs || [];
    return show(page(queue, songs, op, Number(number) || 0, id));
  }
  switch (op) {
    case "play_pause": queue.paused ? queue.resume() : queue.pause(); break;
    case "next": if (queue.songs.length > 1) await queue.skip(); break;
    case "prev": if (queue.previousSongs.length) await queue.previous(); break;
    case "shuffle": await queue.shuffle(); break;
    case "up": queue.setVolume(Math.min(100, queue.volume + 10)); break;
    case "down": queue.setVolume(Math.max(0, queue.volume - 10)); break;
    case "loop": queue.setRepeatMode(); break;
    case "settings": break;
    default: return;
  }
  if (privateView || op === "settings") {
    await show({
      content: `## 🎛️ La mesa del bardo\nVolumen **${queue.volume}%** · Repetición **${["desactivada", "pista", "cola"][queue.repeatMode]}**\n-# Los cambios se escuchan en toda la sala.`,
      components: [controls(id, [["down", "−10", queue.volume <= 0], ["up", "+10", queue.volume >= 100], ["loop", "Repetición"]])],
    });
  }
  if (op !== "settings") await refresh(queue);
};

module.exports.page = page;
