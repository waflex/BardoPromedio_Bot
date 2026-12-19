const { execFile } = require("node:child_process");
const { promisify } = require("node:util");
const { join, dirname } = require("node:path");
const { ExtractorPlugin, Song, Playlist } = require("distube");

const run = promisify(execFile);
const binary = join(dirname(require.resolve("@distube/yt-dlp")), "..", "bin",
  process.platform === "win32" ? "yt-dlp.exe" : "yt-dlp");

async function metadata(input) {
  // Keep diagnostics on stderr. Only stdout contains the JSON document.
  try {
    const { stdout } = await run(binary, [
      "--ignore-config", "--no-warnings", "--dump-single-json", "--simulate",
      "--js-runtimes", "node", "--format", "ba[protocol^=m3u8]/ba/ba*", "--", input,
    ], { windowsHide: true, timeout: 60000, maxBuffer: 32 * 1024 * 1024 });
    return JSON.parse(stdout);
  } catch (error) {
    const reason = error instanceof SyntaxError ? "JSON" :
      error.killed ? "TIMEOUT" : error.code;
    console.error("[yt-dlp]", reason, error.stderr?.match(/sign in|unavailable|403|429|unsupported URL|no video formats|unknown option/i)?.[0] ?? "");
    throw new Error("No se pudo obtener el audio de la fuente.");
  }
}

class AudioExtractor extends ExtractorPlugin {
  validate(url) {
    return /^https?:\/\//i.test(url);
  }

  song(info, options) {
    const song = new Song({
      plugin: this, source: info.extractor, playFromSource: true,
      id: info.id, name: info.title, url: info.webpage_url || info.original_url,
      thumbnail: info.thumbnail, duration: info.duration ?? 0, isLive: info.is_live,
      uploader: { name: info.uploader, url: info.uploader_url },
      ageRestricted: info.age_limit >= 18, views: info.view_count, likes: info.like_count,
    }, options);
    if (info.url) song.stream.url = info.url;
    return song;
  }

  async searchSong(query, options) {
    const result = await metadata("ytsearch1:" + query);
    const first = result.entries?.[0];
    return first ? this.song(first, options) : null;
  }

  async resolve(url, options) {
    const info = await metadata(url);
    if (!info.entries) return this.song(info, options);
    return new Playlist({
      id: String(info.id), name: info.title, source: info.extractor, url,
      songs: info.entries.filter(Boolean).map(entry => this.song(entry, options)),
    }, options);
  }

  async getStreamURL(song) {
    return song.stream.url || (await metadata(song.url)).url;
  }

  getRelatedSongs() { return []; }
}

module.exports = AudioExtractor;
