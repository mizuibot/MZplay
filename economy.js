const fs = require("fs");
const path = require("path");

const FILE = path.join(__dirname, "economy.json");

// =========================
// DB
// =========================

function loadDB() {
  try {
    if (!fs.existsSync(FILE)) {
      fs.writeFileSync(
        FILE,
        JSON.stringify(
          { users: {} },
          null,
          2
        )
      );
    }

    return JSON.parse(
      fs.readFileSync(FILE, "utf8")
    );

  } catch (err) {

    console.log(
      "Erro ao carregar DB:",
      err
    );

    return {
      users: {}
    };
  }
}

function saveDB(db) {
  fs.writeFileSync(
    FILE,
    JSON.stringify(db, null, 2)
  );
}

// =========================
// USER
// =========================

function ensureUser(
  db,
  id,
  username = "Unknown",
  avatar = ""
) {

  if (!db.users) {
    db.users = {};
  }

  if (!db.users[id]) {

    db.users[id] = {
      coins: 0,
      bank: 0,
      work: 0,
      daily: 0,
      username,
      avatar,
      inventory: [],
      cooldowns: {}
    };
  }

  const user = db.users[id];

  if (typeof user.coins !== "number")
    user.coins = 0;

  if (typeof user.bank !== "number")
    user.bank = 0;

  if (!Array.isArray(user.inventory))
    user.inventory = [];

  if (!user.cooldowns)
    user.cooldowns = {};

  if (typeof user.work !== "number")
    user.work = 0;

  if (typeof user.daily !== "number")
    user.daily = 0;

  return user;
}

function getUser(
  id,
  username = "Unknown",
  avatar = ""
) {

  const db = loadDB();

  const user = ensureUser(
    db,
    id,
    username,
    avatar
  );

  user.username = username;
  user.avatar = avatar;

  saveDB(db);

  return user;
}

// =========================
// CARTEIRA
// =========================

function addCoins(id, amount) {

  const db = loadDB();

  const user = ensureUser(
    db,
    id
  );

  user.coins += amount;

  saveDB(db);

  return user.coins;
}

function removeCoins(
  id,
  amount
) {

  const db = loadDB();

  const user = ensureUser(
    db,
    id
  );

  if (
    amount <= 0 ||
    user.coins < amount
  ) {
    return false;
  }

  user.coins -= amount;

  saveDB(db);

  return true;
}

// =========================
// BANCO
// =========================

function depositCoins(
  id,
  amount
) {

  const db = loadDB();

  const user = ensureUser(
    db,
    id
  );

  if (
    amount <= 0 ||
    user.coins < amount
  ) {
    return false;
  }

  user.coins -= amount;
  user.bank += amount;

  saveDB(db);

  return true;
}

function withdrawCoins(
  id,
  amount
) {

  const db = loadDB();

  const user = ensureUser(
    db,
    id
  );

  if (
    amount <= 0 ||
    user.bank < amount
  ) {
    return false;
  }

  user.bank -= amount;
  user.coins += amount;

  saveDB(db);

  return true;
}

// =========================
// TRANSFERÊNCIA
// =========================

function transferCoins(
  senderId,
  targetId,
  amount
) {

  const db = loadDB();

  const sender = ensureUser(
    db,
    senderId
  );

  const target = ensureUser(
    db,
    targetId
  );

  if (
    amount <= 0 ||
    sender.coins < amount
  ) {
    return false;
  }

  sender.coins -= amount;
  target.coins += amount;

  saveDB(db);

  return true;
}

// =========================
// INVENTÁRIO
// =========================

function addItem(
  id,
  item
) {

  const db = loadDB();

  const user = ensureUser(
    db,
    id
  );

  user.inventory.push(item);

  saveDB(db);

  return true;
}

function hasItem(
  id,
  item
) {

  const db = loadDB();

  const user = ensureUser(
    db,
    id
  );

  return user.inventory.includes(item);
}

// =========================
// COOLDOWNS
// =========================

function canUse(
  id,
  key,
  cooldown
) {

  const db = loadDB();

  const user = ensureUser(
    db,
    id
  );

  const now = Date.now();

  if (!user.cooldowns[key]) {
    user.cooldowns[key] = 0;
  }

  const diff =
    now - user.cooldowns[key];

  if (diff < cooldown) {

    return {
      ok: false,
      remaining:
        cooldown - diff
    };
  }

  user.cooldowns[key] = now;

  saveDB(db);

  return {
    ok: true,
    remaining: 0
  };
}

// =========================
// TEMPO
// =========================

function formatTime(ms) {

  const sec =
    Math.floor(ms / 1000) % 60;

  const min =
    Math.floor(ms / 60000) % 60;

  const hour =
    Math.floor(ms / 3600000);

  if (hour > 0) {
    return `${hour}h ${min}m ${sec}s`;
  }

  if (min > 0) {
    return `${min}m ${sec}s`;
  }

  return `${sec}s`;
}

// =========================
// EXPORTS
// =========================

module.exports = {
  loadDB,
  saveDB,
  getUser,

  addCoins,
  removeCoins,

  depositCoins,
  withdrawCoins,

  transferCoins,

  addItem,
  hasItem,

  canUse,
  formatTime
};