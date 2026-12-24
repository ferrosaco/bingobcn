import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

import { Pool } from "pg";

const scrypt = promisify(scryptCb);

export type PublicUser = {
  id: string;
  username: string;
  displayName: string;
};

export type PublishedBoard = {
  id: string;
  userId: string;
  username: string;
  displayName: string;
  year: number;
  titles: string[];
  editorials: string[];
  score: number;
  hits: string[];
  updatedAt: string;
};

type UserRecord = PublicUser & {
  passwordHash: string | null;
  googleId: string | null;
  blueskyDid: string | null;
};

type StoreData = {
  users: UserRecord[];
  sessions: { token: string; userId: string; expiresAt: number }[];
  follows: { followerId: string; followeeId: string }[];
  boards: PublishedBoard[];
  push: { userId: string; endpoint: string; keys: { p256dh: string; auth: string } }[];
  kv: { key: string; value: unknown; expiresAt: number }[];
};

const FILE = path.join(process.cwd(), "data", "runtime-store.json");

let pool: Pool | null = null;

function database(): Pool | null {
  if (!process.env.DATABASE_URL) return null;
  if (!pool) pool = new Pool({ connectionString: process.env.DATABASE_URL });
  return pool;
}

export function accountsReady(): boolean {
  if (process.env.DATABASE_URL) return true;
  return process.env.NODE_ENV !== "production";
}

async function readFileStore(): Promise<StoreData> {
  try {
    const raw = await readFile(FILE, "utf8");
    return JSON.parse(raw) as StoreData;
  } catch {
    return { users: [], sessions: [], follows: [], boards: [], push: [], kv: [] };
  }
}

async function writeFileStore(data: StoreData): Promise<void> {
  await mkdir(path.dirname(FILE), { recursive: true });
  await writeFile(FILE, JSON.stringify(data));
}

async function ensureSchema(db: Pool): Promise<void> {
  await db.query(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      display_name TEXT NOT NULL,
      password_hash TEXT,
      google_id TEXT UNIQUE,
      bluesky_did TEXT UNIQUE
    );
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
      updated_at TIMESTAMPTZ NOT NULL,
      UNIQUE (user_id, year)
    );
    CREATE TABLE IF NOT EXISTS push_subscriptions (
      endpoint TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      p256dh TEXT NOT NULL,
      auth TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS kv (
      key TEXT PRIMARY KEY,
      value JSONB NOT NULL,
      expires_at BIGINT NOT NULL
    );
  `);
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

export async function createPasswordUser(username: string, password: string): Promise<PublicUser> {
  const clean = username.trim().toLocaleLowerCase("es");
  if (!/^[a-z0-9_]{3,24}$/.test(clean)) {
    throw new Error("El usuario tiene que tener entre 3 y 24 letras, números o _.");
  }
  if (password.length < 8) throw new Error("La contraseña tiene que tener al menos 8 caracteres.");
  const user: UserRecord = {
    id: randomBytes(12).toString("hex"),
    username: clean,
    displayName: clean,
    passwordHash: await hashPassword(password),
    googleId: null,
    blueskyDid: null,
  };
  const db = database();
  if (db) {
    await ensureSchema(db);
    try {
      await db.query(
        "INSERT INTO users (id, username, display_name, password_hash) VALUES ($1, $2, $3, $4)",
        [user.id, user.username, user.displayName, user.passwordHash],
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
}): Promise<PublicUser> {
  const db = database();
  const username = input.username.trim().toLocaleLowerCase("es").replace(/[^a-z0-9_]/g, "").slice(0, 24) || "jugador";
  if (db) {
    await ensureSchema(db);
    const existing = input.googleId
      ? await db.query("SELECT * FROM users WHERE google_id = $1", [input.googleId])
      : await db.query("SELECT * FROM users WHERE bluesky_did = $1", [input.blueskyDid]);
    if (existing.rows[0]) {
      const row = existing.rows[0];
      return { id: row.id, username: row.username, displayName: row.display_name };
    }
    let candidate = username;
    for (let i = 0; i < 20; i += 1) {
      const taken = await db.query("SELECT 1 FROM users WHERE username = $1", [candidate]);
      if (taken.rowCount === 0) break;
      candidate = `${username.slice(0, 20)}${i + 1}`;
    }
    const id = randomBytes(12).toString("hex");
    await db.query(
      "INSERT INTO users (id, username, display_name, google_id, bluesky_did) VALUES ($1, $2, $3, $4, $5)",
      [id, candidate, input.displayName, input.googleId ?? null, input.blueskyDid ?? null],
    );
    return { id, username: candidate, displayName: input.displayName };
  }
  const data = await readFileStore();
  const found = data.users.find((user) =>
    input.googleId ? user.googleId === input.googleId : user.blueskyDid === input.blueskyDid,
  );
  if (found) return publicUser(found);
  let candidate = username;
  let n = 1;
  while (data.users.some((user) => user.username === candidate)) {
    candidate = `${username.slice(0, 20)}${n}`;
    n += 1;
  }
  const user: UserRecord = {
    id: randomBytes(12).toString("hex"),
    username: candidate,
    displayName: input.displayName,
    passwordHash: null,
    googleId: input.googleId ?? null,
    blueskyDid: input.blueskyDid ?? null,
  };
  data.users.push(user);
  await writeFileStore(data);
  return publicUser(user);
}

export async function createSession(userId: string): Promise<string> {
  const token = randomBytes(24).toString("hex");
  const expiresAt = Date.now() + 1000 * 60 * 60 * 24 * 30;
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
      `INSERT INTO boards (id, user_id, year, titles, editorials, score, hits, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       ON CONFLICT (user_id, year) DO UPDATE SET
         titles = EXCLUDED.titles,
         editorials = EXCLUDED.editorials,
         score = EXCLUDED.score,
         hits = EXCLUDED.hits,
         updated_at = EXCLUDED.updated_at`,
      [
        id ?? randomBytes(12).toString("hex"),
        input.user.id,
        input.year,
        JSON.stringify(input.titles),
        JSON.stringify(input.editorials),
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
      score: input.score,
      hits: input.hits,
      updatedAt: now,
    };
    data.boards = data.boards.filter((item) => item.id !== board.id);
    data.boards.unshift(board);
    await writeFileStore(data);
  }
  const board = (await listBoards({ year: input.year })).find((item) => item.userId === input.user.id);
  if (!board) throw new Error("No se ha podido publicar el cartón.");
  const newHits = input.hits.filter((hit) => !previousHits.includes(hit));
  return { board, newHits };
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
             JOIN follows ON follows.followee_id = boards.user_id
             WHERE boards.year = $1 AND follows.follower_id = $2
             ORDER BY boards.updated_at DESC`,
            [options.year, options.followerId],
          )
        : await db.query(
            `SELECT boards.*, users.username, users.display_name
             FROM boards JOIN users ON users.id = boards.user_id
             JOIN follows ON follows.followee_id = boards.user_id
             WHERE follows.follower_id = $1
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
      score: row.score,
      hits: row.hits,
      updatedAt: new Date(row.updated_at).toISOString(),
    }));
  }
  const data = await readFileStore();
  const allowed = options.followerId
    ? new Set(data.follows.filter((item) => item.followerId === options.followerId).map((item) => item.followeeId))
    : null;
  return data.boards
    .filter((board) => (options.year == null || board.year === options.year) && (!allowed || allowed.has(board.userId)))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function setFollow(followerId: string, username: string, follow: boolean): Promise<void> {
  const clean = username.trim().toLocaleLowerCase("es");
  const db = database();
  if (db) {
    await ensureSchema(db);
    const target = await db.query("SELECT id FROM users WHERE username = $1", [clean]);
    const followeeId = target.rows[0]?.id as string | undefined;
    if (!followeeId) throw new Error("No hay nadie con ese usuario.");
    if (followeeId === followerId) throw new Error("No puedes seguirte a ti.");
    if (follow) {
      await db.query(
        "INSERT INTO follows (follower_id, followee_id) VALUES ($1, $2) ON CONFLICT DO NOTHING",
        [followerId, followeeId],
      );
    } else {
      await db.query("DELETE FROM follows WHERE follower_id = $1 AND followee_id = $2", [followerId, followeeId]);
    }
    return;
  }
  const data = await readFileStore();
  const target = data.users.find((user) => user.username === clean);
  if (!target) throw new Error("No hay nadie con ese usuario.");
  if (target.id === followerId) throw new Error("No puedes seguirte a ti.");
  data.follows = data.follows.filter(
    (item) => !(item.followerId === followerId && item.followeeId === target.id),
  );
  if (follow) data.follows.push({ followerId, followeeId: target.id });
  await writeFileStore(data);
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
  const db = database();
  if (db) {
    await ensureSchema(db);
    const result = await db.query("SELECT value, expires_at FROM kv WHERE key = $1", [key]);
    const row = result.rows[0];
    if (!row || Number(row.expires_at) < Date.now()) return null;
    return row.value as T;
  }
  const data = await readFileStore();
  const item = (data.kv ?? []).find((entry) => entry.key === key && entry.expiresAt > Date.now());
  return (item?.value as T) ?? null;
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
