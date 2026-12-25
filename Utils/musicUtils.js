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

// Weak keys avoid retaining expired songs when a playlist is long.
const queueIds = new Map();

function getQueueId(guildId, song) {
  if (!queueIds.has(guildId)) queueIds.set(guildId, { counter: 0, ids: new WeakMap() });
  const data = queueIds.get(guildId);
  if (!data.ids.has(song)) data.ids.set(song, ++data.counter);
  return data.ids.get(song);
}

function clearQueueIds(guildId) {
  queueIds.delete(guildId);
}

async function musicQueue(interaction, control = false) {
  const queue = interaction.guild && interaction.client.distube.getQueue(interaction.guild);
  if (!queue?.songs.length) {
    await interaction.reply({ content: "La taberna todavía no tiene música.", flags: 64 });
    return null;
  }
  if (control && (!queue.voiceChannel || interaction.member?.voice?.channelId !== queue.voiceChannel.id)) {
    await interaction.reply({ content: "Únete al canal de voz del bardo para controlar la música.", flags: 64 });
    return null;
  }
  return queue;
}

module.exports = { checkVoiceChannel, checkQueue, getQueueId, clearQueueIds, musicQueue };
