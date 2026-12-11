import {
  Env,
  createResumableUploadSession,
  deleteFile,
  fetchFileStream,
  getFileMetadata,
  getResumableUploadStatus,
  getStorageQuota,
  listFolderFiles,
  uploadFileDirectly,
} from "./drive";
import { renderHomeHtml } from "./ui";

type AuthRole = "admin" | "friend";

interface AuthResult {
  role: AuthRole;
  label: string;
}

interface LinkRecord {
  driveId: string;
  name: string;
  mimeType: string;
  size?: string;
  expiresAt?: number;
  uploadedBy?: string;
}

const EXT_MIME: Record<string, string> = {
  ".mp4": "video/mp4",
  ".m4v": "video/mp4",
  ".mov": "video/mp4",
  ".webm": "video/webm",
  ".mkv": "video/x-matroska",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".mp3": "audio/mpeg",
  ".ogg": "audio/ogg",
  ".wav": "audio/wav",
  ".pdf": "application/pdf",
  ".txt": "text/plain; charset=utf-8",
  ".md": "text/plain; charset=utf-8",
  ".json": "application/json; charset=utf-8",
};

const EXPIRY_TTL: Record<string, number> = {
  "1h": 3600,
  "24h": 86400,
  "7d": 604800,
};

interface FriendKey {
  label: string;
  pass: string;
}

interface AccessRequest {
  id: string;
  discord: string;
  reason: string;
  createdAt: number;
}

interface FeedItem {
  driveId: string;
  slug: string;
  name: string;
  title: string;
  mimeType: string;
  size?: string;
  sharedBy: string;
  sharedAt: number;
  expiresAt?: number;
}

const KEYS_KV_KEY = "config:friends";
const APPS_KV_KEY = "config:applications";
const FEED_KV_KEY = "config:feed";

async function getFeedItems(env: Env): Promise<FeedItem[]> {
  const raw = await env.LINKS.get(FEED_KV_KEY);
  if (!raw) return [];
  try {
    const items = JSON.parse(raw) as FeedItem[];
    const now = Date.now();
    return items.filter((item) => !item.expiresAt || item.expiresAt > now);
  } catch {
    return [];
  }
}

async function saveFeedItems(env: Env, items: FeedItem[]): Promise<void> {
  await env.LINKS.put(FEED_KV_KEY, JSON.stringify(items.slice(0, 100)));
}

async function incrementView(env: Env, driveId: string): Promise<void> {
  try {
    const key = `v:${driveId}`;
    const cur = Number((await env.LINKS.get(key)) || 0);
    await env.LINKS.put(key, String(cur + 1));
  } catch {
    // ignore KV write errors on view count
  }
}

async function getViews(env: Env, driveId: string): Promise<number> {
  try {
    return Number((await env.LINKS.get(`v:${driveId}`)) || 0);
  } catch {
    return 0;
  }
}

async function getAccessRequests(env: Env): Promise<AccessRequest[]> {
  const raw = await env.LINKS.get(APPS_KV_KEY);
  if (!raw) return [];
  try {
    return JSON.parse(raw) as AccessRequest[];
  } catch {
    return [];
  }
}

async function saveAccessRequests(env: Env, apps: AccessRequest[]): Promise<void> {
  await env.LINKS.put(APPS_KV_KEY, JSON.stringify(apps));
}

function parseEnvFriends(raw: string | undefined): FriendKey[] {
  const out: FriendKey[] = [];
  for (const entry of (raw || "").split(",")) {
    const trimmed = entry.trim();
    if (!trimmed) continue;
    const colonIdx = trimmed.indexOf(":");
    if (colonIdx > 0) {
      const label = trimmed.slice(0, colonIdx).trim();
      const pass = trimmed.slice(colonIdx + 1).trim();
      if (label && pass) out.push({ label, pass });
    } else {
      out.push({ label: "friend", pass: trimmed });
    }
  }
  return out;
}

async function getFriendKeys(env: Env): Promise<FriendKey[]> {
  const stored = await env.LINKS.get(KEYS_KV_KEY);
  if (stored !== null) {
    try {
      return JSON.parse(stored) as FriendKey[];
    } catch {
      return [];
    }
  }
  // Seed KV from env.FRIEND_PASSPHRASES on first use
  const seeded = parseEnvFriends(env.FRIEND_PASSPHRASES);
  if (seeded.length > 0) {
    await env.LINKS.put(KEYS_KV_KEY, JSON.stringify(seeded));
  }
  return seeded;
}

async function saveFriendKeys(env: Env, keys: FriendKey[]): Promise<void> {
  await env.LINKS.put(KEYS_KV_KEY, JSON.stringify(keys));
}

async function authenticate(req: Request, env: Env): Promise<AuthResult | null> {
  const provided = (req.headers.get("X-Passphrase") || "").trim();
  if (!provided) return null;

  const adminPass = (env.UPLOAD_PASSPHRASE || "").trim();
  if (adminPass && provided === adminPass) {
    return { role: "admin", label: "revident" };
  }

  const friends = await getFriendKeys(env);
  for (const f of friends) {
    if (f.pass && provided === f.pass) {
      return { role: "friend", label: f.label };
    }
  }

  return null;
}

function extractExtension(filename: string): string {
  const dot = filename.lastIndexOf(".");
  if (dot <= 0) return "";
  const ext = filename.slice(dot).toLowerCase().replace(/[^.a-z0-9]/g, "");
  return ext.length <= 10 ? ext : "";
}

const DANGEROUS_EXTS = new Set([".html", ".htm", ".xhtml", ".svg", ".xml", ".js", ".mjs", ".swf"]);

function safeDownloadName(name: string): string {
  return (name || "file").replace(/[\r\n"\\]/g, "").slice(0, 180) || "file";
}

function resolveMimeType(filename: string, driveMime?: string | null): string {
  const ext = extractExtension(filename);
  if (ext && DANGEROUS_EXTS.has(ext)) return "text/plain; charset=utf-8";
  if (ext && EXT_MIME[ext]) return EXT_MIME[ext];
  if (driveMime && driveMime !== "application/octet-stream") {
    if (/html|svg|javascript|xml/i.test(driveMime)) return "text/plain; charset=utf-8";
    return driveMime;
  }
  return "application/octet-stream";
}

async function checkAuthRateLimit(req: Request, env: Env): Promise<boolean> {
  const ip = req.headers.get("CF-Connecting-IP") || "unknown";
  const raw = await env.LINKS.get(`rl:auth:${ip}`);
  return Number(raw || 0) >= 12;
}

async function recordAuthFailure(req: Request, env: Env): Promise<void> {
  const ip = req.headers.get("CF-Connecting-IP") || "unknown";
  const key = `rl:auth:${ip}`;
  const count = Number((await env.LINKS.get(key)) || 0) + 1;
  await env.LINKS.put(key, String(count), { expirationTtl: 600 });
}

async function requireAuth(req: Request, env: Env): Promise<{ auth: AuthResult | null; response?: Response }> {
  if (await checkAuthRateLimit(req, env)) {
    return { auth: null, response: new Response("Too many failed attempts. Try again in 10 minutes.", { status: 429 }) };
  }
  const auth = await authenticate(req, env);
  if (!auth) {
    await recordAuthFailure(req, env);
    return { auth: null, response: new Response("Unauthorized", { status: 401 }) };
  }
  return { auth };
}

function sanitizeSlug(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 48);
}

function applySlugToFileName(origName: string, customSlug?: string): string {
  const clean = customSlug ? sanitizeSlug(customSlug) : "";
  if (!clean) return origName;
  const ext = extractExtension(origName);
  if (!ext) return clean;
  return clean.toLowerCase().endsWith(ext.toLowerCase()) ? clean : `${clean}${ext}`;
}

function slugFromBytes(bytes: Uint8Array): string {
  const chars = "abcdefghjkmnpqrstuvwxyz23456789";
  let out = "";
  for (const byte of bytes) {
    out += chars[byte % chars.length];
  }
  return out;
}

function randomSlug(length = 6): string {
  return slugFromBytes(crypto.getRandomValues(new Uint8Array(length)));
}

async function registerShortLink(
  env: Env,
  opts: {
    driveId: string;
    name: string;
    mimeType: string;
    size?: string;
    customSlug?: string;
    expiry?: string;
    uploadedBy?: string;
    retryable?: boolean;
  }
): Promise<{ slug: string; expiresAt?: number }> {
  const customSlug = opts.customSlug ? sanitizeSlug(opts.customSlug) : "";
  // A browser retry after a lost registration response should pick the same link.
  const seed = opts.retryable && !customSlug
    ? new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(opts.driveId)))
    : null;
  let slug = "";
  let saved: LinkRecord | null = null;
  for (let attempt = 0; attempt < 6; attempt++) {
    const candidate = customSlug || (seed ? slugFromBytes(seed.subarray(0, 6 + attempt)) : randomSlug(attempt === 5 ? 8 : 6));
    const existing = await env.LINKS.get<LinkRecord>(`s:${candidate}`, "json");
    if (!existing || (opts.retryable && existing.driveId === opts.driveId && existing.uploadedBy === opts.uploadedBy)) {
      slug = candidate;
      saved = existing;
      break;
    }
    if (customSlug) throw new Error(`Slug "${customSlug}" is already taken.`);
  }
  if (!slug) throw new Error("Could not find an available link name. Try a custom slug.");

  const ttl = opts.expiry && EXPIRY_TTL[opts.expiry] ? EXPIRY_TTL[opts.expiry] : undefined;
  const expiresAt = saved ? saved.expiresAt : ttl ? Date.now() + ttl * 1000 : undefined;

  const record: LinkRecord = {
    driveId: opts.driveId,
    name: opts.name,
    mimeType: opts.mimeType,
    size: opts.size,
    expiresAt,
    uploadedBy: opts.uploadedBy,
  };

  const putOpts = ttl ? { expirationTtl: ttl } : undefined;
  if (!saved) await env.LINKS.put(`s:${slug}`, JSON.stringify(record), putOpts);
  const reverseKey = `d:${opts.driveId}`;
  const reverseRecord = JSON.stringify({ slug, expiresAt, uploadedBy: opts.uploadedBy });
  if (!saved || await env.LINKS.get(reverseKey) !== reverseRecord) {
    const reverseOpts = saved ? (expiresAt ? { expiration: Math.ceil(expiresAt / 1000) } : undefined) : putOpts;
    await env.LINKS.put(reverseKey, reverseRecord, reverseOpts);
  }

  return { slug, expiresAt };
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    try {
      return await handleRequest(request, env, ctx);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      return new Response(`Error: ${msg}`, {
        status: 500,
        headers: { "Content-Type": "text/plain; charset=utf-8" },
      });
    }
  },
};

async function handleRequest(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  const url = new URL(request.url);
  const { pathname } = url;

  // 1. Minimal upload UI
  if (request.method === "GET" && pathname === "/") {
    return new Response(renderHomeHtml(env.SITE_NAME || "drivebox", url.origin), {
      headers: { "Content-Type": "text/html; charset=utf-8" },
    });
  }

  // 2. Direct file serving: GET /f/<slug-or-id>.<ext> or /raw/<slug-or-id>.<ext>
  if (
    (request.method === "GET" || request.method === "HEAD") &&
    (pathname.startsWith("/f/") || pathname.startsWith("/raw/"))
  ) {
    const isRaw = pathname.startsWith("/raw/");
    const prefixLen = isRaw ? 5 : 3;
    const rawSegment = pathname.slice(prefixLen).split("/")[0];
    const keyPart = rawSegment.split(".")[0];
    if (!keyPart || !/^[a-zA-Z0-9_-]{2,128}$/.test(keyPart)) {
      return new Response("Not found", { status: 404 });
    }

    const rangeHeader = request.headers.get("Range");
    const ua = request.headers.get("User-Agent") || "";
    const isDiscordBot = /Discordbot/i.test(ua);

    // Resolve short slug from KV first; fall back to direct Drive ID for backwards compatibility
    let driveId = keyPart;
    let fileName = rawSegment;
    let driveMime: string | undefined;
    let fileSize: string | undefined;
    let isExpiring = false;

    const kvRaw = await env.LINKS.get(`s:${keyPart.toLowerCase()}`);
    if (kvRaw) {
      const rec = JSON.parse(kvRaw) as LinkRecord;
      if (rec.expiresAt && Date.now() > rec.expiresAt) {
        return new Response("Link expired", { status: 410 });
      }
      driveId = rec.driveId;
      fileName = rec.name || rawSegment;
      driveMime = rec.mimeType;
      fileSize = rec.size;
      isExpiring = Boolean(rec.expiresAt);
    } else if (keyPart.length < 15) {
      // Short slug not found in KV (expired or invalid)
      return new Response("Not found", { status: 404 });
    }

    // Check Cloudflare edge cache for non-range, non-expiring, non-bot-embed requests
    const isPreview = url.searchParams.get("preview") === "1";
    const isInitialPlay = !rangeHeader || /^bytes=0-/i.test(rangeHeader);
    const shouldCountView = request.method === "GET" && !isDiscordBot && !isPreview && isInitialPlay;

    const cache = caches.default;
    const cacheKey = new Request(url.toString(), { method: "GET" });
    if (!isExpiring && !rangeHeader && request.method === "GET" && (!isDiscordBot || isRaw)) {
      const cached = await cache.match(cacheKey);
      if (cached) {
        if (shouldCountView) ctx.waitUntil(incrementView(env, driveId));
        return cached;
      }
    }

    // Verify file exists in Drivebox folder if not from KV or if metadata is missing
    if (!kvRaw || !fileSize) {
      const meta = await getFileMetadata(env, driveId);
      if (!meta) {
        return new Response("Not found", { status: 404 });
      }
      fileName = meta.name || fileName;
      driveMime = meta.mimeType;
      fileSize = meta.size;
    }

    const contentType = resolveMimeType(fileName, driveMime);
    const cacheControl = isExpiring
      ? "no-store"
      : "public, max-age=31536000, immutable";

    const isDangerous = DANGEROUS_EXTS.has(extractExtension(fileName));
    const disposition = isDangerous
      ? `attachment; filename="${safeDownloadName(fileName)}"`
      : `inline; filename="${safeDownloadName(fileName)}"`;

    const buildMediaHeaders = (len?: string | null, range?: string | null) => {
      const h = new Headers({
        "Content-Type": contentType,
        "Accept-Ranges": "bytes",
        "Cache-Control": cacheControl,
        "Content-Disposition": disposition,
        "X-Content-Type-Options": "nosniff",
        "Access-Control-Allow-Origin": "*",
      });
      if (isDangerous) {
        h.set("Content-Security-Policy", "sandbox; default-src 'none';");
      }
      if (len) h.set("Content-Length", len);
      if (range) h.set("Content-Range", range);
      return h;
    };

    if (request.method === "HEAD") {
      return new Response(null, { status: 200, headers: buildMediaHeaders(fileSize) });
    }

    const driveRes = await fetchFileStream(env, driveId, rangeHeader);
    if (!driveRes.ok && driveRes.status !== 206) {
      return new Response("Not found", { status: driveRes.status === 404 ? 404 : 502 });
    }

    const headers = buildMediaHeaders(
      driveRes.headers.get("Content-Length") || fileSize,
      driveRes.headers.get("Content-Range")
    );

    const response = new Response(driveRes.body, {
      status: driveRes.status,
      headers,
    });

    const sizeNum = Number(fileSize || 0);
    if (!isExpiring && !rangeHeader && driveRes.status === 200 && sizeNum > 0 && sizeNum <= 50 * 1024 * 1024) {
      ctx.waitUntil(cache.put(cacheKey, response.clone()));
    }
    if (shouldCountView) {
      ctx.waitUntil(incrementView(env, driveId));
    }

    return response;
  }

  // 3. Authenticated upload (ShareX / curl / <=20 MB browser files)
  if (request.method === "POST" && pathname === "/api/upload") {
    const auth = await authenticate(request, env);
    if (!auth) return new Response("Unauthorized", { status: 401 });

    const contentType = request.headers.get("Content-Type") || "";
    if (!contentType.includes("multipart/form-data")) {
      return new Response("Expected multipart/form-data with 'file' field", { status: 400 });
    }

    const formData = await request.formData();
    const file = formData.get("file");
    if (!file || typeof file === "string") {
      return new Response("Missing 'file' field", { status: 400 });
    }

    const customSlug = String(formData.get("slug") || "").trim() || undefined;
    const cleanSlug = customSlug && sanitizeSlug(customSlug);
    if (cleanSlug && await env.LINKS.get(`s:${cleanSlug}`)) {
      return new Response(`Slug "${cleanSlug}" is already taken.`, { status: 409 });
    }
    const expiry = String(formData.get("expiry") || "").trim() || undefined;
    const postToFeed = String(formData.get("feed") || "") === "1";
    const feedTitle = String(formData.get("title") || "").trim().slice(0, 80);
    const finalName = applySlugToFileName(file.name || "upload.bin", customSlug || feedTitle);

    const uploaded = await uploadFileDirectly(env, {
      name: finalName,
      mimeType: file.type || "application/octet-stream",
      body: await file.arrayBuffer(),
      size: file.size,
    });

    const { slug, expiresAt } = await registerShortLink(env, {
      driveId: uploaded.id,
      name: uploaded.name,
      mimeType: uploaded.mimeType,
      size: uploaded.size,
      customSlug,
      expiry,
      uploadedBy: auth.label,
    });

    if (postToFeed) {
      const feed = await getFeedItems(env);
      const nextFeed: FeedItem[] = [
        {
          driveId: uploaded.id,
          slug,
          name: uploaded.name,
          title: feedTitle || customSlug || slug,
          mimeType: resolveMimeType(uploaded.name, uploaded.mimeType),
          size: uploaded.size,
          sharedBy: auth.label,
          sharedAt: Date.now(),
          expiresAt,
        },
        ...feed.filter((x) => x.driveId !== uploaded.id),
      ];
      await saveFeedItems(env, nextFeed);
    }

    const directUrl = `${url.origin}/f/${slug}${extractExtension(uploaded.name)}`;
    return json({
      id: uploaded.id,
      slug,
      name: uploaded.name,
      size: uploaded.size,
      expiresAt,
      url: directUrl,
    });
  }

  // 4. Instant text / code paste ("Pastebin mode")
  if (request.method === "POST" && pathname === "/api/paste") {
    const auth = await authenticate(request, env);
    if (!auth) return new Response("Unauthorized", { status: 401 });

    const body = (await request.json()) as {
      text?: string;
      filename?: string;
      slug?: string;
      expiry?: string;
    };
    const text = body.text || "";
    if (!text.trim()) {
      return new Response("Empty paste", { status: 400 });
    }

    const encoded = new TextEncoder().encode(text);
    const rawName = (body.filename || "").trim() || `paste-${randomSlug(4)}.txt`;
    const finalName = rawName.includes(".") ? rawName : `${rawName}.txt`;

    const uploaded = await uploadFileDirectly(env, {
      name: finalName,
      mimeType: "text/plain; charset=utf-8",
      body: encoded,
      size: encoded.byteLength,
    });

    const { slug, expiresAt } = await registerShortLink(env, {
      driveId: uploaded.id,
      name: uploaded.name,
      mimeType: "text/plain; charset=utf-8",
      size: String(encoded.byteLength),
      customSlug: body.slug,
      expiry: body.expiry,
      uploadedBy: auth.label,
    });

    const directUrl = `${url.origin}/f/${slug}${extractExtension(uploaded.name)}`;
    return json({
      id: uploaded.id,
      slug,
      name: uploaded.name,
      size: String(encoded.byteLength),
      expiresAt,
      url: directUrl,
    });
  }

  // 5. Resumable upload session for large (>20 MB) browser files directly to Drive
  if (request.method === "POST" && pathname === "/api/upload-session") {
    const auth = await authenticate(request, env);
    if (!auth) return new Response("Unauthorized", { status: 401 });

    const body = (await request.json()) as {
      name?: string;
      mimeType?: string;
      size?: number;
      slug?: string;
    };

    // Pre-check custom slug availability before uploading a huge file
    if (body.slug) {
      const clean = sanitizeSlug(body.slug);
      if (clean && (await env.LINKS.get(`s:${clean}`))) {
        return new Response(`Slug "${clean}" is already taken.`, { status: 409 });
      }
    }

    const sessionName = applySlugToFileName(body.name || "upload.bin", body.slug);
    const uploadUrl = await createResumableUploadSession(env, {
      name: sessionName,
      mimeType: body.mimeType || "application/octet-stream",
      size: body.size,
      origin: request.headers.get("Origin") || url.origin,
    });

    return json({ uploadUrl });
  }

  // Check Drive's acknowledged byte count without relying on browser CORS exposing Range.
  if (request.method === "POST" && pathname === "/api/upload-session/status") {
    const auth = await authenticate(request, env);
    if (!auth) return new Response("Unauthorized", { status: 401 });

    const body = await request.json() as { uploadUrl?: string; size?: number };
    if (typeof body.uploadUrl !== "string" || body.uploadUrl.length > 4096 || !URL.canParse(body.uploadUrl) ||
        typeof body.size !== "number" || !Number.isSafeInteger(body.size) || body.size <= 0) {
      return new Response("Invalid upload session or file size", { status: 400 });
    }
    try {
      const status = await getResumableUploadStatus(body.uploadUrl, body.size);
      if ("error" in status) return new Response(status.error, { status: status.status });
      return json(status);
    } catch {
      return new Response("Could not check the Drive upload. Try again.", { status: 502 });
    }
  }

  // Register a link after the browser finishes sending the file to Drive.
  if (request.method === "POST" && pathname === "/api/register-link") {
    const auth = await authenticate(request, env);
    if (!auth) return new Response("Unauthorized", { status: 401 });

    const body = (await request.json()) as {
      driveId?: string;
      name?: string;
      mimeType?: string;
      size?: string;
      slug?: string;
      expiry?: string;
      feed?: boolean;
      title?: string;
    };
    if (!body.driveId) {
      return new Response("Missing driveId", { status: 400 });
    }

    const name = applySlugToFileName(body.name || "upload.bin", body.slug || body.title);
    const { slug, expiresAt } = await registerShortLink(env, {
      driveId: body.driveId,
      name,
      mimeType: body.mimeType || "application/octet-stream",
      size: body.size,
      customSlug: body.slug,
      expiry: body.expiry,
      uploadedBy: auth.label,
      retryable: true,
    });

    if (body.feed) {
      const feed = await getFeedItems(env);
      if (!feed.some((item) => item.driveId === body.driveId && item.slug === slug)) {
        const nextFeed: FeedItem[] = [
          {
            driveId: body.driveId,
            slug,
            name,
            title: (body.title || "").trim().slice(0, 80) || body.slug || slug,
            mimeType: resolveMimeType(name, body.mimeType),
            size: body.size,
            sharedBy: auth.label,
            sharedAt: Date.now(),
            expiresAt,
          },
          ...feed.filter((x) => x.driveId !== body.driveId),
        ];
        await saveFeedItems(env, nextFeed);
      }
    }

    const directUrl = `${url.origin}/f/${slug}${extractExtension(name)}`;
    return json({ slug, expiresAt, url: directUrl });
  }

  // 7. List recent uploads + Drive storage quota + user role
  if (request.method === "GET" && pathname === "/api/files") {
    const check = await requireAuth(request, env);
    if (!check.auth) return check.response!;
    const auth = check.auth;

    if (auth.role === "friend" && auth.label) {
      ctx.waitUntil(
        env.LINKS.put(`seen:${auth.label}`, String(Date.now())).catch(() => {})
      );
    }

    const [rawFiles, quota, feedItems] = await Promise.all([
      listFolderFiles(env, 60),
      auth.role === "admin" ? getStorageQuota(env) : Promise.resolve(null),
      getFeedItems(env),
    ]);
    const feedSet = new Set(feedItems.map((x) => x.driveId));

    const mapped = await Promise.all(
      rawFiles.map(async (f) => {
        const [revRaw, views] = await Promise.all([
          env.LINKS.get(`d:${f.id}`),
          getViews(env, f.id),
        ]);
        let slug: string | undefined;
        let expiresAt: number | undefined;
        let uploadedBy: string | undefined;
        if (revRaw) {
          try {
            const parsed = JSON.parse(revRaw) as {
              slug?: string;
              expiresAt?: number;
              uploadedBy?: string;
            };
            slug = parsed.slug;
            expiresAt = parsed.expiresAt;
            uploadedBy = parsed.uploadedBy === "admin" ? "revident" : parsed.uploadedBy;
          } catch {}
        }
        const key = slug || f.id;
        const canDelete =
          auth.role === "admin" || (Boolean(uploadedBy) && uploadedBy === auth.label);
        return {
          ...f,
          slug,
          expiresAt,
          uploadedBy,
          canDelete,
          views,
          inFeed: feedSet.has(f.id),
          url: `${url.origin}/f/${key}${extractExtension(f.name)}`,
        };
      })
    );

    // Friends only see their own uploads; admin sees everything
    const files =
      auth.role === "admin"
        ? mapped
        : mapped.filter((f) => f.uploadedBy === auth.label);

    return json({ role: auth.role, label: auth.label, quota, files });
  }

  // 8. Delete a file (Admin can delete any file; friends can delete their own uploads)
  if (request.method === "DELETE" && pathname.startsWith("/api/files/")) {
    const auth = await authenticate(request, env);
    if (!auth) return new Response("Unauthorized", { status: 401 });

    const fileId = pathname.slice("/api/files/".length).split("/")[0];
    const revRaw = await env.LINKS.get(`d:${fileId}`);
    let slugToDelete: string | undefined;
    let owner: string | undefined;
    if (revRaw) {
      try {
        const parsed = JSON.parse(revRaw) as { slug?: string; uploadedBy?: string };
        slugToDelete = parsed.slug;
        owner = parsed.uploadedBy;
      } catch {}
    }

    if (auth.role !== "admin" && (!owner || owner !== auth.label)) {
      return new Response("You can only delete your own uploads.", { status: 403 });
    }

    if (slugToDelete) await env.LINKS.delete(`s:${slugToDelete}`);
    if (revRaw) await env.LINKS.delete(`d:${fileId}`);
    await env.LINKS.delete(`v:${fileId}`);
    const feed = await getFeedItems(env);
    if (feed.some((x) => x.driveId === fileId)) {
      await saveFeedItems(env, feed.filter((x) => x.driveId !== fileId));
    }

    const ok = await deleteFile(env, fileId);
    if (!ok) return new Response("Not found", { status: 404 });
    return json({ deleted: true, id: fileId });
  }

  // 9. Admin-only passphrase management (list / create / revoke)
  if (pathname === "/api/keys" && request.method === "GET") {
    const auth = await authenticate(request, env);
    if (!auth) return new Response("Unauthorized", { status: 401 });
    if (auth.role !== "admin") return new Response("Forbidden", { status: 403 });
    const keys = await getFriendKeys(env);
    const enriched = await Promise.all(
      keys.map(async (k) => {
        const raw = await env.LINKS.get(`seen:${k.label}`);
        return { ...k, lastSeen: raw ? Number(raw) : null };
      })
    );
    return json({ keys: enriched });
  }

  if (pathname === "/api/keys" && request.method === "POST") {
    const auth = await authenticate(request, env);
    if (!auth) return new Response("Unauthorized", { status: 401 });
    if (auth.role !== "admin") return new Response("Forbidden", { status: 403 });

    const body = (await request.json()) as { label?: string; pass?: string };
    const label = (body.label || "").trim().toLowerCase().replace(/[^a-z0-9_-]/g, "").slice(0, 24);
    if (!label || label === "admin") {
      return new Response("Enter a valid friend name (letters/numbers).", { status: 400 });
    }

    const keys = await getFriendKeys(env);
    if (keys.some((k) => k.label === label)) {
      return new Response(`"${label}" already exists.`, { status: 409 });
    }

    const pass = (body.pass || "").trim() || `${label}-${randomSlug(8)}`;
    if (keys.some((k) => k.pass === pass) || pass === (env.UPLOAD_PASSPHRASE || "").trim()) {
      return new Response("That passphrase is already in use.", { status: 409 });
    }

    const next = [...keys, { label, pass }];
    await saveFriendKeys(env, next);
    return json({ key: { label, pass }, keys: next });
  }

  if (pathname.startsWith("/api/keys/") && request.method === "DELETE") {
    const auth = await authenticate(request, env);
    if (!auth) return new Response("Unauthorized", { status: 401 });
    if (auth.role !== "admin") return new Response("Forbidden", { status: 403 });

    const label = decodeURIComponent(pathname.slice("/api/keys/".length)).trim().toLowerCase();
    const keys = await getFriendKeys(env);
    const next = keys.filter((k) => k.label !== label);
    if (next.length === keys.length) {
      return new Response("Key not found.", { status: 404 });
    }
    await saveFriendKeys(env, next);
    await env.LINKS.delete(`seen:${label}`);
    return json({ deleted: true, label, keys: next });
  }

  // 10. Public access request form (rate-limited per IP)
  if (pathname === "/api/apply" && request.method === "POST") {
    const ip = request.headers.get("CF-Connecting-IP") || "unknown";
    const rlKey = `rl:apply:${ip}`;
    if (await env.LINKS.get(rlKey)) {
      return new Response("You already submitted a request recently. Try again later.", { status: 429 });
    }

    const body = (await request.json()) as { discord?: string; reason?: string };
    const discord = (body.discord || "").trim().replace(/^@+/, "").slice(0, 40);
    const reason = (body.reason || "").trim().slice(0, 300);
    if (!discord || !reason) {
      return new Response("Please enter your Discord username and a short reason.", { status: 400 });
    }

    const apps = await getAccessRequests(env);
    if (apps.length >= 50) {
      return new Response("Request queue is full right now.", { status: 429 });
    }

    const entry: AccessRequest = {
      id: randomSlug(8),
      discord,
      reason,
      createdAt: Date.now(),
    };
    await saveAccessRequests(env, [entry, ...apps]);
    await env.LINKS.put(rlKey, "1", { expirationTtl: 300 });
    return json({ ok: true, id: entry.id });
  }

  // 11. Admin-only: list / approve / deny access requests
  if (pathname === "/api/applications" && request.method === "GET") {
    const auth = await authenticate(request, env);
    if (!auth) return new Response("Unauthorized", { status: 401 });
    if (auth.role !== "admin") return new Response("Forbidden", { status: 403 });
    const applications = await getAccessRequests(env);
    return json({ applications });
  }

  if (pathname.startsWith("/api/applications/") && request.method === "POST") {
    const auth = await authenticate(request, env);
    if (!auth) return new Response("Unauthorized", { status: 401 });
    if (auth.role !== "admin") return new Response("Forbidden", { status: 403 });

    const id = pathname.slice("/api/applications/".length).split("/")[0];
    const apps = await getAccessRequests(env);
    const app = apps.find((a) => a.id === id);
    if (!app) return new Response("Request not found.", { status: 404 });

    let baseLabel = app.discord.toLowerCase().replace(/[^a-z0-9_-]/g, "").slice(0, 20) || "guest";
    if (baseLabel === "admin") baseLabel = "user";

    const keys = await getFriendKeys(env);
    let label = baseLabel;
    let suffix = 2;
    while (keys.some((k) => k.label === label)) {
      label = `${baseLabel.slice(0, 18)}${suffix++}`;
    }

    const numBytes = new Uint16Array(1);
    crypto.getRandomValues(numBytes);
    const rand4 = String(1000 + (numBytes[0] % 9000));
    const pass = `${label}-${rand4}`;

    const nextKeys = [...keys, { label, pass }];
    const nextApps = apps.filter((a) => a.id !== id);
    await Promise.all([saveFriendKeys(env, nextKeys), saveAccessRequests(env, nextApps)]);
    return json({ approved: true, key: { label, pass }, keys: nextKeys, applications: nextApps });
  }

  if (pathname.startsWith("/api/applications/") && request.method === "DELETE") {
    const auth = await authenticate(request, env);
    if (!auth) return new Response("Unauthorized", { status: 401 });
    if (auth.role !== "admin") return new Response("Forbidden", { status: 403 });

    const id = pathname.slice("/api/applications/".length).split("/")[0];
    const apps = await getAccessRequests(env);
    const nextApps = apps.filter((a) => a.id !== id);
    await saveAccessRequests(env, nextApps);
    return json({ deleted: true, applications: nextApps });
  }

  // 12b. Explicit view beacon when a user presses Play on a Feed/preview video
  if (pathname.startsWith("/api/view/") && request.method === "POST") {
    const auth = await authenticate(request, env);
    if (!auth) return new Response("Unauthorized", { status: 401 });
    const driveId = decodeURIComponent(pathname.slice("/api/view/".length)).trim();
    if (driveId) ctx.waitUntil(incrementView(env, driveId));
    return json({ ok: true });
  }

  // 12. Shared Highlights Feed (opt-in per clip)
  if (pathname === "/api/feed" && request.method === "GET") {
    const auth = await authenticate(request, env);
    if (!auth) return new Response("Unauthorized", { status: 401 });

    const items = await getFeedItems(env);
    const enriched = await Promise.all(
      items.map(async (item) => {
        const ext = extractExtension(item.name);
        const sharedBy = item.sharedBy === "admin" ? "revident" : item.sharedBy;
        const views = await getViews(env, item.driveId);
        return {
          ...item,
          sharedBy,
          views,
          url: `${url.origin}/f/${item.slug}${ext}`,
          rawUrl: `${url.origin}/raw/${item.slug}${ext}`,
          canRemove: auth.role === "admin" || sharedBy === auth.label,
        };
      })
    );
    return json({ items: enriched });
  }

  if (pathname === "/api/feed" && request.method === "POST") {
    const auth = await authenticate(request, env);
    if (!auth) return new Response("Unauthorized", { status: 401 });

    const body = (await request.json()) as { driveId?: string; title?: string };
    const driveId = (body.driveId || "").trim();
    if (!driveId) return new Response("Missing driveId", { status: 400 });

    const revRaw = await env.LINKS.get(`d:${driveId}`);
    let slug = driveId;
    let owner: string | undefined;
    let expiresAt: number | undefined;
    if (revRaw) {
      try {
        const parsed = JSON.parse(revRaw) as { slug?: string; uploadedBy?: string; expiresAt?: number };
        if (parsed.slug) slug = parsed.slug;
        owner = parsed.uploadedBy;
        expiresAt = parsed.expiresAt;
      } catch {}
    }

    if (auth.role !== "admin" && (!owner || owner !== auth.label)) {
      return new Response("You can only share your own uploads.", { status: 403 });
    }

    const meta = await getFileMetadata(env, driveId);
    if (!meta) return new Response("File not found.", { status: 404 });

    const feed = await getFeedItems(env);
    const entry: FeedItem = {
      driveId,
      slug,
      name: meta.name,
      title: (body.title || "").trim().slice(0, 80) || meta.name,
      mimeType: resolveMimeType(meta.name, meta.mimeType),
      size: meta.size,
      sharedBy: owner || auth.label,
      sharedAt: Date.now(),
      expiresAt,
    };
    const next = [entry, ...feed.filter((x) => x.driveId !== driveId)];
    await saveFeedItems(env, next);
    return json({ ok: true, item: entry });
  }

  if (pathname.startsWith("/api/feed/") && request.method === "DELETE") {
    const auth = await authenticate(request, env);
    if (!auth) return new Response("Unauthorized", { status: 401 });

    const driveId = decodeURIComponent(pathname.slice("/api/feed/".length)).trim();
    const feed = await getFeedItems(env);
    const target = feed.find((x) => x.driveId === driveId);
    if (!target) return new Response("Not found", { status: 404 });
    if (auth.role !== "admin" && target.sharedBy !== auth.label) {
      return new Response("Forbidden", { status: 403 });
    }

    const next = feed.filter((x) => x.driveId !== driveId);
    await saveFeedItems(env, next);
    return json({ removed: true, driveId });
  }

  return new Response("Not found", { status: 404 });
}
