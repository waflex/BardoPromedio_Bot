/**
 * Script to refresh YouTube cookies for DisTube
 * 
 * OPTIONS:
 * 1. Automatic (if yt-dlp is available):
 *    node refresh-cookies.js
 * 
 * 2. Manual method:
 *    - Open YouTube in browser (logged in)
 *    - F12 → Application → Cookies → https://www.youtube.com
 *    - Copy all cookies in Netscape format to yt-cookies.txt
 */

const { execSync } = require("child_process");
const fs = require("fs");
const path = require("path");

console.log("[Cookies] Starting cookie refresh...");
console.log("[Cookies] Current directory:", __dirname);

// Check if cookie file exists
const cookieFile = path.join(__dirname, "yt-cookies.txt");
console.log("[Cookies] Cookie file path:", cookieFile);

// Try to find yt-dlp
let ytdlpPath = null;
const possiblePaths = [
  "yt-dlp",
  "node_modules/.bin/yt-dlp",
  "node_modules/yt-dlp/bin/yt-dlp.exe",
  "C:\\Users\\madar\\AppData\\Local\\Microsoft\\WinGet\\Links\\yt-dlp.exe"
];

for (const p of possiblePaths) {
  try {
    execSync(`${p} --version`, { stdio: "pipe" });
    ytdlpPath = p;
    console.log(`[Cookies] Found yt-dlp at: ${p}`);
    break;
  } catch (e) {
    // Continue searching
  }
}

if (ytdlpPath) {
  // Try to export cookies from browsers
  const browsers = ["chrome", "firefox", "edge", "brave"];
  let success = false;

  for (const browser of browsers) {
    try {
      console.log(`[Cookies] Trying to export from ${browser}...`);
      
      execSync(
        `${ytdlpPath} --cookies-from-browser ${browser} --cookies ${cookieFile} -F "title" "https://www.youtube.com/watch?v=dQw4w9WgXcQ"`,
        { stdio: "pipe", timeout: 30000 }
      );
      
      if (fs.existsSync(cookieFile) && fs.statSync(cookieFile).size > 100) {
        console.log(`✅ Cookies exported from ${browser} successfully!`);
        success = true;
        break;
      }
    } catch (error) {
      console.log(`[Cookies] Failed to export from ${browser}: ${error.message}`);
    }
  }

  if (!success) {
    console.log("\n❌ Could not automatically export cookies.");
  }
} else {
  console.log("❌ yt-dlp not found automatically.");
}

// Show manual instructions
console.log("\n📋 MANUAL METHOD (if automatic failed):");
console.log("1. Open YouTube in your browser (make sure you're logged in)");
console.log("2. Press F12 to open Developer Tools");
console.log("3. Go to Application → Storage → Cookies → https://www.youtube.com");
console.log("4. Look for cookies: SESSION_TOKEN, VISITOR_INFO1_LIVE, etc.");
console.log("5. Create yt-cookies.txt in Netscape format:");
console.log("");
console.log("# Netscape HTTP Cookie File");
console.log(".youtube.com\tTRUE\t/\tTRUE\t1234567890\tSESSION_TOKEN\tvalue123");
console.log(".youtube.com\tTRUE\t/\tTRUE\t1234567890\tVISITOR_INFO1_LIVE\tvalue456");
console.log("");

// Verify cookies file
if (fs.existsSync(cookieFile)) {
  const stats = fs.statSync(cookieFile);
  console.log(`\n[Cookies] File size: ${stats.size} bytes`);
  
  if (stats.size < 100) {
    console.log("⚠️ Warning: Cookie file seems too small, might be empty or invalid");
  } else {
    const lines = fs.readFileSync(cookieFile, "utf-8").split("\n").length;
    console.log(`✅ Cookie file looks valid (${lines} lines)`);
  }
} else {
  console.log("\n❌ No cookie file found. Create yt-cookies.txt manually.");
}

console.log("\n[Cookies] Done! Restart the bot to use new cookies.");
