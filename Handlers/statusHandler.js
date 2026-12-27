const { schedule } = require("../Utils/tasks");
const { EmbedBuilder } = require("discord.js");
const { getAllServiceStatuses } = require("../Services/serverStatus");
const fs = require("fs");
const path = require("path");

const STATUS_CHANNEL_ID = process.env.STATUS_CHANNEL_ID || "";
const UPDATE_INTERVAL = parseInt(process.env.STATUS_UPDATE_INTERVAL) || 60_000;

// ─── Persistencia del ID del mensaje ─────────────────────────────────────────
// Guarda el ID en un archivo junto al bot para que sobreviva reinicios
const ID_FILE = process.env.STATUS_MESSAGE_FILE || path.join(__dirname, "..", "status_message_id.json");

function loadMessageId() {
  try {
    if (fs.existsSync(ID_FILE)) {
      const data = JSON.parse(fs.readFileSync(ID_FILE, "utf8"));
      return data.messageId || null;
    }
  } catch (_) {}
  return null;
}

function saveMessageId(id) {
  try {
    fs.writeFileSync(ID_FILE, JSON.stringify({ messageId: id }), "utf8");
  } catch (err) {
    console.error("[ServerStatus] No se pudo guardar el ID del mensaje:", err.message);
  }
}

let statusMessageId = loadMessageId();

if (statusMessageId) {
  console.log(`[ServerStatus] ID de mensaje previo cargado: ${statusMessageId}`);
}

function buildEmbed(services) {
  const offline = services.filter(s => s.status === "offline").map(s => s.name);
  const unknown = services.filter(s => s.status === "unknown").map(s => s.name);
  const summary = [];
  if (offline.length) summary.push("🔴 Apagados: **" + offline.join(", ") + "**");
  if (unknown.length) summary.push("🟡 Sin respuesta: **" + unknown.join(", ") + "**");
  if (!services.length) summary.push("No se detectaron servidores. Comprueba el acceso del monitor.");
  const embed = new EmbedBuilder()
    .setTitle("🖥️ Estado de los servidores")
    .setColor(offline.length ? 0xf04747 : unknown.length || !services.length ? 0xffb54e : 0x43b581)
    .setTimestamp()
    .setFooter({ text: "Actualización cada " + UPDATE_INTERVAL / 1000 + "s" })
    .setDescription(summary.join("\n") || "✅ Todos los servidores detectados responden.");

  for (const svc of services) {
    const labels = {
      online: "🟢 **En línea**", idle: "🟢 **En línea · Sin mundo activo**",
      offline: "🔴 **Apagado**", unknown: "🟡 **Sin respuesta**",
    };
    const lines = [labels[svc.status]];
    if (svc.restarted) lines.push("🔄 Reiniciado recientemente");
    if (svc.active && svc.uptime) lines.push("⏱️ Activo desde hace " + svc.uptime);
    if (svc.players) lines.push("👥 Jugadores: " + svc.players.current + (svc.players.max == null ? "" : "/" + svc.players.max));
    embed.addFields({ name: svc.emoji + "  " + svc.name, value: lines.join("\n"), inline: true });
  }
  return embed;
}

async function postOrUpdateStatus(client) {
  if (!STATUS_CHANNEL_ID) {
    console.warn("[ServerStatus] STATUS_CHANNEL_ID no definido en .env");
    return;
  }

  const channel = await client.channels.fetch(STATUS_CHANNEL_ID).catch(() => null);
  if (!channel) {
    console.error(`[ServerStatus] Canal no encontrado: ${STATUS_CHANNEL_ID}`);
    return;
  }

  const embed = buildEmbed(await getAllServiceStatuses());

  // Intentar editar el mensaje existente
  if (statusMessageId) {
    const existing = await channel.messages.fetch(statusMessageId).catch(() => null);
    if (existing) {
      await existing.edit({ embeds: [embed] });
      return; // ✅ Editado, no crear uno nuevo
    } else {
      // El mensaje fue borrado manualmente, limpiar el ID guardado
      console.log("[ServerStatus] Mensaje anterior no encontrado, creando uno nuevo...");
      statusMessageId = null;
      saveMessageId(null);
    }
  }

  // Crear mensaje nuevo y guardar su ID
  const newMsg = await channel.send({ embeds: [embed] });
  statusMessageId = newMsg.id;
  saveMessageId(newMsg.id);
  console.log(`[ServerStatus] Nuevo mensaje creado y guardado: ${newMsg.id}`);
}

// ─── Iniciar monitor ──────────────────────────────────────────────────────────
function startStatusMonitor(client) {
  if (!STATUS_CHANNEL_ID || client.statusTimer) return;
  client.statusTimer = schedule("Status", () => postOrUpdateStatus(client), UPDATE_INTERVAL, true);
  console.log(`[ServerStatus] Monitor iniciado. Canal: ${STATUS_CHANNEL_ID} | Intervalo: ${UPDATE_INTERVAL / 1000}s`);
}

module.exports = { startStatusMonitor, buildEmbed };
