const { execFile } = require("node:child_process");
const { promisify } = require("node:util");
const games = require("./gameQueries");
const run = promisify(execFile);
const previous = new Map();

const services = [
  { id: "minecraft", name: "Minecraft", emoji: "⛏️", query: games.minecraft },
  { id: "vrising", name: "V Rising", emoji: "🧛", query: () =>
    games.steam(process.env.VRISING_QUERY_HOST || "127.0.0.1", Number(process.env.VRISING_QUERY_PORT || 9877)) },
  { id: "zomboid", name: "Project Zomboid", emoji: "🧟", query: () =>
    games.steam(process.env.ZOMBOID_QUERY_HOST || "127.0.0.1", Number(process.env.ZOMBOID_QUERY_PORT || 16262)) },
  { id: "foundry", name: "Foundry VTT", emoji: "🎲", query: games.foundry },
  { id: "forest", name: "The Forest", emoji: "🌲", query: () =>
    games.steam(process.env.FOREST_QUERY_HOST || "127.0.0.1", Number(process.env.FOREST_QUERY_PORT || 27016)) },
];

async function output(command, args) {
  const { stdout } = await run(command, args, { timeout: 3500, windowsHide: true });
  return stdout.trim();
}

async function systemd(id) {
  const unit = process.env[id.toUpperCase() + "_SERVICE"] || id;
  const raw = await output("systemctl", ["show", "--property=LoadState,ActiveState,ActiveEnterTimestamp", "--",
    unit.endsWith(".service") ? unit : unit + ".service"]);
  const fields = Object.fromEntries(raw.split("\n").map(line => line.split("=")));
  if (!fields.LoadState || fields.LoadState === "not-found") return null;
  return { stopped: ["inactive", "failed"].includes(fields.ActiveState),
    startedAt: fields.ActiveState === "active" ? Date.parse(fields.ActiveEnterTimestamp) : null };
}

async function containers() {
  const raw = await output("docker", ["ps", "-a", "--format", "{{.Names}} {{.State}}"]);
  return raw.split("\n").filter(Boolean).map(line => {
    const [name, state] = line.split(" ");
    return { name, stopped: ["exited", "created", "dead"].includes(state) };
  });
}

function selectContainer(id, list) {
  const name = process.env[id.toUpperCase() + "_CONTAINER"];
  if (name) return list.find(item => item.name === name);
  const exact = list.find(item => item.name === id);
  if (exact || id !== "minecraft") return exact;
  const worlds = list.filter(item => item.name.startsWith("discopanel-server-"));
  return worlds.length === 1 ? worlds[0] : undefined;
}

function statusOf(reply, installed) {
  if (reply) return reply.idle ? "idle" : "online";
  if (!installed) return null;
  return installed.stopped ? "offline" : "unknown";
}

function uptime(start) {
  const minutes = Math.floor((Date.now() - start) / 60000);
  if (!start || !Number.isFinite(minutes) || minutes < 0) return null;
  return [Math.floor(minutes / 1440) + "d", Math.floor(minutes / 60) % 24 + "h", minutes % 60 + "m"]
    .join(" ").replace(/^0d /, "").replace(/^0h /, "");
}

async function getAllServiceStatuses() {
  const inventory = containers().catch(() => []);
  const results = await Promise.all(services.map(async ({ id, name, emoji, query }) => {
    const [reply, unit, list] = await Promise.all([query().catch(() => null), systemd(id).catch(() => null), inventory]);
    const container = selectContainer(id, list);
    const installed = container || unit;
    const status = statusOf(reply, installed);
    if (!status) return null;
    let start = reply?.startedAt?.getTime() || installed?.startedAt;
    if (reply && container && !start) {
      const date = await output("docker", ["inspect", "--format", "{{.State.StartedAt}}", container.name]).catch(() => "");
      start = Date.parse(date);
    }
    const last = previous.get(id);
    const restarted = !!reply && !!last && (last.status === "offline" ||
      Boolean(start && last.start && Math.abs(start - last.start) > 10000));
    if (status !== "unknown") previous.set(id, { status, start });
    return { id, name, emoji, status, active: !!reply, restarted, uptime: uptime(start), players: reply?.players };
  }));
  return results.filter(Boolean);
}

module.exports = { getAllServiceStatuses, statusOf, selectContainer };
