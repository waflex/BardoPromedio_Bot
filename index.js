require("module-alias/register");
const { existsSync } = require("node:fs");
const { Client, GatewayIntentBits, Partials, Collection, Events } = require("discord.js");
const { DisTube } = require("distube");
const { SpotifyPlugin } = require("@distube/spotify");
const AudioExtractor = require("./Utils/audioExtractor");
const { loadEvents } = require("./Handlers/eventHandler");
const { loadCommands } = require("./Handlers/commandHandler");
const { guarded } = require("./Utils/tasks");
const database = require("./database/mongoose");

function createClient() {
  const { User, Message, GuildMember, ThreadMember } = Partials;
  const client = new Client({
    intents: [
      GatewayIntentBits.Guilds,
      GatewayIntentBits.GuildMembers,
      GatewayIntentBits.GuildMessages,
      GatewayIntentBits.GuildVoiceStates,
      GatewayIntentBits.GuildMessageReactions,
      GatewayIntentBits.GuildIntegrations,
      GatewayIntentBits.GuildPresences,
      GatewayIntentBits.MessageContent,
    ],
    partials: [User, Message, GuildMember, ThreadMember],
  });
  client.config = require("./config.json");
  client.events = new Collection();
  client.commands = new Collection();
  const binary = require("ffmpeg-static");
  const ffmpegPath = binary && existsSync(binary) ? binary : "ffmpeg";
  client.distube = new DisTube(client, {
    savePreviousSongs: true,
    emitNewSongOnly: true,
    emitAddSongWhenCreatingQueue: false,
    emitAddListWhenCreatingQueue: false,
    nsfw: true,
    ffmpeg: { path: ffmpegPath },
    plugins: [
      new SpotifyPlugin(),
      new AudioExtractor(),
    ],
  });
  require("./Utils/loadDisTubeEvents")(client);
  require("./Handlers/auditHandler")(client);
  client.on(Events.Error, error => console.error("[Discord]", error.message));
  const prefix = client.config.prefix || "-"; // Cambia el prefijo según tu configuración

  client.on(Events.MessageCreate, guarded("messageCreate", (message) => {
    if (!message.content.startsWith(prefix) || message.author.bot) return;

    const args = message.content.slice(prefix.length).split(/ +/);
    const command = args.shift().toLowerCase();

    if (command === `testing`) {
      return message.channel.send(`Hola Mundo`);
    }
  }));
  return client;
}

async function start(env = process.env, db = database, build = createClient) {
  for (const key of ["DISCORD_TOKEN", "MONGODB_URI"]) {
    if (!env[key]?.trim()) throw new Error("Falta " + key);
  }
  const client = build();
  try {
    await loadCommands(client);
    await loadEvents(client);
    await db.connect(env.MONGODB_URI);
    await client.login(env.DISCORD_TOKEN);
    return client;
  } catch (error) {
    await Promise.allSettled([client.destroy(), db.disconnect()]);
    throw error;
  }
}

if (require.main === module) {
  require("dotenv").config();
  start().catch(error => {
    console.error("[Inicio]", error.name, error.message.replace(/mongodb(?:\+srv)?:\/\/\S+/gi, "[URI]"));
    process.exitCode = 1;
  });
}

module.exports = { start, createClient };
