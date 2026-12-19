const { loadFiles } = require("../Functions/fileLoader");

async function loadCommands(client) {
  const commands = new Map();
  for (const file of await loadFiles("Commands")) {
    const command = require(file);
    const { name } = command.data.toJSON();
    if (commands.has(name)) throw new Error("Comando duplicado: " + name);
    commands.set(name, command);
  }
  if (!commands.size) throw new Error("No se encontraron comandos");
  client.commands.clear();
  for (const [name, command] of commands) client.commands.set(name, command);
}

async function syncCommands(client) {
  const manager = client.application.commands;
  const local = [...client.commands.values()].map(command => command.data.toJSON());
  if (!local.length) throw new Error("No hay comandos para sincronizar");
  const current = await manager.fetch();
  const unchanged = current.size === local.length && local.every(data => {
    const remote = current.find(cmd => cmd.name === data.name && cmd.type === data.type);
    if (!remote) return false;
    const normalized = JSON.parse(JSON.stringify(data));
    normalized.contexts ??= remote.contexts;
    normalized.integration_types ??= remote.integrationTypes;
    return remote.equals(normalized, true);
  });
  if (!unchanged) await manager.set(local);
  return !unchanged;
}

module.exports = { loadCommands, syncCommands };
