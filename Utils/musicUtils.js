function checkVoiceChannel(interaction) {
  const voiceChannel = interaction.member.voice.channel;

  console.log("[MusicUtils] checkVoiceChannel - User in voice:", voiceChannel ? voiceChannel.name : "NO");

  if (!voiceChannel) {
    interaction.reply({
      content: "Debes estar en un canal de voz para usar este comando.",
      ephemeral: true,
    });
    return false;
  }

  return true;
}

function checkQueue(client, interaction) {
  const queue = client.distube.getQueue(interaction);

  console.log("[MusicUtils] checkQueue - Queue exists:", !!queue);

  if (!queue) {
    interaction.reply({
      content: "No hay música reproduciéndose actualmente.",
      ephemeral: true,
    });
    return null;
  }

  return queue;
}

// Queue IDs storage (temporary, in-memory)
const queueIds = new Map(); // guildId -> { counter: number, songs: Map<number, song> }

function getQueueId(guildId, song) {
  if (!queueIds.has(guildId)) {
    queueIds.set(guildId, { counter: 0, songs: new Map() });
  }

  const queueData = queueIds.get(guildId);
  queueData.counter += 1;
  const id = queueData.counter;
  queueData.songs.set(id, song);

  // Clean up old entries (keep last 50)
  if (queueData.songs.size > 50) {
    const keys = Array.from(queueData.songs.keys());
    const keysToDelete = keys.sort((a, b) => a - b).slice(0, -50);
    keysToDelete.forEach(key => queueData.songs.delete(key));
  }

  return id;
}

function getSongByQueueId(guildId, id) {
  const queueData = queueIds.get(guildId);
  if (!queueData) return null;
  return queueData.songs.get(id) || null;
}

function clearQueueIds(guildId) {
  queueIds.delete(guildId);
}

module.exports = { checkVoiceChannel, checkQueue, getQueueId, getSongByQueueId, clearQueueIds };
