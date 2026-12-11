export interface Env {
  GOOGLE_CLIENT_ID: string;
  GOOGLE_CLIENT_SECRET: string;
  GOOGLE_REFRESH_TOKEN: string;
  DRIVE_FOLDER_ID: string;
  UPLOAD_PASSPHRASE: string;
  FRIEND_PASSPHRASES?: string;
  SITE_NAME?: string;
  LINKS: KVNamespace;
}

export interface DriveFileMeta {
  id: string;
  name: string;
  mimeType: string;
  size?: string;
  createdTime?: string;
}

export interface StorageQuota {
  usage: number;
  limit: number;
}

let cachedToken: { token: string; expiresAt: number } | null = null;
const DRIVE_UPLOAD_ENDPOINT = "https://www.googleapis.com/upload/drive/v3/files";

function cleanSecret(val: string | undefined): string {
  return (val || "").trim().replace(/^["']|["']$/g, "");
}

export async function getAccessToken(env: Env): Promise<string> {
  const now = Date.now();
  if (cachedToken && cachedToken.expiresAt > now + 60_000) {
    return cachedToken.token;
  }

  const clientId = cleanSecret(env.GOOGLE_CLIENT_ID);
  const clientSecret = cleanSecret(env.GOOGLE_CLIENT_SECRET);
  const refreshToken = cleanSecret(env.GOOGLE_REFRESH_TOKEN);

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
      grant_type: "refresh_token",
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Google OAuth token refresh failed (${res.status}): ${errText}`);
  }

  const data = (await res.json()) as { access_token: string; expires_in: number };
  cachedToken = {
    token: data.access_token,
    expiresAt: now + data.expires_in * 1000,
  };
  return data.access_token;
}

export async function getStorageQuota(env: Env): Promise<StorageQuota | null> {
  try {
    const token = await getAccessToken(env);
    const res = await fetch(
      "https://www.googleapis.com/drive/v3/about?fields=storageQuota",
      { headers: { Authorization: `Bearer ${token}` } }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as {
      storageQuota?: { usage?: string; limit?: string };
    };
    const usage = Number(data.storageQuota?.usage || 0);
    const limit = Number(data.storageQuota?.limit || 0);
    return limit > 0 ? { usage, limit } : null;
  } catch {
    return null;
  }
}

export async function createResumableUploadSession(
  env: Env,
  opts: { name: string; mimeType: string; size?: number; origin?: string }
): Promise<string> {
  const token = await getAccessToken(env);
  const headers: Record<string, string> = {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json; charset=UTF-8",
    "X-Upload-Content-Type": opts.mimeType || "application/octet-stream",
  };
  if (opts.size && opts.size > 0) {
    headers["X-Upload-Content-Length"] = String(opts.size);
  }
  if (opts.origin) {
    headers["Origin"] = opts.origin;
  }

  const res = await fetch(
    `${DRIVE_UPLOAD_ENDPOINT}?uploadType=resumable&fields=id,name,mimeType,size`,
    {
      method: "POST",
      headers,
      body: JSON.stringify({
        name: opts.name,
        parents: [cleanSecret(env.DRIVE_FOLDER_ID)],
      }),
    }
  );

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Failed to initiate Drive upload (${res.status}): ${errText}`);
  }

  const uploadUrl = res.headers.get("Location");
  if (!uploadUrl) {
    throw new Error("Google Drive did not return a resumable upload Location header");
  }
  return uploadUrl;
}

export async function getResumableUploadStatus(uploadUrl: string, size: number) {
  const session = new URL(uploadUrl);
  const endpoint = new URL(DRIVE_UPLOAD_ENDPOINT);
  if (
    session.origin !== endpoint.origin || session.pathname !== endpoint.pathname ||
    session.username || session.password || !session.searchParams.get("upload_id")
  ) {
    return { error: "Invalid upload session", status: 400 } as const;
  }

  const res = await fetch(session, {
    method: "PUT",
    headers: { "Content-Range": `bytes */${size}` },
    body: new Uint8Array(0),
    redirect: "manual",
    signal: AbortSignal.timeout(15_000),
  });
  if (res.status === 308) {
    const range = res.headers.get("Range");
    const lastByte = range && /^bytes=0-(\d+)$/.exec(range)?.[1];
    const offset = range === null ? 0 : lastByte ? Number(lastByte) + 1 : NaN;
    if (Number.isSafeInteger(offset) && offset < size) return { offset };
    return { error: "Drive returned an invalid upload position", status: 502 } as const;
  }
  if (res.status === 200 || res.status === 201) {
    const file = await res.json() as DriveFileMeta;
    if (typeof file?.id === "string" && file.id) return { file };
    return { error: "Drive did not return the uploaded file", status: 502 } as const;
  }
  if (res.status === 404 || res.status === 410) {
    return { error: "The Drive upload session expired", status: 410 } as const;
  }
  return { error: `Could not check the Drive upload (${res.status})`, status: 502 } as const;
}

export async function uploadFileDirectly(
  env: Env,
  opts: { name: string; mimeType: string; body: ArrayBuffer | Uint8Array; size?: number }
): Promise<DriveFileMeta> {
  const uploadUrl = await createResumableUploadSession(env, {
    name: opts.name,
    mimeType: opts.mimeType,
    size: opts.size,
  });

  const headers: Record<string, string> = {
    "Content-Type": opts.mimeType || "application/octet-stream",
  };
  if (opts.size && opts.size > 0) {
    headers["Content-Length"] = String(opts.size);
  }

  const res = await fetch(uploadUrl, {
    method: "PUT",
    headers,
    body: opts.body,
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Drive upload failed (${res.status}): ${errText}`);
  }

  return (await res.json()) as DriveFileMeta;
}

export async function getFileMetadata(env: Env, fileId: string): Promise<DriveFileMeta | null> {
  const token = await getAccessToken(env);
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?fields=id,name,mimeType,size,parents,trashed`,
    { headers: { Authorization: `Bearer ${token}` } }
  );

  if (res.status === 404) return null;
  if (!res.ok) {
    throw new Error(`Drive metadata lookup failed (${res.status})`);
  }

  const meta = (await res.json()) as DriveFileMeta & { parents?: string[]; trashed?: boolean };
  if (meta.trashed) return null;
  const folderId = cleanSecret(env.DRIVE_FOLDER_ID);
  if (!meta.parents || !meta.parents.includes(folderId)) {
    return null;
  }
  return meta;
}

export async function fetchFileStream(
  env: Env,
  fileId: string,
  rangeHeader: string | null
): Promise<Response> {
  const token = await getAccessToken(env);
  const headers: Record<string, string> = {
    Authorization: `Bearer ${token}`,
  };
  if (rangeHeader) {
    headers["Range"] = rangeHeader;
  }

  return fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`,
    { headers }
  );
}

export async function listFolderFiles(env: Env, pageSize = 40): Promise<DriveFileMeta[]> {
  const token = await getAccessToken(env);
  const folderId = cleanSecret(env.DRIVE_FOLDER_ID);
  const q = `'${folderId}' in parents and trashed = false`;
  const url =
    `https://www.googleapis.com/drive/v3/files?` +
    new URLSearchParams({
      q,
      orderBy: "createdTime desc",
      pageSize: String(pageSize),
      fields: "files(id,name,mimeType,size,createdTime)",
    }).toString();

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!res.ok) {
    throw new Error(`Failed to list Drive files (${res.status})`);
  }

  const data = (await res.json()) as { files: DriveFileMeta[] };
  return data.files || [];
}

export async function deleteFile(env: Env, fileId: string): Promise<boolean> {
  const meta = await getFileMetadata(env, fileId);
  if (!meta) return false;

  const token = await getAccessToken(env);
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}`,
    {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    }
  );
  return res.ok || res.status === 204;
}
