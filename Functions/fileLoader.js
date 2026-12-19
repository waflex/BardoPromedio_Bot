const { glob } = require("node:fs/promises");
const path = require("node:path");

async function loadFiles(dirName) {
  const files = [];
  const cwd = path.resolve(__dirname, "..", dirName);
  for await (const entry of glob("**/*.js", { cwd, withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const file = path.join(entry.parentPath, entry.name);
    delete require.cache[require.resolve(file)];
    files.push(file);
  }
  return files.sort();
}

module.exports = { loadFiles };
