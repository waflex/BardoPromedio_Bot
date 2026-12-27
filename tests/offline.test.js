const test = require("node:test");
const assert = require("node:assert/strict");
const { createRequire } = require("node:module");
const { loadFiles } = require("../Functions/fileLoader");
require("module-alias/register");
// El comando streamers comprueba estas variables al cargar el módulo.
process.env.TWITCH_CLIENT_ID = "offline-test";
process.env.TWITCH_CLIENT_SECRET = "offline-test";

test("Los modelos se registran sin conectar a MongoDB", async () => {
  const mongoose = require("mongoose");
  const files = await loadFiles("Models");
  assert.ok(files.length);
  for (const file of files) require(file);
  assert.ok(mongoose.modelNames().length);
  assert.equal(mongoose.connection.readyState, 0);
});

test("Los comandos se pueden serializar para Discord", async () => {
  const files = await loadFiles("Commands");
  assert.ok(files.length);
  for (const file of files) assert.ok(require(file).data.toJSON().name, file);
  assert.ok((await loadFiles("Events")).length);
});

test("La biblioteca de voz procesa una trama Opus estéreo de 20 ms", async () => {
  const { opus } = createRequire(require.resolve("@discordjs/voice"))("prism-media");
  const options = { rate: 48000, channels: 2, frameSize: 960 };
  const encoder = new opus.Encoder(options);
  const decoder = new opus.Decoder(options);
  const frame = Buffer.alloc(options.frameSize * options.channels * 2);
  encoder.pipe(decoder);
  encoder.end(frame);
  let bytes = 0;
  for await (const chunk of decoder) bytes += chunk.length;
  assert.equal(bytes, frame.length);
});

const { start, createClient } = require("../index");
const { syncCommands } = require("../Handlers/commandHandler");
const { ApplicationCommand, Collection, Events } = require("discord.js");
const env = { DISCORD_TOKEN: "offline", MONGODB_URI: "offline" };

test("Taberna: un mensaje, tres escenas y controles solo desde la misma sala", async t => {
  const { refresh, isCurrent } = require("../Utils/tavern");
  const handle = require("../Handlers/musicButtonHandler");
  const { MessageFlags, MessagePayload } = require("discord.js");
  const GuildConfig = require("../Models/GuildConfig");
  t.mock.method(GuildConfig, "findOne", async () => null);
  const edits = [];
  const message = { id: "42", edit: async data => {
    edits.push(data);
    return message;
  } };
  const channel = { guild: { channels: { cache: new Map() } }, send: async data => {
    edits.push(data);
    return message;
  } };
  const queue = {
    id: "test", textChannel: channel, voiceChannel: { id: "room" }, volume: 50,
    songs: [{ name: "Test", duration: 120, formattedDuration: "2:00" }],
    currentTime: 30, formattedCurrentTime: "0:30", repeatMode: 0,
    pause() { this.paused = true; },
  };
  t.after(() => refresh(queue, true));
  await refresh(queue);
  assert.ok(isCurrent(queue, message.id));
  await refresh(queue);
  assert.equal(edits[1].files, undefined);
  const client = { distube: { getQueue: () => queue } };
  const interaction = {
    message, customId: "music_play_pause", member: { voice: { channelId: "other" } },
    user: { id: "1" }, reply: data => data, deferUpdate: async () => {},
  };
  assert.equal((await handle(client, interaction)).flags, MessageFlags.Ephemeral);
  assert.ok(!queue.paused);
  interaction.member.voice.channelId = "room";
  await handle(client, interaction);
  assert.ok(queue.paused);
  await refresh(queue, true);
  assert.ok(!isCurrent(queue, message.id));
  assert.deepEqual(edits.map(edit => edit.files?.[0].name), ["tocando.png", undefined, "pausa.png", "descanso.png"]);
  for (const edit of edits) {
    assert.equal(edit.flags, MessageFlags.IsComponentsV2);
    assert.doesNotThrow(() => JSON.stringify(edit));
    if (edit.files) {
      const files = await new MessagePayload({}, edit).resolveFiles();
      assert.ok(files.files[0].data.length > 100);
    }
  }
});

test("El repertorio conserva los ID al paginar y distingue pistas repetidas", () => {
  const { page } = require("../Handlers/musicButtonHandler");
  const songs = Array.from({ length: 8 }, () => ({ name: "La misma pieza" }));
  const list = index => page({ id: "test2" }, songs, "queue", index, "42");
  const first = list(0);
  assert.match(list(1).content, /#7/);
  assert.match(first.content, /#2/);
  assert.equal(first.content, list(0).content);
  assert.equal(first.components[0].toJSON().components[0].disabled, true);
});

test("No inicia sin variables obligatorias", async () => {
  await assert.rejects(start({}), /DISCORD_TOKEN/);
  await assert.rejects(start({ DISCORD_TOKEN: "test" }), /MONGODB_URI/);
});

test("Un fallo de MongoDB cancela el inicio de Discord", async () => {
  let login = false;
  const client = createClient();
  client.login = () => { login = true; };
  const db = {
    connect: async () => { throw new Error("offline"); },
    disconnect: async () => {},
  };
  await assert.rejects(start(env, db, () => client), /offline/);
  assert.equal(login, false);
});

test("Arranque ordenado, eventos únicos y sincronización incremental", async t => {
  const client = createClient();
  t.after(() => client.destroy());
  const steps = [];
  client.login = async () => steps.push("Discord");
  await start(env, { connect: async () => steps.push("MongoDB") }, () => client);
  assert.deepEqual(steps, ["MongoDB", "Discord"]);
  assert.equal(client.listenerCount(Events.ClientReady), 1);
  for (const name of ["error", "playSong", "addSong", "finish"]) {
    assert.equal(client.distube.listenerCount(name), 1);
  }
  const remote = new Collection();
  let writes = 0;
  const manager = {
    fetch: async () => remote,
    set: async data => {
      writes++;
      for (const cmd of JSON.parse(JSON.stringify(data))) {
        remote.set(cmd.name, new ApplicationCommand(client, {
          id: String(remote.size + 1), application_id: "1",
          contexts: [0, 1, 2], integration_types: [0], ...cmd,
        }));
      }
    },
  };
  const bot = { commands: client.commands, application: { commands: manager } };
  assert.equal(await syncCommands(bot), true);
  assert.equal(await syncCommands(bot), false);
  assert.equal(writes, 1);
  remote.first().description = "modified";
  assert.equal(await syncCommands(bot), true);
});

test("Los errores tras deferReply se comunican sin exponer el error interno", async t => {
  t.mock.method(console, "error", () => {});
  const handler = require("../Events/Interactions/SlashCommands");
  let reply;
  const interaction = {
    isButton: () => false, isChatInputCommand: () => true,
    commandName: "test", user: { id: "1" }, deferred: true,
    editReply: data => { reply = data; },
  };
  const command = { execute: async () => { throw new Error("interno"); } };
  await handler.execute(interaction, { commands: new Map([["test", command]]) });
  assert.match(reply.content, /No pude/);
  assert.doesNotMatch(reply.content, /interno/);
});

test("Una tarea periódica no se solapa y vuelve a ejecutarse al terminar", async t => {
  const { schedule } = require("../Utils/tasks");
  let tick;
  t.mock.method(global, "setInterval", callback => { tick = callback; });
  const pending = Promise.withResolvers();
  let calls = 0;
  schedule("test", () => { calls++; return pending.promise; }, 1000);
  const first = tick();
  await tick();
  assert.equal(calls, 1);
  pending.resolve();
  await first;
  await tick();
  assert.equal(calls, 2);
});

test("Seek valida la duración y requiere compartir el canal de voz", async () => {
  const command = require("../Commands/Music/seek");
  let called;
  let position = 100;
  const queue = { voiceChannel: { id: "room" }, songs: [{ duration: 100 }], stopped: true,
    seek: async value => { called = value; } };
  const interaction = {
    guild: {}, member: { voice: { channelId: "room" } },
    client: { distube: { getQueue: () => queue } },
    options: { getInteger: () => position },
    reply: async () => {}, deferReply: async () => {}, editReply: async () => {},
  };
  await command.execute(interaction);
  assert.equal(called, undefined);
  position = 40;
  interaction.member.voice.channelId = "other";
  await command.execute(interaction);
  assert.equal(called, undefined);
  interaction.member.voice.channelId = "room";
  await command.execute(interaction);
  assert.equal(called, 40);
});
test("Monitor: distingue ausentes, apagados y consultas sin respuesta", () => {
  const { statusOf } = require("../Services/serverStatus");
  const { buildEmbed } = require("../Handlers/statusHandler");
  assert.equal(statusOf(null, null), null);
  assert.equal(statusOf(null, { stopped: true }), "offline");
  assert.equal(statusOf(null, { stopped: false }), "unknown");
  assert.equal(statusOf({}, { stopped: true }), "online");
  assert.equal(statusOf({ idle: true }), "idle");
  const embed = buildEmbed([
    { name: "Minecraft", emoji: "⛏️", status: "online", active: true, players: { current: 0, max: 20 } },
    { name: "Foundry", emoji: "🎲", status: "offline" },
  ]).toJSON();
  assert.match(embed.fields[0].value, /0\/20/);
  assert.match(embed.fields[1].value, /Apagado/);
  assert.ok(!buildEmbed([]).toJSON().fields?.length);
});

test("Consultas de Minecraft y Steam toleran paquetes incompletos", () => {
  const { parseStatus, parseInfo } = require("../Services/gameQueries");
  const json = Buffer.from(JSON.stringify({ players: { online: 0, max: 30 } }));
  const packet = Buffer.concat([Buffer.from([json.length + 2, 0, json.length]), json]);
  assert.equal(parseStatus(packet.subarray(0, 8)), undefined);
  assert.deepEqual(parseStatus(packet).players, { current: 0, max: 30 });
  const response = Buffer.from("ffffffff491161006200630064000100030a", "hex");
  assert.equal(parseInfo(response.subarray(0, 12)), null);
  assert.deepEqual(parseInfo(response), { current: 3, max: 10 });
});
