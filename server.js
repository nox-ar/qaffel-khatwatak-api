"use strict";

const express = require("express");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, "data");
const DATA_FILE = path.join(DATA_DIR, "store.json");

function emptyDb() {
  return { users: {}, codes: {} };
}

function loadDb() {
  try {
    const raw = fs.readFileSync(DATA_FILE, "utf8");
    const db = JSON.parse(raw);
    if (!db.users) db.users = {};
    if (!db.codes) db.codes = {};
    return db;
  } catch (e) {
    return emptyDb();
  }
}

function saveDb(db) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmp = DATA_FILE + "." + process.pid + "." + Date.now() + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
  fs.renameSync(tmp, DATA_FILE);
}

let db = loadDb();

// تخزين دائم: Upstash Redis عبر REST إذا توفرت متغيراته، وإلا ملف محلي.
const REDIS_URL = String(process.env.UPSTASH_REDIS_REST_URL || "").replace(/\/$/, "");
const REDIS_TOKEN = String(process.env.UPSTASH_REDIS_REST_TOKEN || "");
const REDIS_KEY = "qaffel:db:v1";
let persistTimer = null;
let persistInFlight = false;
let persistQueued = false;

async function redisCmd(args) {
  const r = await fetch(REDIS_URL, {
    method: "POST",
    headers: { Authorization: "Bearer " + REDIS_TOKEN, "Content-Type": "application/json" },
    body: JSON.stringify(args),
  });
  if (!r.ok) throw new Error("redis " + r.status);
  return r.json();
}

async function loadRemoteDb() {
  if (!REDIS_URL || !REDIS_TOKEN) return false;
  try {
    const out = await redisCmd(["GET", REDIS_KEY]);
    if (out && out.result) {
      const parsed = JSON.parse(out.result);
      if (parsed && typeof parsed === "object") {
        if (!parsed.users) parsed.users = {};
        if (!parsed.codes) parsed.codes = {};
        db = parsed;
        console.log("loaded db from redis, users=" + Object.keys(db.users).length);
        return true;
      }
    }
    console.log("redis empty, starting with local db and seeding redis");
    await redisCmd(["SET", REDIS_KEY, JSON.stringify(db)]);
    return true;
  } catch (e) {
    console.error("redis load failed:", e.message);
    return false;
  }
}

function persist() {
  saveDb(db);
  if (!REDIS_URL || !REDIS_TOKEN) return;
  if (persistTimer) return;
  persistTimer = setTimeout(async () => {
    persistTimer = null;
    if (persistInFlight) { persistQueued = true; return; }
    persistInFlight = true;
    try {
      await redisCmd(["SET", REDIS_KEY, JSON.stringify(db)]);
    } catch (e) {
      console.error("redis persist failed:", e.message);
    }
    persistInFlight = false;
    if (persistQueued) { persistQueued = false; persist(); }
  }, 300);
}

function newCode() {
  for (let i = 0; i < 50; i++) {
    const n = crypto.randomInt(0, 10000);
    const code = "QF-" + String(n).padStart(4, "0");
    if (!db.codes[code]) return code;
  }
  return "QF-" + crypto.randomBytes(3).toString("hex").slice(0, 4).toUpperCase();
}

function cleanAvatar(v) {
  const s = String(v || "");
  return /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(s) && s.length < 200000 ? s : "";
}

function cleanName(name) {
  const s = String(name || "").trim().slice(0, 40);
  return s || "مستخدم";
}

function cleanColor(color) {
  const s = String(color || "").trim();
  return /^#[0-9a-fA-F]{6}$/.test(s) ? s : "#3b82f6";
}

function cleanGoal(goal) {
  const n = Number(goal);
  if (!Number.isFinite(n)) return 10000;
  return Math.max(1000, Math.min(50000, Math.round(n)));
}

function cleanSteps(n) {
  const v = Number(n);
  if (!Number.isFinite(v)) return 0;
  return Math.max(0, Math.min(200000, Math.round(v)));
}

function isDate(s) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(s || ""));
}

function shiftDate(date, days) {
  const [y, m, d] = date.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

function publicUser(u) {
  return {
    deviceId: u.deviceId,
    name: u.name,
    avatarColor: u.avatarColor,
    avatar: u.avatar || "",
    goal: u.goal,
    inviteCode: u.inviteCode,
    streak: u.streak || 0,
    lastSyncedAt: u.lastSyncedAt || null,
    friends: (u.friends || []).length
  };
}

function ensureUser(body) {
  const deviceId = String(body.deviceId || "").trim();
  if (!deviceId || deviceId.length > 80) {
    const err = new Error("deviceId required");
    err.status = 400;
    throw err;
  }
  let user = db.users[deviceId];
  if (!user) {
    const inviteCode = newCode();
    user = {
      deviceId,
      name: cleanName(body.name),
      avatarColor: cleanColor(body.avatarColor),
      goal: cleanGoal(body.goal),
      inviteCode,
      friends: [],
      days: {},
      streak: 0,
      lastSyncedAt: null,
      cheersReceived: 0
    };
    db.users[deviceId] = user;
    db.codes[inviteCode] = deviceId;
  } else {
    if (body.name != null) user.name = cleanName(body.name);
    if (body.avatarColor != null) user.avatarColor = cleanColor(body.avatarColor);
    if (body.avatar != null) user.avatar = cleanAvatar(body.avatar);
    if (body.goal != null) user.goal = cleanGoal(body.goal);
    if (!user.days) user.days = {};
    if (!user.friends) user.friends = [];
  }
  return user;
}

function findByCode(code) {
  const key = String(code || "").trim().toUpperCase();
  const id = db.codes[key];
  return id ? db.users[id] : null;
}

function relativeSync(iso) {
  if (!iso) return "لم يتزامن";
  const diff = Date.now() - new Date(iso).getTime();
  if (!Number.isFinite(diff) || diff < 90 * 1000) return "الآن";
  const mins = Math.round(diff / 60000);
  if (mins < 60) return "قبل " + mins + " دقائق";
  const hours = Math.round(mins / 60);
  if (hours < 24) return "قبل " + hours + " ساعة";
  const days = Math.round(hours / 24);
  return "قبل " + days + " يوم";
}

function entry(user, viewerId, date) {
  return {
    id: user.deviceId,
    code: user.inviteCode,
    name: user.name,
    avatarColor: user.avatarColor,
    avatar: user.avatar || "",
    color: user.avatarColor,
    steps: cleanSteps(user.days && user.days[date]),
    streak: user.streak || 0,
    lastSyncedAt: user.lastSyncedAt || null,
    synced: relativeSync(user.lastSyncedAt),
    cheers: user.cheersReceived || 0,
    me: user.deviceId === viewerId
  };
}

function leaderboardFor(user, date) {
  const yesterday = shiftDate(date, -1);
  const ids = [user.deviceId].concat(user.friends || []);
  const people = [];
  const seen = new Set();
  for (const id of ids) {
    if (seen.has(id)) continue;
    seen.add(id);
    const u = db.users[id];
    if (u) people.push(u);
  }
  const today = people.map(u => entry(u, user.deviceId, date)).sort((a, b) => b.steps - a.steps);
  const yest = people.map(u => entry(u, user.deviceId, yesterday)).sort((a, b) => b.steps - a.steps);
  return { today, yesterday: yest };
}

const app = express();
app.use("/ui", express.static(path.join(__dirname, "public"), { maxAge: 0, setHeaders: (res) => { res.setHeader("Cache-Control", "no-store"); res.setHeader("Access-Control-Allow-Origin", "*"); } }));
app.disable("x-powered-by");
app.use((req, res, next) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});
app.use(express.json({ limit: "64kb" }));

app.get("/health", (req, res) => {
  res.json({ ok: true });
});

app.get(["/privacy.html", "/privacy"], (req, res) => {
  res.sendFile(path.join(__dirname, "privacy.html"));
});

app.get("/", (req, res) => {
  res.json({ ok: true, service: "qaffel-khatwatak-api" });
});

app.post("/api/register", (req, res) => {
  try {
    const user = ensureUser(req.body || {});
    persist();
    res.json({ ok: true, user: publicUser(user) });
  } catch (e) {
    res.status(e.status || 500).json({ ok: false, error: e.message });
  }
});

app.post("/api/sync", (req, res) => {
  try {
    const body = req.body || {};
    const date = isDate(body.date) ? body.date : new Date().toISOString().slice(0, 10);
    const user = ensureUser(body);
    if (body.todaySteps != null) user.days[date] = cleanSteps(body.todaySteps);
    if (body.yesterdaySteps != null) user.days[shiftDate(date, -1)] = cleanSteps(body.yesterdaySteps);
    if (body.streak != null) user.streak = Math.max(0, Math.round(Number(body.streak) || 0));
    user.lastSyncedAt = new Date().toISOString();
    persist();
    res.json({
      ok: true,
      user: publicUser(user),
      leaderboard: leaderboardFor(user, date)
    });
  } catch (e) {
    res.status(e.status || 500).json({ ok: false, error: e.message });
  }
});

app.post("/api/friends/add", (req, res) => {
  try {
    const body = req.body || {};
    const deviceId = String(body.deviceId || "").trim();
    const user = db.users[deviceId];
    if (!user) return res.status(404).json({ ok: false, error: "user not found" });
    const friend = findByCode(body.inviteCode);
    if (!friend) return res.status(404).json({ ok: false, error: "invite code not found" });
    if (friend.deviceId === user.deviceId) return res.status(400).json({ ok: false, error: "cannot add yourself" });
    if (!user.friends.includes(friend.deviceId)) user.friends.push(friend.deviceId);
    if (!friend.friends.includes(user.deviceId)) friend.friends.push(user.deviceId);
    persist();
    const date = isDate(body.date) ? body.date : new Date().toISOString().slice(0, 10);
    res.json({
      ok: true,
      user: publicUser(user),
      friend: publicUser(friend),
      leaderboard: leaderboardFor(user, date)
    });
  } catch (e) {
    res.status(e.status || 500).json({ ok: false, error: e.message });
  }
});


app.post("/api/friends/add-by-codes", (req, res) => {
  try {
    const body = req.body || {};
    const user = findByCode(body.myCode);
    if (!user) return res.status(404).json({ ok: false, error: "my code not found" });
    const friend = findByCode(body.inviteCode);
    if (!friend) return res.status(404).json({ ok: false, error: "invite code not found" });
    if (friend.deviceId === user.deviceId) return res.status(400).json({ ok: false, error: "cannot add yourself" });
    if (!user.friends.includes(friend.deviceId)) user.friends.push(friend.deviceId);
    if (!friend.friends.includes(user.deviceId)) friend.friends.push(user.deviceId);
    persist();
    const date = isDate(body.date) ? body.date : new Date().toISOString().slice(0, 10);
    res.json({ ok: true, friend: publicUser(friend), leaderboard: leaderboardFor(user, date) });
  } catch (e) {
    res.status(e.status || 500).json({ ok: false, error: e.message });
  }
});


function hashPass(password, salt) {
  return crypto.scryptSync(String(password), salt, 32).toString("hex");
}
function findByUsername(username) {
  const u = String(username || "").trim().toLowerCase();
  return Object.values(db.users).find(x => x.username === u) || null;
}
app.post("/api/auth/register", (req, res) => {
  try {
    const body = req.body || {};
    const username = String(body.username || "").trim().toLowerCase().slice(0, 30);
    const password = String(body.password || "");
    if (!username || password.length < 4) return res.status(400).json({ ok: false, error: "bad credentials" });
    if (findByUsername(username)) return res.status(409).json({ ok: false, error: "username taken" });
    const user = ensureUser(body);
    user.username = username;
    user.passSalt = crypto.randomBytes(16).toString("hex");
    user.passHash = hashPass(password, user.passSalt);
    if (body.avatar != null) user.avatar = cleanAvatar(body.avatar);
    persist();
    res.json({ ok: true, user: publicUser(user) });
  } catch (e) { res.status(e.status || 500).json({ ok: false, error: e.message }); }
});
app.post("/api/auth/login", (req, res) => {
  try {
    const body = req.body || {};
    const user = findByUsername(body.username);
    if (!user || !user.passHash) return res.status(404).json({ ok: false, error: "user not found" });
    const given = Buffer.from(hashPass(body.password || "", user.passSalt), "hex");
    const real = Buffer.from(user.passHash, "hex");
    if (given.length !== real.length || !crypto.timingSafeEqual(given, real))
      return res.status(401).json({ ok: false, error: "wrong password" });
    res.json({ ok: true, user: publicUser(user) });
  } catch (e) { res.status(e.status || 500).json({ ok: false, error: e.message }); }
});

app.post("/api/friends/cheer", (req, res) => {
  try {
    const body = req.body || {};
    const user = db.users[String(body.deviceId || "").trim()];
    if (!user) return res.status(404).json({ ok: false, error: "user not found" });
    const friend = findByCode(body.friendCode);
    if (!friend) return res.status(404).json({ ok: false, error: "friend not found" });
    if (!(user.friends || []).includes(friend.deviceId) && friend.deviceId !== user.deviceId) {
      return res.status(403).json({ ok: false, error: "not friends" });
    }
    friend.cheersReceived = (friend.cheersReceived || 0) + 1;
    if (!friend.cheers) friend.cheers = [];
    friend.cheers.push({ from: user.deviceId, at: new Date().toISOString() });
    if (friend.cheers.length > 200) friend.cheers = friend.cheers.slice(-200);
    persist();
    res.json({ ok: true, cheers: friend.cheersReceived });
  } catch (e) {
    res.status(e.status || 500).json({ ok: false, error: e.message });
  }
});

app.use((err, req, res, next) => {
  res.status(400).json({ ok: false, error: "invalid request" });
});

loadRemoteDb().finally(() => {
  app.listen(PORT, () => {
    console.log("qaffel-khatwatak-api listening on " + PORT);
  });
});
