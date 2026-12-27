const net = require("node:net");
const dgram = require("node:dgram");

function tcp(host, port, request, parse) {
  return new Promise(resolve => {
    const socket = net.createConnection({ host, port });
    const timer = setTimeout(() => finish(null), 4500);
    function finish(result) {
      clearTimeout(timer);
      socket.destroy();
      resolve(result);
    }
    let buffer = Buffer.alloc(0);
    socket.on("connect", () => socket.write(request));
    socket.on("error", () => finish(null));
    socket.on("close", () => finish(null));
    socket.on("data", chunk => {
      buffer = Buffer.concat([buffer, chunk]);
      if (buffer.length > 1024 * 1024) return finish(null);
      try {
        const result = parse(buffer, socket);
        if (result !== undefined) finish(result);
      } catch {
        finish(null);
      }
    });
  });
}

function varInt(value) {
  const bytes = [];
  do {
    bytes.push((value & 127) | (value > 127 ? 128 : 0));
    value >>>= 7;
  } while (value);
  return Buffer.from(bytes);
}

function parseStatus(buffer) {
  let offset = 0;
  function read() {
    let value = 0;
    for (let shift = 0; shift < 28; shift += 7) {
      if (offset >= buffer.length) return undefined;
      const byte = buffer[offset++];
      value |= (byte & 127) << shift;
      if (byte < 128) return value;
    }
    throw new Error("VarInt inválido");
  }
  const length = read();
  if (length === undefined || buffer.length < offset + length) return;
  const end = offset + length;
  if (read() !== 0 || read() !== end - offset) return null;
  const data = JSON.parse(buffer.toString("utf8", offset, end));
  if (!data.version && !data.players && !data.description) return null;
  return { players: counts(data.players?.online, data.players?.max) };
}

function counts(current, max) {
  return Number.isSafeInteger(current) && current >= 0
    ? { current, max: Number.isSafeInteger(max) && max >= 0 ? max : null } : null;
}

function minecraftPing(host, port) {
  const address = Buffer.from(process.env.MINECRAFT_SERVER_NAME || host);
  const handshake = Buffer.concat([Buffer.from([0]), varInt(767), varInt(address.length), address,
    Buffer.from([port >> 8, port & 255, 1])]);
  return tcp(host, port, Buffer.concat([varInt(handshake.length), handshake, Buffer.from([1, 0])]), parseStatus);
}

function packet(id, type, text) {
  const data = Buffer.alloc(14 + Buffer.byteLength(text));
  data.writeInt32LE(data.length - 4);
  data.writeInt32LE(id, 4);
  data.writeInt32LE(type, 8);
  data.write(text, 12);
  return data;
}

function rcon(host, port, password) {
  let offset = 0;
  let authenticated = false;
  return tcp(host, port, packet(1, 3, password), (buffer, socket) => {
    while (buffer.length - offset >= 4) {
      const size = buffer.readInt32LE(offset);
      if (size < 10 || size > 65536) return null;
      if (buffer.length - offset < size + 4) return;
      const id = buffer.readInt32LE(offset + 4);
      const type = buffer.readInt32LE(offset + 8);
      const body = buffer.toString("utf8", offset + 12, offset + size + 2);
      offset += size + 4;
      if (id === -1) return null;
      if (!authenticated && id === 1 && type === 2) {
        authenticated = true;
        socket.write(packet(2, 2, "list"));
      } else if (authenticated && id === 2 && type === 0) {
        const match = body.split(":")[0].match(/(\d+)\D+(\d+)/);
        return { players: match ? counts(Number(match[1]), Number(match[2])) : null };
      }
    }
  });
}

async function minecraft() {
  const host = process.env.MINECRAFT_HOST || process.env.MINECRAFT_RCON_HOST || "127.0.0.1";
  const result = await minecraftPing(host, Number(process.env.MINECRAFT_PORT || 25565)).catch(() => null);
  const password = process.env.MINECRAFT_RCON_PASS || process.env.RCON_PASSWORD;
  if (result?.players || !password) return result;
  return await rcon(process.env.MINECRAFT_RCON_HOST || host, Number(process.env.MINECRAFT_RCON_PORT || 25575), password).catch(() => null) || result;
}

function parseInfo(msg) {
  if (msg.length < 12 || msg.readInt32LE(0) !== -1 || msg[4] !== 0x49) return null;
  let offset = 6;
  for (let i = 0; i < 4; i++) {
    const end = msg.indexOf(0, offset);
    if (end < 0) return null;
    offset = end + 1;
  }
  return counts(msg[offset + 2], msg[offset + 3]);
}

function steam(host, port) {
  return new Promise(resolve => {
    const socket = dgram.createSocket("udp4");
    const request = Buffer.from("\xff\xff\xff\xffTSource Engine Query\0", "latin1");
    const timer = setTimeout(() => finish(null), 4500);
    let done = false;
    let challenged = false;
    function finish(result) {
      if (done) return;
      done = true;
      clearTimeout(timer);
      socket.close();
      resolve(result);
    }
    socket.on("error", () => finish(null));
    socket.on("message", msg => {
      if (!challenged && msg.length === 9 && msg.readInt32LE(0) === -1 && msg[4] === 0x41) {
        challenged = true;
        return socket.send(Buffer.concat([request, msg.subarray(5)]));
      }
      const players = parseInfo(msg);
      finish(players ? { players } : null);
    });
    try {
      socket.connect(port, host, () => { if (!done) socket.send(request); });
    } catch {
      finish(null);
    }
  });
}

async function foundry() {
  const host = process.env.FOUNDRY_HOST || "127.0.0.1";
  const port = Number(process.env.FOUNDRY_PORT || 30000);
  const response = await fetch("http://" + host + ":" + port + "/api/status", {
    signal: AbortSignal.timeout(5000), redirect: "error",
  });
  if (!response.ok) return null;
  const data = await response.json();
  if (typeof data.active !== "boolean") return null;
  return {
    idle: !data.active,
    players: data.active ? counts(Array.isArray(data.users) ? data.users.length : data.users) : null,
    startedAt: Number.isFinite(data.uptime) && data.uptime > 0 ? new Date(Date.now() - data.uptime) : null,
  };
}

module.exports = { minecraft, steam, foundry, parseInfo, parseStatus };
