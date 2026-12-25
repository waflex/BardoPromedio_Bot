const GuildConfig = require("../Models/GuildConfig");
const { panel } = require("./playerUI");
const { clearQueueIds } = require("./musicUtils");

const active = new Map();
const pending = new Map();

// Serialize Discord edits per guild, including track changes during an upload.
function refresh(queue, closing = false) {
  const id = queue.id;
  const job = (pending.get(id) || Promise.resolve()).then(async () => {
    let entry = active.get(id);
    if (closing && entry?.queue !== queue) return;
    if (!closing && (queue.stopped || !queue.songs.length)) return;
    if (!entry || entry.queue !== queue) {
      clearInterval(entry?.timer);
      const config = await GuildConfig.findOne({ guildId: id });
      const fixed = queue.textChannel?.guild.channels.cache.get(config?.musicChannelId);
      const channel = fixed || queue.textChannel;
      if (!channel) return;
      entry = { queue, channel, fixed: !!fixed, messageId: fixed && config.musicChannelMessageId };
      active.set(id, entry);
    }
    try {
      if (!entry.message && entry.messageId) {
        try {
          entry.message = await entry.channel.messages.fetch(entry.messageId);
        } catch (error) {
          if (error.code !== 10008) throw error;
        }
      }
      const view = closing ? { songs: [] } : queue;
      const render = () => panel(view, entry.scene, entry.message?.attachments?.first()?.url);
      let { payload, scene } = render();
      if (entry.message) {
        if (entry.message.embeds?.length) payload.embeds = [];
        try {
          const edited = await entry.message.edit(payload);
          if (edited) entry.message = edited;
        } catch (error) {
          if (error.code !== 10008) throw error;
          entry.message = entry.scene = undefined;
          payload = render().payload;
        }
      }
      if (!entry.message && !closing) {
        entry.message = await entry.channel.send(payload);
        if (entry.fixed) await GuildConfig.updateOne(
          { guildId: id, musicChannelId: entry.channel.id },
          { $set: { musicChannelMessageId: entry.message.id } }
        );
      }
      entry.scene = scene;
      if (!closing && !entry.timer) {
        entry.timer = setInterval(() => {
          if (!pending.has(id) && !queue.paused && !queue.songs[0]?.isLive) refresh(queue);
        }, 15000);
        entry.timer.unref();
      }
    } finally {
      if (closing) {
        clearInterval(entry.timer);
        active.delete(id);
        clearQueueIds(id);
      }
    }
  }).catch(error => console.error("[Taberna]", error.code, error.message))
    .finally(() => { if (pending.get(id) === job) pending.delete(id); });
  pending.set(id, job);
  return job;
}

function isCurrent(queue, messageId) {
  const entry = active.get(queue.id);
  return entry?.queue === queue && entry.message?.id === messageId;
}

module.exports = { refresh, isCurrent };
