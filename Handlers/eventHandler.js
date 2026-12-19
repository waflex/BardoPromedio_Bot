const { loadFiles } = require("../Functions/fileLoader");
const { guarded } = require("../Utils/tasks");

async function loadEvents(client) {
  for (const file of await loadFiles("Events")) {
    const event = require(file);
    const target = event.rest ? client.rest : client;
    const execute = guarded(event.name, (...args) => event.execute(...args, client));
    client.events.set(file, execute);
    target[event.once ? "once" : "on"](event.name, execute);
  }
}

module.exports = { loadEvents };
