const fs = require("node:fs");
const path = require("node:path");
const { guarded } = require("./tasks");

module.exports = function loadDisTubeEvents(client) {
  const directory = path.join(__dirname, "../DisTubeEvents");
  for (const file of fs.readdirSync(directory).filter(name => name.endsWith(".js"))) {
    const name = path.basename(file, ".js");
    const handler = require(path.join(directory, file));
    client.distube.on(name, guarded("DisTube/" + name, handler));
  }
};
