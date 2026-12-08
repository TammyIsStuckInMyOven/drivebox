import http from "node:http";
import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { exec, spawnSync } from "node:child_process";

const PORT = 8787;
const REDIRECT_URI = `http://localhost:${PORT}/callback`;
const SCOPE = "https://www.googleapis.com/auth/drive.file";

function putSecret(name, value) {
  const res = spawnSync("npx", ["wrangler", "secret", "put", name], {
    input: `${value}\n`,
    encoding: "utf-8",
    shell: true,
    stdio: ["pipe", "inherit", "inherit"],
  });
  if (res.status !== 0) {
    throw new Error(`Failed to upload secret ${name}`);
  }
}

const rl = readline.createInterface({ input, output });
const clientId = (await rl.question("Google OAuth Client ID (...apps.googleusercontent.com): ")).trim();
const clientSecret = (await rl.question("Google OAuth Client Secret (GOCSPX-...): ")).trim();
rl.close();

if (!clientId || !clientSecret) {
  console.error("Both Client ID and Client Secret are required.");
  process.exit(1);
}

const authUrl =
  "https://accounts.google.com/o/oauth2/v2/auth?" +
  new URLSearchParams({
    client_id: clientId,
    redirect_uri: REDIRECT_URI,
    response_type: "code",
    scope: SCOPE,
    access_type: "offline",
    prompt: "consent",
  }).toString();

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || "/", `http://localhost:${PORT}`);
  if (url.pathname !== "/callback") {
    res.writeHead(404).end("Not found");
    return;
  }

  const code = url.searchParams.get("code");
  const error = url.searchParams.get("error");
  if (error || !code) {
    res.writeHead(400).end(`OAuth error: ${error || "missing code"}`);
    server.close();
    process.exit(1);
  }

  try {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: REDIRECT_URI,
        grant_type: "authorization_code",
      }),
    });
    const data = await tokenRes.json();
    if (!tokenRes.ok || !data.refresh_token) {
      res.writeHead(500).end("Failed to obtain refresh token. Check terminal.");
      console.error("Token response:", data);
      server.close();
      process.exit(1);
    }

    // Reuse existing 'drivebox' folder if present, else create one
    let folderId = null;
    const listRes = await fetch(
      "https://www.googleapis.com/drive/v3/files?" +
        new URLSearchParams({
          q: "name = 'drivebox' and mimeType = 'application/vnd.google-apps.folder' and trashed = false",
          fields: "files(id,name)",
          pageSize: "1",
        }).toString(),
      { headers: { Authorization: `Bearer ${data.access_token}` } }
    );
    const listData = await listRes.json();
    if (listData?.files?.length) {
      folderId = listData.files[0].id;
      console.log(`\nReusing existing 'drivebox' folder: ${folderId}`);
    } else {
      const folderRes = await fetch("https://www.googleapis.com/drive/v3/files?fields=id,name", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${data.access_token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: "drivebox",
          mimeType: "application/vnd.google-apps.folder",
        }),
      });
      const folderData = await folderRes.json();
      folderId = folderData?.id;
      console.log(`\nCreated new 'drivebox' folder: ${folderId}`);
    }

    res.writeHead(200, { "Content-Type": "text/plain" });
    res.end("Success! Uploading secrets to Cloudflare automatically — check your terminal.");

    console.log("\nUploading secrets directly to Cloudflare Worker...");
    putSecret("GOOGLE_CLIENT_ID", clientId);
    putSecret("GOOGLE_CLIENT_SECRET", clientSecret);
    putSecret("GOOGLE_REFRESH_TOKEN", data.refresh_token);
    if (folderId) {
      putSecret("DRIVE_FOLDER_ID", folderId);
    }

    console.log("\nALL DONE! Refresh https://drivebox.idwhatname.workers.dev and upload a file!\n");
    server.close();
    process.exit(0);
  } catch (err) {
    res.writeHead(500).end("Unexpected error. Check terminal.");
    console.error(err);
    server.close();
    process.exit(1);
  }
});

server.listen(PORT, () => {
  console.log(`\nOpening Google sign-in in your browser...\nIf it doesn't open, visit:\n${authUrl}\n`);
  exec(`start "" "${authUrl}"`);
});
