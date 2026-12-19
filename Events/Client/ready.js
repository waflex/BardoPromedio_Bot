const { Events } = require("discord.js");
const { syncCommands } = require("../../Handlers/commandHandler");
const { startStatusMonitor } = require("../../Handlers/statusHandler");
const RssService = require("../../Services/RssService");
const TwitchService = require("../../Services/TwitchService");

module.exports = {
  name: Events.ClientReady,
  once: true,
  async execute(client) {
    console.log("[Discord] " + client.user.tag);
    client.rssService = new RssService(client);
    client.rssService.start();
    startStatusMonitor(client);
    if (process.env.TWITCH_CLIENT_ID && process.env.TWITCH_CLIENT_SECRET) {
      client.twitchService = new TwitchService(client);
      client.twitchService.start();
    } else {
      console.warn("[Twitch] Desactivado por falta de credenciales");
    }
    const changed = await syncCommands(client);
    console.log("[Discord] Comandos:", client.commands.size, changed ? "actualizados" : "sin cambios");
  },
};
