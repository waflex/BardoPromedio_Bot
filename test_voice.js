require("dotenv").config();

const { Client, GatewayIntentBits } = require("discord.js");
const { DisTube } = require("distube");
const { SpotifyPlugin } = require("@distube/spotify");
const { SoundCloudPlugin } = require("@distube/soundcloud");
const { YtDlpPlugin } = require("@distube/yt-dlp");

const GUILD_ID = "641330262231482368";
const VOICE_CHANNEL_ID = "641330262915022861";

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildVoiceStates,
    GatewayIntentBits.GuildMessages,
  ],
});

// Initialize DisTube
const ffmpeg = require("ffmpeg-static");
console.log("[Music] ffmpeg:", ffmpeg);

// Add ffmpeg to PATH so DisTube can find it
const path = require("path");
const fs = require("fs");
const ffmpegDir = path.dirname(ffmpeg);
process.env.PATH = ffmpegDir + ";" + process.env.PATH;
console.log("[Music] Added to PATH:", ffmpegDir);

// Verify ffmpeg is accessible
try {
  require("child_process").execSync("ffmpeg -version", { stdio: "ignore" });
  console.log("✅ ffmpeg is now accessible from PATH");
} catch (e) {
  console.log("❌ ffmpeg still not accessible:", e.message);
}

client.distube = new DisTube(client, {
  emitNewSongOnly: true,
  emitAddSongWhenCreatingQueue: false,
  emitAddListWhenCreatingQueue: false,
  nsfw: true,
  plugins: [
    new SpotifyPlugin(),
    new SoundCloudPlugin(),
    new YtDlpPlugin(),
  ],
});

console.log("[DisTube] Initialized for testing");

client.once("ready", async () => {
  console.log("Bot ready:", client.user.tag);
  console.log("\nTesting DisTube playback...\n");

  // Get guild and channel
  const guild = client.guilds.cache.get(GUILD_ID);
  if (!guild) {
    console.error(`❌ Guild ${GUILD_ID} not found!`);
    process.exit(1);
  }

  const channel = guild.channels.cache.get(VOICE_CHANNEL_ID);
  if (!channel) {
    console.error(`❌ Voice channel ${VOICE_CHANNEL_ID} not found!`);
    process.exit(1);
  }

  console.log(`[Test] Guild: ${guild.name}`);
  console.log(`[Test] Voice Channel: ${channel.name} (${VOICE_CHANNEL_ID})`);
  console.log(`[Test] Bot: ${client.user.tag}\n`);

  // Test DisTube play - let DisTube handle the voice connection
  try {
    console.log("[DisTube] Calling distube.play() with 'foo fighters'...\n");

    await client.distube.play(channel, "foo fighters", {
      member: guild.members.cache.get(client.user.id),
      textChannel: channel,
    });

    console.log("[DisTube] Play command sent successfully!");
    console.log("[Audio] Bot should be joining and playing now. Check Discord!\n");

    // Wait 30 seconds to test playback
    console.log("[Test] Keeping connection alive for 30 seconds...\n");

    setTimeout(() => {
      console.log("\n[Test] Test complete. Stopping playback...");
      const queue = client.distube.getQueue(guild);
      if (queue) {
        queue.stop();
      }
      setTimeout(() => {
        console.log("[Test] Exiting...");
        client.destroy();
        process.exit(0);
      }, 2000);
    }, 30_000);

  } catch (playError) {
    console.error("\n❌ DisTube play failed:", playError.message);
    console.error(playError);
    setTimeout(() => {
      client.destroy();
      process.exit(1);
    }, 2000);
  }
});

// Monitor DisTube events
client.distube.on("playSong", (queue, song) => {
  console.log("\n🎵 [DisTube] Now playing:", song.name, `(${song.formattedDuration})`);
  console.log("[DisTube] URL:", song.url);
  console.log("[DisTube] Source:", song.source);
});

client.distube.on("addSong", (queue, song) => {
  console.log("\n➕ [DisTube] Added to queue:", song.name);
});

client.distube.on("error", (channel, error) => {
  console.error("\n❌ [DisTube] Error:", error.message);
  if (error.errorCode) {
    console.error("[DisTube] Error Code:", error.errorCode);
  }
});

client.distube.on("debug", (text) => {
  console.log("[DisTube Debug]", text);
});

client.login(process.env.DISCORD_TOKEN);
