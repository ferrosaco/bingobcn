import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

import { Pool } from "pg";

import { editionFor, isEventYear } from "@/data/event-years";
import { isLang, type Lang } from "@/i18n/translate";
import { scoreBoard } from "@/lib/score";

const scrypt = promisify(scryptCb);

export type PublicUser = {
  id: string;
  username: string;
  displayName: string;
};

export type CoverSource = "anilist" | "custom" | null;

export type PublishedBoard = {
  id: string;
  userId: string;
  username: string;
  displayName: string;
  year: number;
  titles: string[];
  editorials: string[];
  sources: CoverSource[];
  coverUrls: string[];
  anilistIds: (number | null)[];
  score: number;
  hits: string[];
  updatedAt: string;
  likeCount: number;
  liked: boolean;
};

export type WishlistPost = {
  id: string;
  userId: string;
  username: string;
  displayName: string;
  year: number;
  kind: "created" | "added";
  title: string;
  items: { title: string; editorial: string }[];
  updatedAt: string;
  likeCount: number;
  liked: boolean;
};

export type HitEvent = {
  id: string;
  userId: string;
  username: string;
  year: number;
  title: string;
  createdAt: string;
};

export type NotificationItem = {
  id: string;
  kind: "like" | "follow" | "announce" | "hit";
  username: string;
  text: string;
  createdAt: string;
  editorial?: string;
  logoUrl?: string | null;
  target?: "board" | "list";
  count?: number;
  followsBack?: boolean;
  title?: string;
};

type UserRecord = PublicUser & {
  passwordHash: string | null;
  googleId: string | null;
  blueskyDid: string | null;
  language: Lang;
};

function accountLang(value: string | null | undefined): Lang {
  return isLang(value) ? value : "es";
}

type StoreData = {
  users: UserRecord[];
  sessions: { token: string; userId: string; expiresAt: number }[];
  follows: { followerId: string; followeeId: string; createdAt?: string }[];
  boards: PublishedBoard[];
  posts: WishlistPost[];
  likes: { userId: string; targetType: "board" | "post"; targetId: string; createdAt?: string }[];
  hits: HitEvent[];
  wishlists: { userId: string; year: number; ids: string[]; updatedAt?: string }[];
  accountBoards: {
    userId: string;
    year: number;
    titles: string[];
    editorials: string[];
    sources: CoverSource[];
    coverUrls: string[];
    anilistIds: (number | null)[];
    score: string;
    updatedAt: string;
  }[];
  push: { userId: string; endpoint: string; keys: { p256dh: string; auth: string } }[];
  devices: { token: string; platform: "ios" | "android"; userId: string | null }[];
  kv: { key: string; value: unknown; expiresAt: number }[];
};

export type PushDevice = { token: string; platform: "ios" | "android"; userId: string | null };

const FILE = path.join(process.cwd(), "data", "runtime-store.json");

let pool: Pool | null = null;
let fileQueue: Promise<unknown> = Promise.resolve();
let schemaTask: Promise<void> | null = null;

function withFileStore<T>(work: () => Promise<T>): Promise<T> {
  const run = fileQueue.then(work, work);
  fileQueue = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

function database(): Pool | null {
  if (!process.env.DATABASE_URL) return null;
  if (!pool) pool = new Pool({ connectionString: process.env.DATABASE_URL });
  return pool;
}

export function accountsReady(): boolean {
  if (process.env.DATABASE_URL) return true;
  return process.env.NODE_ENV !== "production";
}

function emptyStore(): StoreData {
  return { users: [], sessions: [], follows: [], boards: [], posts: [], likes: [], hits: [], wishlists: [], accountBoards: [], push: [], devices: [], kv: [] };
}

async function readFileStore(): Promise<StoreData> {
  return withFileStore(readFileStoreUnlocked);
}

async function readFileStoreUnlocked(): Promise<StoreData> {
  try {
    const raw = await readFile(FILE, "utf8");
    const data = JSON.parse(raw) as StoreData;
    data.posts ??= [];
    data.likes ??= [];
    data.hits ??= [];
    data.wishlists ??= [];
    data.accountBoards ??= [];
    data.kv ??= [];
    data.devices ??= [];
    let dirty = false;
    for (const user of data.users) {
      if (user.blueskyDid && user.displayName !== user.username) {
        user.displayName = user.username;
        dirty = true;
      }
      if (!isLang(user.language)) {
        user.language = "es";
        dirty = true;
      }
    }
    const hitsBefore = data.hits.length;
    backfillFileHits(data);
    if (data.hits.length !== hitsBefore) dirty = true;
    data.boards = (data.boards ?? []).map((board) => ({
      ...board,
      sources: board.sources ?? [],
      coverUrls: board.coverUrls ?? [],
      anilistIds: board.anilistIds ?? [],
      likeCount: board.likeCount ?? 0,
      liked: false,
    }));
    data.posts = (data.posts ?? []).map((post) => ({
      ...post,
      items: post.items ?? [],
    }));
    if (dirty) await writeFileStoreUnlocked(data);
    return data;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return emptyStore();
    throw error;
  }
}

async function writeFileStore(data: StoreData): Promise<void> {
  return withFileStore(() => writeFileStoreUnlocked(data));
}

async function writeFileStoreUnlocked(data: StoreData): Promise<void> {
  await mkdir(path.dirname(FILE), { recursive: true });
  const temp = `${FILE}.${process.pid}.tmp`;
  await writeFile(temp, JSON.stringify(data));
  await rename(temp, FILE);
}

async function ensureSchema(db: Pool): Promise<void> {
  if (!schemaTask) {
    schemaTask = applySchema(db).catch((error) => {
      schemaTask = null;
      throw error;
    });
  }
  await schemaTask;
}

async function applySchema(db: Pool): Promise<void> {
  await db.query(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      display_name TEXT NOT NULL,
      password_hash TEXT,
      google_id TEXT UNIQUE,
      bluesky_did TEXT UNIQUE,
      language TEXT NOT NULL DEFAULT 'es'
    );
    ALTER TABLE users ADD COLUMN IF NOT EXISTS language TEXT NOT NULL DEFAULT 'es';
    UPDATE users SET language = 'es' WHERE language IS NULL OR btrim(language) = '';
    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      expires_at BIGINT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS follows (
      follower_id TEXT NOT NULL,
      followee_id TEXT NOT NULL,
      PRIMARY KEY (follower_id, followee_id)
    );
    CREATE TABLE IF NOT EXISTS boards (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      year INTEGER NOT NULL,
      titles JSONB NOT NULL,
      editorials JSONB NOT NULL,
      score INTEGER NOT NULL,
      hits JSONB NOT NULL,
      sources JSONB NOT NULL DEFAULT '[]',
      updated_at TIMESTAMPTZ NOT NULL,
      UNIQUE (user_id, year)
    );
    ALTER TABLE boards ADD COLUMN IF NOT EXISTS sources JSONB NOT NULL DEFAULT '[]';
    ALTER TABLE boards ADD COLUMN IF NOT EXISTS cover_urls JSONB NOT NULL DEFAULT '[]';
    ALTER TABLE boards ADD COLUMN IF NOT EXISTS anilist_ids JSONB NOT NULL DEFAULT '[]';
    ALTER TABLE wishlist_posts ADD COLUMN IF NOT EXISTS items JSONB NOT NULL DEFAULT '[]';
    CREATE TABLE IF NOT EXISTS wishlist_posts (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      year INTEGER NOT NULL,
      kind TEXT NOT NULL,
      title TEXT NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL
    );
    CREATE TABLE IF NOT EXISTS wishlists (
      user_id TEXT NOT NULL,
      year INTEGER NOT NULL,
      ids JSONB NOT NULL,
      PRIMARY KEY (user_id, year)
    );
    ALTER TABLE wishlists ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();
    CREATE TABLE IF NOT EXISTS account_boards (
      user_id TEXT NOT NULL,
      year INTEGER NOT NULL,
      titles JSONB NOT NULL,
      editorials JSONB NOT NULL,
      sources JSONB NOT NULL,
      cover_urls JSONB NOT NULL,
      anilist_ids JSONB NOT NULL,
      score TEXT NOT NULL DEFAULT '',
      updated_at TIMESTAMPTZ NOT NULL,
      PRIMARY KEY (user_id, year)
    );
    CREATE TABLE IF NOT EXISTS likes (
      user_id TEXT NOT NULL,
      target_type TEXT NOT NULL,
      target_id TEXT NOT NULL,
      PRIMARY KEY (user_id, target_type, target_id)
    );
    ALTER TABLE likes ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT NOW();
    ALTER TABLE follows ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT NOW();
    CREATE TABLE IF NOT EXISTS hit_events (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      year INTEGER NOT NULL,
      title TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL,
      UNIQUE (user_id, year, title)
    );
    CREATE TABLE IF NOT EXISTS push_subscriptions (
      endpoint TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      p256dh TEXT NOT NULL,
      auth TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS push_devices (
      token TEXT PRIMARY KEY,
      platform TEXT NOT NULL,
      user_id TEXT,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS kv (
      key TEXT PRIMARY KEY,
      value JSONB NOT NULL,
      expires_at BIGINT NOT NULL
    );
  `);
  await db.query("UPDATE users SET display_name = username WHERE bluesky_did IS NOT NULL AND display_name IS DISTINCT FROM username");
  await db.query(`
    INSERT INTO hit_events (id, user_id, year, title, created_at)
    SELECT md5(boards.id || ':' || hit.title), boards.user_id, boards.year, hit.title, boards.updated_at
    FROM boards
    CROSS JOIN LATERAL jsonb_array_elements_text(COALESCE(boards.hits, '[]'::jsonb)) AS hit(title)
    WHERE btrim(hit.title) <> ''
    ON CONFLICT (user_id, year, title) DO NOTHING
  `);
}

function backfillFileHits(data: StoreData): void {
  data.hits ??= [];
  const seen = new Set(data.hits.map((item) => `${item.userId}:${item.year}:${item.title}`));
  for (const board of data.boards) {
    for (const title of board.hits ?? []) {
      const clean = title.trim();
      if (!clean) continue;
      const key = `${board.userId}:${board.year}:${clean}`;
      if (seen.has(key)) continue;
      seen.add(key);
      data.hits.push({
        id: `${board.id}:${clean}`,
        userId: board.userId,
        username: board.username,
        year: board.year,
        title: clean,
        createdAt: board.updatedAt,
      });
    }
  }
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const hash = (await scrypt(password, salt, 32)) as Buffer;
  return `${salt}:${hash.toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const next = (await scrypt(password, salt, 32)) as Buffer;
  const prev = Buffer.from(hash, "hex");
  return prev.length === next.length && timingSafeEqual(prev, next);
}

function publicUser(user: UserRecord): PublicUser {
  return { id: user.id, username: user.username, displayName: user.displayName };
}

function foldUsername(username: string): string {
  return username
    .trim()
    .toLocaleLowerCase("es")
    .normalize("NFD")
    .replace(/\p{M}+/gu, "")
    .replace(/[^a-z0-9.]/g, "")
    .replace(/\.{2,}/g, ".")
    .replace(/^\.+|\.+$/g, "");
}

function socialUsername(username: string): string {
  const clean = username
    .trim()
    .toLocaleLowerCase("es")
    .normalize("NFD")
    .replace(/\p{M}+/gu, "")
    .replace(/[^a-z0-9.-]/g, "")
    .replace(/\.{2,}/g, ".")
    .replace(/^\.+|\.+$/g, "")
    .slice(0, 64);
  return clean || "jugador";
}

export async function createPasswordUser(username: string, password: string, language: string = "es"): Promise<PublicUser> {
  const clean = foldUsername(username);
  if (!/^[a-z0-9]+(?:\.[a-z0-9]+)*$/.test(clean) || clean.length < 3 || clean.length > 24) {
    throw new Error("El usuario solo puede tener minúsculas sin tilde, números y puntos, entre 3 y 24 caracteres.");
  }
  if (clean.endsWith(".social")) {
    throw new Error("Los usuarios acabados en .social solo se pueden crear con Bluesky.");
  }
  if (password.length < 8) throw new Error("La contraseña tiene que tener al menos 8 caracteres.");
  const user: UserRecord = {
    id: randomBytes(12).toString("hex"),
    username: clean,
    displayName: clean,
    passwordHash: await hashPassword(password),
    googleId: null,
    blueskyDid: null,
    language: accountLang(language),
  };
  const db = database();
  if (db) {
    await ensureSchema(db);
    try {
      await db.query(
        "INSERT INTO users (id, username, display_name, password_hash, language) VALUES ($1, $2, $3, $4, $5)",
        [user.id, user.username, user.displayName, user.passwordHash, user.language],
      );
    } catch {
      throw new Error("Ese usuario ya existe.");
    }
    return publicUser(user);
  }
  const data = await readFileStore();
  if (data.users.some((item) => item.username === clean)) throw new Error("Ese usuario ya existe.");
  data.users.push(user);
  await writeFileStore(data);
  return publicUser(user);
}

export async function findPasswordUser(username: string, password: string): Promise<PublicUser | null> {
  const clean = username.trim().toLocaleLowerCase("es");
  const db = database();
  if (db) {
    await ensureSchema(db);
    const result = await db.query("SELECT * FROM users WHERE username = $1", [clean]);
    const row = result.rows[0];
    if (!row?.password_hash) return null;
    if (!(await verifyPassword(password, row.password_hash))) return null;
    return { id: row.id, username: row.username, displayName: row.display_name };
  }
  const data = await readFileStore();
  const user = data.users.find((item) => item.username === clean);
  if (!user?.passwordHash) return null;
  if (!(await verifyPassword(password, user.passwordHash))) return null;
  return publicUser(user);
}

export async function upsertSocialUser(input: {
  username: string;
  displayName: string;
  googleId?: string;
  blueskyDid?: string;
  language?: string;
}): Promise<PublicUser & { created: boolean }> {
  const db = database();
  const username = socialUsername(input.username);
  if (db) {
    await ensureSchema(db);
    const existing = input.googleId
      ? await db.query("SELECT * FROM users WHERE google_id = $1", [input.googleId])
      : await db.query("SELECT * FROM users WHERE bluesky_did = $1", [input.blueskyDid]);
    if (existing.rows[0]) {
      const row = existing.rows[0];
      if (input.blueskyDid && username !== "jugador" && row.username !== username) {
        const taken = await db.query("SELECT 1 FROM users WHERE username = $1 AND id <> $2", [username, row.id]);
        if (taken.rowCount === 0) {
          await db.query("UPDATE users SET username = $1, display_name = $1 WHERE id = $2", [username, row.id]);
          return { id: row.id, username, displayName: username, created: false };
        }
      }
      if (input.blueskyDid && row.display_name !== row.username) {
        await db.query("UPDATE users SET display_name = username WHERE id = $1", [row.id]);
        return { id: row.id, username: row.username, displayName: row.username, created: false };
      }
      return {
        id: row.id,
        username: row.username,
        displayName: input.blueskyDid ? row.username : row.display_name,
        created: false,
      };
    }
    let candidate = username;
    for (let i = 0; i < 20; i += 1) {
      const taken = await db.query("SELECT 1 FROM users WHERE username = $1", [candidate]);
      if (taken.rowCount === 0) break;
      candidate = `${username.slice(0, 60)}${i + 1}`;
    }
    const id = randomBytes(12).toString("hex");
    const displayName = input.blueskyDid ? candidate : input.displayName;
    await db.query(
      "INSERT INTO users (id, username, display_name, google_id, bluesky_did, language) VALUES ($1, $2, $3, $4, $5, $6)",
      [id, candidate, displayName, input.googleId ?? null, input.blueskyDid ?? null, accountLang(input.language)],
    );
    return { id, username: candidate, displayName, created: true };
  }
  const data = await readFileStore();
  const found = data.users.find((user) =>
    input.googleId ? user.googleId === input.googleId : user.blueskyDid === input.blueskyDid,
  );
  if (found) {
    if (input.blueskyDid && username !== "jugador" && found.username !== username) {
      const taken = data.users.some((user) => user.username === username && user.id !== found.id);
      if (!taken) {
        found.username = username;
      }
    }
    if (input.blueskyDid) found.displayName = found.username;
    await writeFileStore(data);
    return { ...publicUser(found), created: false };
  }
  let candidate = username;
  let n = 1;
  while (data.users.some((user) => user.username === candidate)) {
    candidate = `${username.slice(0, 60)}${n}`;
    n += 1;
  }
  const user: UserRecord = {
    id: randomBytes(12).toString("hex"),
    username: candidate,
    displayName: input.blueskyDid ? candidate : input.displayName,
    passwordHash: null,
    googleId: input.googleId ?? null,
    blueskyDid: input.blueskyDid ?? null,
    language: accountLang(input.language),
  };
  data.users.push(user);
  await writeFileStore(data);
  return { ...publicUser(user), created: true };
}

export async function setUserLanguage(userId: string, language: string): Promise<Lang> {
  const lang = accountLang(language);
  const db = database();
  if (db) {
    await ensureSchema(db);
    await db.query("UPDATE users SET language = $1 WHERE id = $2", [lang, userId]);
    return lang;
  }
  const data = await readFileStore();
  const user = data.users.find((item) => item.id === userId);
  if (user) {
    user.language = lang;
    await writeFileStore(data);
  }
  return lang;
}

export async function languagesForUsers(userIds: string[]): Promise<Map<string, Lang>> {
  const langs = new Map<string, Lang>();
  if (userIds.length === 0) return langs;
  const db = database();
  if (db) {
    await ensureSchema(db);
    const result = await db.query("SELECT id, language FROM users WHERE id = ANY($1)", [userIds]);
    for (const row of result.rows) langs.set(row.id as string, accountLang(row.language as string));
    return langs;
  }
  const data = await readFileStore();
  for (const user of data.users) {
    if (userIds.includes(user.id)) langs.set(user.id, accountLang(user.language));
  }
  return langs;
}

export async function listRegisteredAccounts(): Promise<{ username: string; language: Lang; via: string }[]> {
  const db = database();
  if (db) {
    await ensureSchema(db);
    const result = await db.query(
      "SELECT username, language, google_id, bluesky_did, password_hash FROM users ORDER BY username",
    );
    return result.rows.map((row) => ({
      username: row.username as string,
      language: accountLang(row.language as string),
      via: row.bluesky_did ? "Bluesky" : row.google_id ? "Google" : row.password_hash ? "usuario" : "cuenta",
    }));
  }
  const data = await readFileStore();
  return [...data.users]
    .sort((a, b) => a.username.localeCompare(b.username, "es"))
    .map((user) => ({
      username: user.username,
      language: accountLang(user.language),
      via: user.blueskyDid ? "Bluesky" : user.googleId ? "Google" : user.passwordHash ? "usuario" : "cuenta",
    }));
}

export async function createSession(userId: string): Promise<string> {
  const token = randomBytes(24).toString("hex");
  const expiresAt = Date.now() + 1000 * 60 * 60 * 24 * 400;
  const db = database();
  if (db) {
    await ensureSchema(db);
    await db.query("INSERT INTO sessions (token, user_id, expires_at) VALUES ($1, $2, $3)", [
      token,
      userId,
      expiresAt,
    ]);
    return token;
  }
  const data = await readFileStore();
  data.sessions.push({ token, userId, expiresAt });
  await writeFileStore(data);
  return token;
}

export async function userFromSession(token: string | undefined): Promise<PublicUser | null> {
  if (!token) return null;
  const db = database();
  if (db) {
    await ensureSchema(db);
    const result = await db.query(
      `SELECT users.* FROM sessions JOIN users ON users.id = sessions.user_id
       WHERE sessions.token = $1 AND sessions.expires_at > $2`,
      [token, Date.now()],
    );
    const row = result.rows[0];
    return row ? { id: row.id, username: row.username, displayName: row.display_name } : null;
  }
  const data = await readFileStore();
  const session = data.sessions.find((item) => item.token === token && item.expiresAt > Date.now());
  const user = session ? data.users.find((item) => item.id === session.userId) : null;
  return user ? publicUser(user) : null;
}

export async function touchSession(token: string | undefined): Promise<boolean> {
  if (!token) return false;
  const now = Date.now();
  const expiresAt = now + 1000 * 60 * 60 * 24 * 400;
  const db = database();
  if (db) {
    await ensureSchema(db);
    const result = await db.query(
      "UPDATE sessions SET expires_at = $1 WHERE token = $2 AND expires_at > $3",
      [expiresAt, token, now],
    );
    return (result.rowCount ?? 0) > 0;
  }
  const data = await readFileStore();
  const session = data.sessions.find((item) => item.token === token && item.expiresAt > now);
  if (!session) return false;
  session.expiresAt = expiresAt;
  await writeFileStore(data);
  return true;
}

export async function deleteSession(token: string | undefined): Promise<void> {
  if (!token) return;
  const db = database();
  if (db) {
    await ensureSchema(db);
    await db.query("DELETE FROM sessions WHERE token = $1", [token]);
    return;
  }
  const data = await readFileStore();
  data.sessions = data.sessions.filter((item) => item.token !== token);
  await writeFileStore(data);
}

export async function publishBoard(input: {
  user: PublicUser;
  year: number;
  titles: string[];
  editorials: string[];
  sources: CoverSource[];
  coverUrls: string[];
  anilistIds: (number | null)[];
  score: number;
  hits: string[];
}): Promise<{ board: PublishedBoard; newHits: string[] }> {
  const now = new Date().toISOString();
  const db = database();
  let previousHits: string[] = [];
  if (db) {
    await ensureSchema(db);
    const existing = await db.query("SELECT hits FROM boards WHERE user_id = $1 AND year = $2", [
      input.user.id,
      input.year,
    ]);
    previousHits = existing.rows[0]?.hits ?? [];
    const id = existing.rows[0] ? undefined : randomBytes(12).toString("hex");
    await db.query(
      `INSERT INTO boards (id, user_id, year, titles, editorials, sources, cover_urls, anilist_ids, score, hits, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       ON CONFLICT (user_id, year) DO UPDATE SET
         titles = EXCLUDED.titles,
         editorials = EXCLUDED.editorials,
         sources = EXCLUDED.sources,
         cover_urls = EXCLUDED.cover_urls,
         anilist_ids = EXCLUDED.anilist_ids,
         score = EXCLUDED.score,
         hits = EXCLUDED.hits,
         updated_at = EXCLUDED.updated_at`,
      [
        id ?? randomBytes(12).toString("hex"),
        input.user.id,
        input.year,
        JSON.stringify(input.titles),
        JSON.stringify(input.editorials),
        JSON.stringify(input.sources),
        JSON.stringify(input.coverUrls),
        JSON.stringify(input.anilistIds),
        input.score,
        JSON.stringify(input.hits),
        now,
      ],
    );
  } else {
    const data = await readFileStore();
    const existing = data.boards.find((board) => board.userId === input.user.id && board.year === input.year);
    previousHits = existing?.hits ?? [];
    const board: PublishedBoard = {
      id: existing?.id ?? randomBytes(12).toString("hex"),
      userId: input.user.id,
      username: input.user.username,
      displayName: input.user.displayName,
      year: input.year,
      titles: input.titles,
      editorials: input.editorials,
      sources: input.sources,
      coverUrls: input.coverUrls,
      anilistIds: input.anilistIds,
      score: input.score,
      hits: input.hits,
      updatedAt: now,
      likeCount: existing?.likeCount ?? 0,
      liked: false,
    };
    data.boards = data.boards.filter((item) => item.id !== board.id);
    data.boards.unshift(board);
    await writeFileStore(data);
  }
  const board = (await listBoards({ year: input.year })).find((item) => item.userId === input.user.id);
  if (!board) throw new Error("No se ha podido publicar el cartón.");
  const newHits = input.hits.filter((hit) => !previousHits.includes(hit));
  await recordHitEvents(board, newHits, now);
  return { board, newHits };
}

async function saveBoardHits(boardId: string, hits: string[], score: number): Promise<void> {
  const db = database();
  if (db) {
    await ensureSchema(db);
    await db.query("UPDATE boards SET hits = $1, score = $2 WHERE id = $3", [JSON.stringify(hits), score, boardId]);
    return;
  }
  const data = await readFileStore();
  const board = data.boards.find((item) => item.id === boardId);
  if (!board) return;
  board.hits = hits;
  board.score = score;
  await writeFileStore(data);
}

function sameTitle(left: string, right: string) {
  return left.trim().toLocaleLowerCase("es") === right.trim().toLocaleLowerCase("es");
}

/** Recalcula los bingos publicados cuando ya hay licencias nuevas. No mueve la fecha del post.
 * Si se indica una editorial, el aviso solo cuenta los aciertos de esas licencias. */
export async function refreshPublishedHits(
  year: number,
  editorial?: string,
): Promise<{ userId: string; username: string; newHits: string[] }[]> {
  if (!isEventYear(year)) return [];
  const edition = editionFor(year);
  const announced = editorial?.trim()
    ? edition.licenses.filter((license) => sameTitle(license.editorial ?? "", editorial))
    : null;
  const boards = await listBoards({ year });
  const found: { userId: string; username: string; newHits: string[] }[] = [];
  const now = new Date().toISOString();
  for (const board of boards) {
    const verdict = scoreBoard(board.titles, board.editorials, edition.licenses, edition.rules);
    const hits = board.titles.filter((title, index) => verdict.cells[index]?.hit && title.trim());
    const previous = board.hits ?? [];
    const newHits = hits.filter((hit) => !previous.some((item) => sameTitle(item, hit)));
    const announceHits = announced
      ? newHits.filter((hit) => announced.some((license) => sameTitle(license.title, hit)))
      : newHits;
    const sameHits = hits.length === previous.length && hits.every((hit) => previous.some((item) => sameTitle(item, hit)));
    if (sameHits && board.score === verdict.total && announceHits.length === 0) continue;
    if (!sameHits || board.score !== verdict.total) await saveBoardHits(board.id, hits, verdict.total);
    if (announceHits.length === 0) continue;
    await recordHitEvents({ ...board, hits }, announceHits, now);
    found.push({ userId: board.userId, username: board.username, newHits: announceHits });
  }
  return found;
}

async function recordHitEvents(board: PublishedBoard, titles: string[], createdAt: string): Promise<void> {
  const clean = titles.map((title) => title.trim()).filter(Boolean);
  if (clean.length === 0) return;
  const db = database();
  if (db) {
    await ensureSchema(db);
    for (const title of clean) {
      await db.query(
        `INSERT INTO hit_events (id, user_id, year, title, created_at)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (user_id, year, title) DO NOTHING`,
        [randomBytes(12).toString("hex"), board.userId, board.year, title, createdAt],
      );
    }
    return;
  }
  const data = await readFileStore();
  const seen = new Set(data.hits.map((item) => `${item.userId}:${item.year}:${item.title}`));
  for (const title of clean) {
    const key = `${board.userId}:${board.year}:${title}`;
    if (seen.has(key)) continue;
    seen.add(key);
    data.hits.push({
      id: randomBytes(12).toString("hex"),
      userId: board.userId,
      username: board.username,
      year: board.year,
      title,
      createdAt,
    });
  }
  await writeFileStore(data);
}

export async function listHitEvents(options: { followerId?: string } = {}): Promise<HitEvent[]> {
  const db = database();
  if (db) {
    await ensureSchema(db);
    const result = options.followerId
      ? await db.query(
          `SELECT hit_events.*, users.username
           FROM hit_events JOIN users ON users.id = hit_events.user_id
           WHERE hit_events.user_id = $1
              OR hit_events.user_id IN (SELECT followee_id FROM follows WHERE follower_id = $1)
           ORDER BY hit_events.created_at DESC`,
          [options.followerId],
        )
      : await db.query(
          `SELECT hit_events.*, users.username
           FROM hit_events JOIN users ON users.id = hit_events.user_id
           ORDER BY hit_events.created_at DESC`,
        );
    return result.rows.map((row) => ({
      id: row.id,
      userId: row.user_id,
      username: row.username,
      year: row.year,
      title: row.title,
      createdAt: new Date(row.created_at).toISOString(),
    }));
  }
  const data = await readFileStore();
  const allowed = options.followerId
    ? new Set([
        options.followerId,
        ...data.follows.filter((item) => item.followerId === options.followerId).map((item) => item.followeeId),
      ])
    : null;
  return data.hits
    .filter((item) => !allowed || allowed.has(item.userId))
    .map((item) => ({
      ...item,
      username: data.users.find((user) => user.id === item.userId)?.username ?? item.username,
    }))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function listBoards(options: { year?: number; followerId?: string }): Promise<PublishedBoard[]> {
  const db = database();
  if (db) {
    await ensureSchema(db);
    const result = options.followerId
      ? options.year
        ? await db.query(
            `SELECT boards.*, users.username, users.display_name
             FROM boards JOIN users ON users.id = boards.user_id
             WHERE boards.year = $1
               AND (boards.user_id = $2 OR boards.user_id IN (SELECT followee_id FROM follows WHERE follower_id = $2))
             ORDER BY boards.updated_at DESC`,
            [options.year, options.followerId],
          )
        : await db.query(
            `SELECT boards.*, users.username, users.display_name
             FROM boards JOIN users ON users.id = boards.user_id
             WHERE boards.user_id = $1
                OR boards.user_id IN (SELECT followee_id FROM follows WHERE follower_id = $1)
             ORDER BY boards.updated_at DESC`,
            [options.followerId],
          )
      : options.year
        ? await db.query(
            `SELECT boards.*, users.username, users.display_name
             FROM boards JOIN users ON users.id = boards.user_id
             WHERE boards.year = $1
             ORDER BY boards.updated_at DESC`,
            [options.year],
          )
        : await db.query(
            `SELECT boards.*, users.username, users.display_name
             FROM boards JOIN users ON users.id = boards.user_id
             ORDER BY boards.updated_at DESC`,
          );
    return result.rows.map((row) => ({
      id: row.id,
      userId: row.user_id,
      username: row.username,
      displayName: row.display_name,
      year: row.year,
      titles: row.titles,
      editorials: row.editorials,
      sources: row.sources ?? [],
      coverUrls: Array.isArray(row.cover_urls) ? row.cover_urls : [],
      anilistIds: Array.isArray(row.anilist_ids) ? row.anilist_ids : [],
      score: row.score,
      hits: row.hits,
      updatedAt: new Date(row.updated_at).toISOString(),
      likeCount: 0,
      liked: false,
    }));
  }
  const data = await readFileStore();
  const allowed = options.followerId
    ? new Set([
        options.followerId,
        ...data.follows.filter((item) => item.followerId === options.followerId).map((item) => item.followeeId),
      ])
    : null;
  return data.boards
    .filter((board) => (options.year == null || board.year === options.year) && (!allowed || allowed.has(board.userId)))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function setFollow(
  followerId: string,
  username: string,
  follow: boolean,
): Promise<{ followeeId: string; created: boolean }> {
  const clean = username.trim().toLocaleLowerCase("es");
  const db = database();
  if (db) {
    await ensureSchema(db);
    const target = await db.query("SELECT id FROM users WHERE username = $1", [clean]);
    const followeeId = target.rows[0]?.id as string | undefined;
    if (!followeeId) throw new Error("No hay nadie con ese usuario.");
    if (followeeId === followerId) throw new Error("No puedes seguirte a ti.");
    if (follow) {
      const inserted = await db.query(
        "INSERT INTO follows (follower_id, followee_id, created_at) VALUES ($1, $2, NOW()) ON CONFLICT DO NOTHING",
        [followerId, followeeId],
      );
      return { followeeId, created: (inserted.rowCount ?? 0) > 0 };
    }
    await db.query("DELETE FROM follows WHERE follower_id = $1 AND followee_id = $2", [followerId, followeeId]);
    return { followeeId, created: false };
  }
  const data = await readFileStore();
  const target = data.users.find((user) => user.username === clean);
  if (!target) throw new Error("No hay nadie con ese usuario.");
  if (target.id === followerId) throw new Error("No puedes seguirte a ti.");
  const already = data.follows.some((item) => item.followerId === followerId && item.followeeId === target.id);
  data.follows = data.follows.filter(
    (item) => !(item.followerId === followerId && item.followeeId === target.id),
  );
  if (follow) data.follows.push({ followerId, followeeId: target.id, createdAt: new Date().toISOString() });
  await writeFileStore(data);
  return { followeeId: target.id, created: follow && !already };
}

export async function listFollowing(userId: string): Promise<PublicUser[]> {
  const db = database();
  if (db) {
    await ensureSchema(db);
    const result = await db.query(
      `SELECT users.id, users.username, users.display_name
       FROM follows JOIN users ON users.id = follows.followee_id
       WHERE follows.follower_id = $1
       ORDER BY users.username`,
      [userId],
    );
    return result.rows.map((row) => ({
      id: row.id,
      username: row.username,
      displayName: row.display_name,
    }));
  }
  const data = await readFileStore();
  const ids = new Set(data.follows.filter((item) => item.followerId === userId).map((item) => item.followeeId));
  return data.users.filter((user) => ids.has(user.id)).map(publicUser);
}

export async function listFollowers(userId: string): Promise<PublicUser[]> {
  const db = database();
  if (db) {
    await ensureSchema(db);
    const result = await db.query(
      `SELECT users.id, users.username, users.display_name
       FROM follows JOIN users ON users.id = follows.follower_id
       WHERE follows.followee_id = $1
       ORDER BY users.username`,
      [userId],
    );
    return result.rows.map((row) => ({
      id: row.id,
      username: row.username,
      displayName: row.display_name,
    }));
  }
  const data = await readFileStore();
  const ids = new Set(data.follows.filter((item) => item.followeeId === userId).map((item) => item.followerId));
  return data.users.filter((user) => ids.has(user.id)).map(publicUser);
}

export async function followerIds(userId: string): Promise<string[]> {
  const db = database();
  if (db) {
    await ensureSchema(db);
    const result = await db.query("SELECT follower_id FROM follows WHERE followee_id = $1", [userId]);
    return result.rows.map((row) => row.follower_id as string);
  }
  const data = await readFileStore();
  return data.follows.filter((item) => item.followeeId === userId).map((item) => item.followerId);
}

export async function savePushDevice(token: string, platform: "ios" | "android", userId: string | null) {
  const db = database();
  if (db) {
    await ensureSchema(db);
    await db.query(
      `INSERT INTO push_devices (token, platform, user_id, updated_at)
       VALUES ($1, $2, $3, NOW())
       ON CONFLICT (token) DO UPDATE SET platform = EXCLUDED.platform, user_id = EXCLUDED.user_id, updated_at = NOW()`,
      [token, platform, userId],
    );
    return;
  }
  const data = await readFileStore();
  data.devices = (data.devices ?? []).filter((item) => item.token !== token);
  data.devices.push({ token, platform, userId });
  await writeFileStore(data);
}

export async function deletePushDevice(token: string) {
  const db = database();
  if (db) {
    await ensureSchema(db);
    await db.query("DELETE FROM push_devices WHERE token = $1", [token]);
    return;
  }
  const data = await readFileStore();
  data.devices = (data.devices ?? []).filter((item) => item.token !== token);
  await writeFileStore(data);
}

export async function pushDevices(userIds: string[] | "all"): Promise<PushDevice[]> {
  const db = database();
  if (db) {
    await ensureSchema(db);
    const result =
      userIds === "all"
        ? await db.query("SELECT token, platform, user_id FROM push_devices")
        : userIds.length === 0
          ? { rows: [] }
          : await db.query("SELECT token, platform, user_id FROM push_devices WHERE user_id = ANY($1)", [userIds]);
    return result.rows.map((row) => ({
      token: row.token as string,
      platform: row.platform === "android" ? "android" : "ios",
      userId: (row.user_id as string | null) ?? null,
    }));
  }
  const data = await readFileStore();
  const devices = data.devices ?? [];
  return userIds === "all" ? devices : devices.filter((item) => item.userId && userIds.includes(item.userId));
}

export async function savePush(userId: string, endpoint: string, keys: { p256dh: string; auth: string }) {
  const db = database();
  if (db) {
    await ensureSchema(db);
    await db.query(
      `INSERT INTO push_subscriptions (endpoint, user_id, p256dh, auth)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (endpoint) DO UPDATE SET user_id = EXCLUDED.user_id, p256dh = EXCLUDED.p256dh, auth = EXCLUDED.auth`,
      [endpoint, userId, keys.p256dh, keys.auth],
    );
    return;
  }
  const data = await readFileStore();
  data.push = data.push.filter((item) => item.endpoint !== endpoint);
  data.push.push({ userId, endpoint, keys });
  await writeFileStore(data);
}

export async function kvSet(key: string, value: unknown, expiresAt: number): Promise<void> {
  const db = database();
  if (db) {
    await ensureSchema(db);
    await db.query(
      `INSERT INTO kv (key, value, expires_at) VALUES ($1, $2, $3)
       ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, expires_at = EXCLUDED.expires_at`,
      [key, JSON.stringify(value), expiresAt],
    );
    return;
  }
  const data = await readFileStore();
  data.kv = (data.kv ?? []).filter((item) => item.key !== key);
  data.kv.push({ key, value, expiresAt });
  await writeFileStore(data);
}

export async function kvGet<T>(key: string): Promise<T | null> {
  const found = await kvGetMany<T>([key]);
  return found.get(key) ?? null;
}

export async function kvGetStale<T>(key: string): Promise<T | null> {
  const db = database();
  if (db) {
    await ensureSchema(db);
    const result = await db.query("SELECT value FROM kv WHERE key = $1", [key]);
    return (result.rows[0]?.value as T | undefined) ?? null;
  }
  const data = await readFileStore();
  return ((data.kv ?? []).find((entry) => entry.key === key)?.value as T | undefined) ?? null;
}

export async function kvGetMany<T>(keys: string[]): Promise<Map<string, T>> {
  const found = new Map<string, T>();
  const unique = [...new Set(keys.filter(Boolean))];
  if (unique.length === 0) return found;
  const db = database();
  if (db) {
    await ensureSchema(db);
    const result = await db.query("SELECT key, value, expires_at FROM kv WHERE key = ANY($1)", [unique]);
    const now = Date.now();
    for (const row of result.rows) {
      if (Number(row.expires_at) < now) continue;
      found.set(row.key as string, row.value as T);
    }
    return found;
  }
  const data = await readFileStore();
  const now = Date.now();
  for (const key of unique) {
    const item = (data.kv ?? []).find((entry) => entry.key === key && entry.expiresAt > now);
    if (item) found.set(key, item.value as T);
  }
  return found;
}

export async function kvDel(key: string): Promise<void> {
  const db = database();
  if (db) {
    await ensureSchema(db);
    await db.query("DELETE FROM kv WHERE key = $1", [key]);
    return;
  }
  const data = await readFileStore();
  data.kv = (data.kv ?? []).filter((item) => item.key !== key);
  await writeFileStore(data);
}

export async function pushForUsers(userIds: string[] | "all") {
  const db = database();
  if (db) {
    await ensureSchema(db);
    const result =
      userIds === "all"
        ? await db.query("SELECT * FROM push_subscriptions")
        : await db.query("SELECT * FROM push_subscriptions WHERE user_id = ANY($1)", [userIds]);
    return result.rows.map((row) => ({
      userId: row.user_id as string,
      endpoint: row.endpoint as string,
      keys: { p256dh: row.p256dh as string, auth: row.auth as string },
    }));
  }
  const data = await readFileStore();
  return userIds === "all" ? data.push : data.push.filter((item) => userIds.includes(item.userId));
}

export async function searchUsers(query: string, exceptId?: string): Promise<PublicUser[]> {
  const clean = query.trim().toLocaleLowerCase("es");
  if (clean.length < 2) return [];
  const db = database();
  if (db) {
    await ensureSchema(db);
    const result = await db.query(
      `SELECT id, username, display_name FROM users
       WHERE username LIKE $1 AND ($2::text IS NULL OR id <> $2)
       ORDER BY username LIMIT 12`,
      [`%${clean}%`, exceptId ?? null],
    );
    return result.rows.map((row) => ({ id: row.id, username: row.username, displayName: row.display_name }));
  }
  const data = await readFileStore();
  return data.users
    .filter((user) => user.id !== exceptId && user.username.includes(clean))
    .slice(0, 12)
    .map(publicUser);
}

export async function setLike(
  userId: string,
  targetType: "board" | "post",
  targetId: string,
  like: boolean,
): Promise<{ ownerId: string; created: boolean }> {
  const db = database();
  let ownerId = "";
  if (db) {
    await ensureSchema(db);
    const owner =
      targetType === "board"
        ? await db.query("SELECT user_id FROM boards WHERE id = $1", [targetId])
        : await db.query("SELECT user_id FROM wishlist_posts WHERE id = $1", [targetId]);
    ownerId = owner.rows[0]?.user_id ?? "";
  } else {
    const data = await readFileStore();
    ownerId =
      targetType === "board"
        ? (data.boards.find((board) => board.id === targetId)?.userId ?? "")
        : (data.posts.find((post) => post.id === targetId)?.userId ?? "");
  }
  if (!ownerId) throw new Error("Esa publicación ya no está.");
  if (ownerId === userId) throw new Error("No puedes dar like a lo tuyo.");
  if (db) {
    if (like) {
      const inserted = await db.query(
        "INSERT INTO likes (user_id, target_type, target_id, created_at) VALUES ($1, $2, $3, NOW()) ON CONFLICT DO NOTHING",
        [userId, targetType, targetId],
      );
      return { ownerId, created: (inserted.rowCount ?? 0) > 0 };
    }
    await db.query("DELETE FROM likes WHERE user_id = $1 AND target_type = $2 AND target_id = $3", [
      userId,
      targetType,
      targetId,
    ]);
    return { ownerId, created: false };
  }
  const data = await readFileStore();
  const already = data.likes.some(
    (item) => item.userId === userId && item.targetType === targetType && item.targetId === targetId,
  );
  data.likes = data.likes.filter(
    (item) => !(item.userId === userId && item.targetType === targetType && item.targetId === targetId),
  );
  if (like) data.likes.push({ userId, targetType, targetId, createdAt: new Date().toISOString() });
  await writeFileStore(data);
  return { ownerId, created: like && !already };
}

const WISH_MERGE_MS = 5 * 60 * 1000;

function cleanWishItems(items: { title: string; editorial: string }[] | undefined): { title: string; editorial: string }[] {
  return (items ?? [])
    .map((item) => ({ title: item.title.trim(), editorial: item.editorial.trim() }))
    .filter((item) => item.title)
    .slice(0, 400);
}

function wishItemsOf(post: { title: string; items?: { title: string; editorial: string }[] }): {
  title: string;
  editorial: string;
}[] {
  const items = cleanWishItems(post.items);
  if (items.length > 0) return items;
  return post.title.trim() ? [{ title: post.title.trim(), editorial: "" }] : [];
}

function mergeWishItems(
  current: { title: string; editorial: string }[],
  added: { title: string; editorial: string }[],
): { title: string; editorial: string }[] {
  const seen = new Set<string>();
  const merged: { title: string; editorial: string }[] = [];
  for (const item of [...current, ...added]) {
    const key = `${item.editorial}\u0000${item.title}`;
    if (seen.has(key)) continue;
    seen.add(key);
    merged.push(item);
  }
  return merged.slice(0, 400);
}

export async function publishWishlistPost(input: {
  user: PublicUser;
  year: number;
  kind: "created" | "added";
  title: string;
  items?: { title: string; editorial: string }[];
}): Promise<WishlistPost> {
  const items = cleanWishItems(input.items);
  const post: WishlistPost = {
    id: randomBytes(12).toString("hex"),
    userId: input.user.id,
    username: input.user.username,
    displayName: input.user.displayName,
    year: input.year,
    kind: input.kind,
    title: input.title || items[0]?.title || "",
    items,
    updatedAt: new Date().toISOString(),
    likeCount: 0,
    liked: false,
  };
  const db = database();
  if (db) {
    await ensureSchema(db);
    const previous = await db.query("SELECT id FROM wishlist_posts WHERE user_id = $1 AND year = $2", [
      input.user.id,
      input.year,
    ]);
    const previousIds = previous.rows.map((row) => row.id as string);
    if (previousIds.length > 0) {
      await db.query("DELETE FROM likes WHERE target_type = 'post' AND target_id = ANY($1::text[])", [previousIds]);
      await db.query("DELETE FROM wishlist_posts WHERE id = ANY($1::text[])", [previousIds]);
    }
    await db.query(
      "INSERT INTO wishlist_posts (id, user_id, year, kind, title, items, updated_at) VALUES ($1, $2, $3, $4, $5, $6, $7)",
      [post.id, post.userId, post.year, post.kind, post.title, JSON.stringify(post.items), post.updatedAt],
    );
    return post;
  }
  const data = await readFileStore();
  const previousIds = new Set(
    data.posts.filter((item) => item.userId === input.user.id && item.year === input.year).map((item) => item.id),
  );
  data.posts = data.posts.filter((item) => !previousIds.has(item.id));
  data.likes = data.likes.filter((like) => !(like.targetType === "post" && previousIds.has(like.targetId)));
  data.posts.unshift(post);
  await writeFileStore(data);
  return post;
}

async function coalesceWishlistPosts(): Promise<void> {
  const db = database();
  if (db) {
    await ensureSchema(db);
    const result = await db.query(
      `SELECT id, user_id, year, kind, title, items, updated_at
       FROM wishlist_posts
       ORDER BY user_id, year, updated_at ASC`,
    );
    const posts = result.rows.map((row) => ({
      id: row.id as string,
      userId: row.user_id as string,
      year: row.year as number,
      kind: row.kind as "created" | "added",
      title: row.title as string,
      items: Array.isArray(row.items) ? row.items : [],
      updatedAt: new Date(row.updated_at).toISOString(),
    }));
    const clusters = clusterWishlistPosts(posts);
    for (const cluster of clusters) {
      if (cluster.length < 2) continue;
      const survivor = cluster[0];
      const merged = cluster.reduce(
        (items, post) => mergeWishItems(items, wishItemsOf(post)),
        [] as { title: string; editorial: string }[],
      );
      const kind = cluster.some((post) => post.kind === "created") ? "created" : "added";
      const updatedAt = cluster[cluster.length - 1].updatedAt;
      const extras = cluster.slice(1).map((post) => post.id);
      await db.query("UPDATE wishlist_posts SET kind = $1, title = $2, items = $3, updated_at = $4 WHERE id = $5", [
        kind,
        merged[0]?.title || survivor.title,
        JSON.stringify(merged),
        updatedAt,
        survivor.id,
      ]);
      await db.query(
        `DELETE FROM likes
         WHERE target_type = 'post' AND target_id = ANY($2::text[])
           AND user_id IN (SELECT user_id FROM likes WHERE target_type = 'post' AND target_id = $1)`,
        [survivor.id, extras],
      );
      await db.query("UPDATE likes SET target_id = $1 WHERE target_type = 'post' AND target_id = ANY($2::text[])", [
        survivor.id,
        extras,
      ]);
      await db.query("DELETE FROM wishlist_posts WHERE id = ANY($1::text[])", [extras]);
    }
    return;
  }
  const data = await readFileStore();
  const clusters = clusterWishlistPosts(
    [...data.posts].sort((a, b) => a.updatedAt.localeCompare(b.updatedAt) || a.id.localeCompare(b.id)),
  );
  let changed = false;
  for (const cluster of clusters) {
    if (cluster.length < 2) continue;
    changed = true;
    const survivor = data.posts.find((post) => post.id === cluster[0].id);
    if (!survivor) continue;
    survivor.items = cluster.reduce(
      (items, post) => mergeWishItems(items, wishItemsOf(post)),
      [] as { title: string; editorial: string }[],
    );
    survivor.title = survivor.items[0]?.title || survivor.title;
    survivor.kind = cluster.some((post) => post.kind === "created") ? "created" : "added";
    survivor.updatedAt = cluster[cluster.length - 1].updatedAt;
    const drop = new Set(cluster.slice(1).map((post) => post.id));
    const remapped = data.likes.map((like) =>
      like.targetType === "post" && drop.has(like.targetId) ? { ...like, targetId: survivor.id } : like,
    );
    const seen = new Set<string>();
    data.likes = remapped.filter((like) => {
      const key = `${like.userId}:${like.targetType}:${like.targetId}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    data.posts = data.posts.filter((post) => !drop.has(post.id));
  }
  if (changed) await writeFileStore(data);
}

function clusterWishlistPosts<T extends { userId: string; year: number; updatedAt: string }>(posts: T[]): T[][] {
  const groups = new Map<string, T[]>();
  for (const post of posts) {
    const key = `${post.userId}:${post.year}`;
    const list = groups.get(key) ?? [];
    list.push(post);
    groups.set(key, list);
  }
  const clusters: T[][] = [];
  for (const list of groups.values()) {
    list.sort((a, b) => a.updatedAt.localeCompare(b.updatedAt));
    let current: T[] = [];
    for (const post of list) {
      const previous = current[current.length - 1];
      if (previous && Date.parse(post.updatedAt) - Date.parse(previous.updatedAt) >= WISH_MERGE_MS) {
        clusters.push(current);
        current = [];
      }
      current.push(post);
    }
    if (current.length > 0) clusters.push(current);
  }
  return clusters;
}

async function coalesceWishlistPostsIfNeeded(): Promise<void> {
  const db = database();
  if (db) {
    await ensureSchema(db);
    const duplicate = await db.query(
      `SELECT 1 FROM wishlist_posts GROUP BY user_id, year HAVING COUNT(*) > 1 LIMIT 1`,
    );
    if (!duplicate.rows[0]) return;
  } else {
    const data = await readFileStore();
    const seen = new Set<string>();
    const duplicate = data.posts.some((post) => {
      const key = `${post.userId}:${post.year}`;
      if (seen.has(key)) return true;
      seen.add(key);
      return false;
    });
    if (!duplicate) return;
  }
  await coalesceWishlistPosts();
}

async function likeCounts(): Promise<Map<string, number>> {
  const counts = new Map<string, number>();
  const db = database();
  if (db) {
    await ensureSchema(db);
    const rows = await db.query(
      `SELECT target_type, target_id, COUNT(*)::int AS n
       FROM likes
       GROUP BY target_type, target_id`,
    );
    for (const row of rows.rows) {
      counts.set(`${row.target_type}:${row.target_id}`, Number(row.n) || 0);
    }
    return counts;
  }
  const data = await readFileStore();
  for (const like of data.likes) {
    const key = `${like.targetType}:${like.targetId}`;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return counts;
}

export async function listViewerLikes(userId: string): Promise<{ targetType: "board" | "post"; targetId: string }[]> {
  const db = database();
  if (db) {
    await ensureSchema(db);
    const rows = await db.query("SELECT target_type, target_id FROM likes WHERE user_id = $1", [userId]);
    return rows.rows.map((row) => ({
      targetType: row.target_type === "board" ? "board" : "post",
      targetId: row.target_id as string,
    }));
  }
  const data = await readFileStore();
  return data.likes
    .filter((like) => like.userId === userId)
    .map((like) => ({ targetType: like.targetType, targetId: like.targetId }));
}

export async function listFeed(options: { followerId?: string }) {
  await coalesceWishlistPostsIfNeeded();
  const boards = await listBoards({ followerId: options.followerId });
  const db = database();
  let posts: WishlistPost[] = [];
  if (db) {
    await ensureSchema(db);
    const postRows = options.followerId
      ? await db.query(
          `SELECT wishlist_posts.*, users.username, users.display_name
           FROM wishlist_posts JOIN users ON users.id = wishlist_posts.user_id
           WHERE wishlist_posts.user_id = $1
              OR wishlist_posts.user_id IN (SELECT followee_id FROM follows WHERE follower_id = $1)
           ORDER BY wishlist_posts.updated_at DESC`,
          [options.followerId],
        )
      : await db.query(
          `SELECT wishlist_posts.*, users.username, users.display_name
           FROM wishlist_posts JOIN users ON users.id = wishlist_posts.user_id
           ORDER BY wishlist_posts.updated_at DESC`,
        );
    posts = postRows.rows.map((row) => ({
      id: row.id,
      userId: row.user_id,
      username: row.username,
      displayName: row.display_name,
      year: row.year,
      kind: row.kind,
      title: row.title,
      items: Array.isArray(row.items) ? row.items : [],
      updatedAt: new Date(row.updated_at).toISOString(),
      likeCount: 0,
      liked: false,
    }));
  } else {
    const data = await readFileStore();
    const allowed = options.followerId
      ? new Set([
          options.followerId,
          ...data.follows.filter((item) => item.followerId === options.followerId).map((item) => item.followeeId),
        ])
      : null;
    posts = data.posts.filter((post) => !allowed || allowed.has(post.userId));
  }
  const counts = await likeCounts();
  const decorate = <T extends { id: string; likeCount: number; liked: boolean }>(
    item: T,
    targetType: "board" | "post",
  ): T => ({
    ...item,
    likeCount: counts.get(`${targetType}:${item.id}`) ?? 0,
    liked: false,
  });
  const items = [
    ...boards.map((board) => ({ ...decorate(board, "board"), feedKind: "board" as const })),
    ...posts.map((post) => ({ ...decorate(post, "post"), feedKind: "wishlist" as const })),
  ].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return items;
}

export async function titleBoardCounts(year: number): Promise<Map<string, number>> {
  const counts = new Map<string, number>();
  const add = (title: string) => {
    const key = title.trim().toLocaleLowerCase("es");
    if (!key) return;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  };
  const db = database();
  if (db) {
    await ensureSchema(db);
    const result = await db.query("SELECT titles FROM boards WHERE year = $1", [year]);
    for (const row of result.rows) {
      const seen = new Set<string>();
      for (const title of Array.isArray(row.titles) ? row.titles : []) {
        if (typeof title !== "string") continue;
        const key = title.trim().toLocaleLowerCase("es");
        if (!key || seen.has(key)) continue;
        seen.add(key);
        add(title);
      }
    }
    return counts;
  }
  const data = await readFileStore();
  for (const board of data.boards.filter((item) => item.year === year)) {
    const seen = new Set<string>();
    for (const title of board.titles) {
      const key = title.trim().toLocaleLowerCase("es");
      if (!key || seen.has(key)) continue;
      seen.add(key);
      add(title);
    }
  }
  return counts;
}

export async function listNotifications(userId: string): Promise<NotificationItem[]> {
  const db = database();
  const items: NotificationItem[] = [];
  if (db) {
    await ensureSchema(db);
    const likes = await db.query(
      `SELECT likes.user_id, likes.target_type, likes.target_id, likes.created_at, users.username,
              COALESCE(boards.id, wishlist_posts.id) AS target
       FROM likes
       JOIN users ON users.id = likes.user_id
       LEFT JOIN boards ON likes.target_type = 'board' AND boards.id = likes.target_id
       LEFT JOIN wishlist_posts ON likes.target_type = 'post' AND wishlist_posts.id = likes.target_id
       WHERE (likes.target_type = 'board' AND boards.user_id = $1)
          OR (likes.target_type = 'post' AND wishlist_posts.user_id = $1)
       ORDER BY likes.created_at DESC`,
      [userId],
    );
    for (const row of likes.rows) {
      items.push({
        id: `like:${row.user_id}:${row.target_type}:${row.target_id}`,
        kind: "like",
        username: row.username,
        target: row.target_type === "board" ? "board" : "list",
        text:
          row.target_type === "board"
            ? `¡A @${row.username} le gusta tu bingo!`
            : `¡A @${row.username} le gusta tu lista!`,
        createdAt: new Date(row.created_at).toISOString(),
      });
    }
    const follows = await db.query(
      `SELECT follows.follower_id, follows.created_at, users.username
       FROM follows JOIN users ON users.id = follows.follower_id
       WHERE follows.followee_id = $1
       ORDER BY follows.created_at DESC`,
      [userId],
    );
    for (const row of follows.rows) {
      items.push({
        id: `follow:${row.follower_id}`,
        kind: "follow",
        username: row.username,
        text: `@${row.username} te sigue.`,
        createdAt: new Date(row.created_at).toISOString(),
      });
    }
  } else {
    const data = await readFileStore();
    const boardIds = new Set(data.boards.filter((board) => board.userId === userId).map((board) => board.id));
    const postIds = new Set(data.posts.filter((post) => post.userId === userId).map((post) => post.id));
    for (const like of data.likes) {
      const mine =
        (like.targetType === "board" && boardIds.has(like.targetId)) ||
        (like.targetType === "post" && postIds.has(like.targetId));
      if (!mine) continue;
      const actor = data.users.find((user) => user.id === like.userId);
      if (!actor) continue;
      items.push({
        id: `like:${like.userId}:${like.targetType}:${like.targetId}`,
        kind: "like",
        username: actor.username,
        target: like.targetType === "board" ? "board" : "list",
        text:
          like.targetType === "board"
            ? `¡A @${actor.username} le gusta tu bingo!`
            : `¡A @${actor.username} le gusta tu lista!`,
        createdAt: like.createdAt ?? new Date(0).toISOString(),
      });
    }
    for (const follow of data.follows.filter((item) => item.followeeId === userId)) {
      const actor = data.users.find((user) => user.id === follow.followerId);
      if (!actor) continue;
      items.push({
        id: `follow:${follow.followerId}`,
        kind: "follow",
        username: actor.username,
        text: `@${actor.username} te sigue.`,
        createdAt: follow.createdAt ?? new Date(0).toISOString(),
      });
    }
  }
  const following = new Set((await listFollowing(userId)).map((item) => item.username));
  for (const item of items) {
    if (item.kind === "follow") item.followsBack = following.has(item.username);
  }
  const { LATEST_EVENT_YEAR, announcedAtFor, editionFor } = await import("@/data/event-years");
  const { licensesByPublisher } = await import("@/data/answers");
  const { publisherLogo } = await import("@/data/publishers");
  const ownHits = await listHitEvents({ followerId: userId });
  for (const hit of ownHits) {
    if (hit.userId !== userId || hit.year !== LATEST_EVENT_YEAR) continue;
    items.push({
      id: `hit:${hit.id}`,
      kind: "hit",
      username: hit.username,
      title: hit.title,
      text: `Has acertado ${hit.title}.`,
      createdAt: hit.createdAt,
    });
  }
  const edition = editionFor(LATEST_EVENT_YEAR);
  for (const group of licensesByPublisher(edition.licenses, [])) {
    if (group.items.length === 0) continue;
    const count = group.items.length;
    items.push({
      id: `announce:${LATEST_EVENT_YEAR}:${group.editorial}`,
      kind: "announce",
      username: group.editorial,
      editorial: group.editorial,
      logoUrl: publisherLogo(group.editorial),
      count,
      text: `¡${group.editorial} ha anunciado ${count} ${count === 1 ? "licencia" : "licencias"}!`,
      createdAt: announcedAtFor(LATEST_EVENT_YEAR, group.editorial),
    });
  }
  return items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

function rankCounts(counts: Map<string, number>) {
  return [...counts.entries()]
    .filter(([title, count]) => title && count > 0)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "es"))
    .map(([title, count]) => ({ title, count }));
}

function currentBoardHits(year: number, titles: unknown): string[] {
  if (!isEventYear(year) || !Array.isArray(titles)) return [];
  const licenses = editionFor(year).licenses;
  const hits: string[] = [];
  for (const title of titles) {
    if (typeof title !== "string") continue;
    const clean = title.trim();
    if (!clean) continue;
    const key = clean.toLocaleLowerCase("es");
    if (licenses.some((license) => license.title.trim().toLocaleLowerCase("es") === key)) hits.push(clean);
  }
  return hits;
}

function wishTitlesOf(items: unknown, fallback: string): string[] {
  const titles: string[] = [];
  const seen = new Set<string>();
  const add = (title: string) => {
    const clean = title.trim();
    const key = clean.toLocaleLowerCase("es");
    if (!clean || seen.has(key)) return;
    seen.add(key);
    titles.push(clean);
  };
  if (Array.isArray(items)) {
    for (const item of items) {
      if (item && typeof item === "object" && "title" in item && typeof item.title === "string") add(item.title);
    }
  }
  if (titles.length === 0 && fallback.trim()) add(fallback);
  return titles;
}

export async function licenseTops(year: number): Promise<{
  requested: { title: string; count: number }[];
  hits: { title: string; count: number }[];
  lists: { title: string; count: number }[];
}> {
  const requested = new Map<string, number>();
  const hits = new Map<string, number>();
  const lists = new Map<string, number>();
  const db = database();
  if (db) {
    await ensureSchema(db);
    const boards = await db.query("SELECT titles FROM boards WHERE year = $1", [year]);
    for (const row of boards.rows) {
      const titles = Array.isArray(row.titles) ? row.titles : [];
      const seen = new Set<string>();
      for (const title of titles) {
        if (typeof title !== "string" || !title.trim() || seen.has(title.trim())) continue;
        seen.add(title.trim());
        requested.set(title.trim(), (requested.get(title.trim()) ?? 0) + 1);
      }
      for (const title of currentBoardHits(year, titles)) {
        hits.set(title, (hits.get(title) ?? 0) + 1);
      }
    }
    const wishes = await db.query("SELECT items, title FROM wishlist_posts WHERE year = $1", [year]);
    for (const row of wishes.rows) {
      for (const title of wishTitlesOf(row.items, typeof row.title === "string" ? row.title : "")) {
        lists.set(title, (lists.get(title) ?? 0) + 1);
      }
    }
  } else {
    const data = await readFileStore();
    for (const board of data.boards.filter((item) => item.year === year)) {
      const seen = new Set<string>();
      for (const title of board.titles) {
        const clean = title.trim();
        if (!clean || seen.has(clean)) continue;
        seen.add(clean);
        requested.set(clean, (requested.get(clean) ?? 0) + 1);
      }
    }
    for (const board of data.boards.filter((item) => item.year === year)) {
      for (const title of currentBoardHits(year, board.titles)) {
        hits.set(title, (hits.get(title) ?? 0) + 1);
      }
    }
    for (const post of data.posts.filter((item) => item.year === year)) {
      for (const title of wishTitlesOf(post.items, post.title)) {
        lists.set(title, (lists.get(title) ?? 0) + 1);
      }
    }
  }
  return { requested: rankCounts(requested), hits: rankCounts(hits), lists: rankCounts(lists) };
}

export async function deleteFeedItem(
  userId: string,
  feedKind: "board" | "wishlist",
  targetId: string,
): Promise<void> {
  const db = database();
  if (db) {
    await ensureSchema(db);
    if (feedKind === "board") {
      const board = await db.query("SELECT id, year FROM boards WHERE id = $1 AND user_id = $2", [targetId, userId]);
      if (!board.rows[0]) throw new Error("Esa publicación ya no está.");
      await db.query("DELETE FROM likes WHERE target_type = 'board' AND target_id = $1", [targetId]);
      await db.query("DELETE FROM hit_events WHERE user_id = $1 AND year = $2", [userId, board.rows[0].year]);
      await db.query("DELETE FROM boards WHERE id = $1 AND user_id = $2", [targetId, userId]);
      return;
    }
    const post = await db.query("SELECT id FROM wishlist_posts WHERE id = $1 AND user_id = $2", [targetId, userId]);
    if (!post.rows[0]) throw new Error("Esa publicación ya no está.");
    await db.query("DELETE FROM likes WHERE target_type = 'post' AND target_id = $1", [targetId]);
    await db.query("DELETE FROM wishlist_posts WHERE id = $1 AND user_id = $2", [targetId, userId]);
    return;
  }
  const data = await readFileStore();
  if (feedKind === "board") {
    const board = data.boards.find((item) => item.id === targetId && item.userId === userId);
    if (!board) throw new Error("Esa publicación ya no está.");
    data.boards = data.boards.filter((item) => item.id !== targetId);
    data.hits = data.hits.filter((item) => !(item.userId === userId && item.year === board.year));
    data.likes = data.likes.filter((like) => !(like.targetType === "board" && like.targetId === targetId));
    await writeFileStore(data);
    return;
  }
  const post = data.posts.find((item) => item.id === targetId && item.userId === userId);
  if (!post) throw new Error("Esa publicación ya no está.");
  data.posts = data.posts.filter((item) => item.id !== targetId);
  data.likes = data.likes.filter((like) => !(like.targetType === "post" && like.targetId === targetId));
  await writeFileStore(data);
}

export async function publicWishlistPublishers(year: number): Promise<{ editorial: string; count: number }[]> {
  const counts = new Map<string, number>();
  const add = (editorial: string) => {
    const clean = editorial.trim();
    if (!clean) return;
    counts.set(clean, (counts.get(clean) ?? 0) + 1);
  };
  const db = database();
  if (db) {
    await ensureSchema(db);
    const result = await db.query("SELECT items, title FROM wishlist_posts WHERE year = $1", [year]);
    for (const row of result.rows) {
      const items = Array.isArray(row.items) ? row.items : [];
      if (items.length === 0 && typeof row.title === "string") {
        continue;
      }
      for (const item of items) {
        if (item && typeof item.editorial === "string") add(item.editorial);
      }
    }
  } else {
    const data = await readFileStore();
    for (const post of data.posts.filter((item) => item.year === year)) {
      for (const item of post.items ?? []) add(item.editorial);
    }
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "es"))
    .map(([editorial, count]) => ({ editorial, count }));
}

export async function deletePublishedWishlists(userId: string): Promise<void> {
  const db = database();
  if (db) {
    await ensureSchema(db);
    await db.query(
      "DELETE FROM likes WHERE target_type = 'post' AND target_id IN (SELECT id FROM wishlist_posts WHERE user_id = $1)",
      [userId],
    );
    await db.query("DELETE FROM wishlist_posts WHERE user_id = $1", [userId]);
    return;
  }
  const data = await readFileStore();
  const ids = new Set(data.posts.filter((post) => post.userId === userId).map((post) => post.id));
  data.posts = data.posts.filter((post) => post.userId !== userId);
  data.likes = data.likes.filter((like) => !(like.targetType === "post" && ids.has(like.targetId)));
  await writeFileStore(data);
}

export async function deletePublishedBoards(userId: string): Promise<void> {
  const db = database();
  if (db) {
    await ensureSchema(db);
    await db.query("DELETE FROM likes WHERE target_type = 'board' AND target_id IN (SELECT id FROM boards WHERE user_id = $1)", [
      userId,
    ]);
    await db.query("DELETE FROM hit_events WHERE user_id = $1", [userId]);
    await db.query("DELETE FROM boards WHERE user_id = $1", [userId]);
    return;
  }
  const data = await readFileStore();
  const ids = new Set(data.boards.filter((board) => board.userId === userId).map((board) => board.id));
  data.boards = data.boards.filter((board) => board.userId !== userId);
  data.hits = data.hits.filter((item) => item.userId !== userId);
  data.likes = data.likes.filter((like) => !(like.targetType === "board" && ids.has(like.targetId)));
  await writeFileStore(data);
}

export async function deleteAccount(userId: string): Promise<void> {
  const db = database();
  if (db) {
    await ensureSchema(db);
    await db.query("DELETE FROM likes WHERE user_id = $1 OR (target_type = 'board' AND target_id IN (SELECT id FROM boards WHERE user_id = $2)) OR (target_type = 'post' AND target_id IN (SELECT id FROM wishlist_posts WHERE user_id = $2))", [userId, userId]);
    await db.query("DELETE FROM hit_events WHERE user_id = $1", [userId]);
    await db.query("DELETE FROM boards WHERE user_id = $1", [userId]);
    await db.query("DELETE FROM wishlist_posts WHERE user_id = $1", [userId]);
    await db.query("DELETE FROM wishlists WHERE user_id = $1", [userId]);
    await db.query("DELETE FROM account_boards WHERE user_id = $1", [userId]);
    await db.query("DELETE FROM follows WHERE follower_id = $1 OR followee_id = $1", [userId]);
    await db.query("DELETE FROM push_subscriptions WHERE user_id = $1", [userId]);
    await db.query("DELETE FROM push_devices WHERE user_id = $1", [userId]);
    await db.query("DELETE FROM sessions WHERE user_id = $1", [userId]);
    await db.query("DELETE FROM users WHERE id = $1", [userId]);
    return;
  }
  const data = await readFileStore();
  const boardIds = new Set(data.boards.filter((board) => board.userId === userId).map((board) => board.id));
  const postIds = new Set(data.posts.filter((post) => post.userId === userId).map((post) => post.id));
  data.users = data.users.filter((user) => user.id !== userId);
  data.sessions = data.sessions.filter((session) => session.userId !== userId);
  data.follows = data.follows.filter((item) => item.followerId !== userId && item.followeeId !== userId);
  data.boards = data.boards.filter((board) => board.userId !== userId);
  data.hits = data.hits.filter((item) => item.userId !== userId);
  data.posts = data.posts.filter((post) => post.userId !== userId);
  data.wishlists = data.wishlists.filter((item) => item.userId !== userId);
  data.accountBoards = data.accountBoards.filter((item) => item.userId !== userId);
  data.push = data.push.filter((item) => item.userId !== userId);
  data.devices = (data.devices ?? []).filter((item) => item.userId !== userId);
  data.likes = data.likes.filter(
    (like) =>
      like.userId !== userId &&
      !(like.targetType === "board" && boardIds.has(like.targetId)) &&
      !(like.targetType === "post" && postIds.has(like.targetId)),
  );
  await writeFileStore(data);
}

const WISH_DB_SEP = "\u001f";

function encodeWishIds(ids: string[]): string[] {
  return ids.map((id) => id.replaceAll("\u0000", WISH_DB_SEP));
}

function decodeWishIds(ids: unknown): string[] {
  if (!Array.isArray(ids)) return [];
  return ids
    .filter((item): item is string => typeof item === "string")
    .map((id) => id.replaceAll(WISH_DB_SEP, "\u0000"));
}

export async function readAccountWishlist(
  userId: string,
  year: number,
): Promise<{ ids: string[]; updatedAt: string } | null> {
  const db = database();
  if (db) {
    await ensureSchema(db);
    const result = await db.query("SELECT ids, updated_at FROM wishlists WHERE user_id = $1 AND year = $2", [userId, year]);
    if (!result.rows[0]) return null;
    return {
      ids: decodeWishIds(result.rows[0].ids),
      updatedAt: result.rows[0].updated_at ? new Date(result.rows[0].updated_at).toISOString() : "",
    };
  }
  const data = await readFileStore();
  const found = data.wishlists.find((item) => item.userId === userId && item.year === year);
  return found ? { ids: found.ids, updatedAt: found.updatedAt ?? "" } : null;
}

export async function saveAccountWishlist(userId: string, year: number, ids: string[], updatedAt = new Date().toISOString()): Promise<void> {
  const clean = ids.filter((item) => typeof item === "string").slice(0, 400);
  const db = database();
  if (db) {
    await ensureSchema(db);
    await db.query(
      `INSERT INTO wishlists (user_id, year, ids, updated_at) VALUES ($1, $2, $3, $4)
       ON CONFLICT (user_id, year) DO UPDATE SET ids = EXCLUDED.ids, updated_at = EXCLUDED.updated_at`,
      [userId, year, JSON.stringify(encodeWishIds(clean)), updatedAt],
    );
    return;
  }
  const data = await readFileStore();
  data.wishlists = data.wishlists.filter((item) => !(item.userId === userId && item.year === year));
  data.wishlists.push({ userId, year, ids: clean, updatedAt });
  await writeFileStore(data);
}

export type AccountBoard = {
  titles: string[];
  editorials: string[];
  sources: CoverSource[];
  coverUrls: string[];
  anilistIds: (number | null)[];
  score: string;
  updatedAt: string;
};

export async function readAccountBoard(userId: string, year: number): Promise<AccountBoard | null> {
  const db = database();
  if (db) {
    await ensureSchema(db);
    const result = await db.query(
      "SELECT titles, editorials, sources, cover_urls, anilist_ids, score, updated_at FROM account_boards WHERE user_id = $1 AND year = $2",
      [userId, year],
    );
    const row = result.rows[0];
    if (!row) return null;
    return {
      titles: Array.isArray(row.titles) ? row.titles : [],
      editorials: Array.isArray(row.editorials) ? row.editorials : [],
      sources: Array.isArray(row.sources) ? row.sources : [],
      coverUrls: Array.isArray(row.cover_urls) ? row.cover_urls : [],
      anilistIds: Array.isArray(row.anilist_ids) ? row.anilist_ids : [],
      score: typeof row.score === "string" ? row.score : "",
      updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : "",
    };
  }
  const data = await readFileStore();
  const found = data.accountBoards.find((item) => item.userId === userId && item.year === year);
  if (!found) return null;
  return {
    titles: found.titles,
    editorials: found.editorials,
    sources: found.sources,
    coverUrls: found.coverUrls,
    anilistIds: found.anilistIds,
    score: found.score,
    updatedAt: found.updatedAt,
  };
}

export async function saveAccountBoard(userId: string, year: number, board: AccountBoard): Promise<void> {
  const db = database();
  if (db) {
    await ensureSchema(db);
    await db.query(
      `INSERT INTO account_boards (user_id, year, titles, editorials, sources, cover_urls, anilist_ids, score, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       ON CONFLICT (user_id, year) DO UPDATE SET
         titles = EXCLUDED.titles,
         editorials = EXCLUDED.editorials,
         sources = EXCLUDED.sources,
         cover_urls = EXCLUDED.cover_urls,
         anilist_ids = EXCLUDED.anilist_ids,
         score = EXCLUDED.score,
         updated_at = EXCLUDED.updated_at`,
      [
        userId,
        year,
        JSON.stringify(board.titles),
        JSON.stringify(board.editorials),
        JSON.stringify(board.sources),
        JSON.stringify(board.coverUrls),
        JSON.stringify(board.anilistIds),
        board.score,
        board.updatedAt,
      ],
    );
    return;
  }
  const data = await readFileStore();
  data.accountBoards = data.accountBoards.filter((item) => !(item.userId === userId && item.year === year));
  data.accountBoards.push({ userId, year, ...board });
  await writeFileStore(data);
}
