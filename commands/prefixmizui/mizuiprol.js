const { EmbedBuilder } = require("discord.js");
const { getUser, loadDB } = require("../../economy");
const fs = require("fs");
const path = require("path");

// =====================
// FILES
// =====================
const STATS_FILE = path.resolve(
  __dirname,
  "../../stats.json"
);

const MARRIAGES_FILE = path.resolve(
  process.cwd(),
  "marriages.json"
);

// =====================
// LOAD STATS
// =====================
function loadStats() {
  if (!fs.existsSync(STATS_FILE))
    return {};

  try {
    return JSON.parse(
      fs.readFileSync(STATS_FILE, "utf8")
    );
  } catch {
    return {};
  }
}

// =====================
// LOAD MARRIAGES
// =====================
function loadMarriages() {
  if (!fs.existsSync(MARRIAGES_FILE))
    return {};

  try {
    return JSON.parse(
      fs.readFileSync(MARRIAGES_FILE, "utf8")
    );
  } catch {
    return {};
  }
}

// =====================
// RANK
// =====================
function getRank(db, userId) {
  const sorted = Object.entries(
    db.users || {}
  ).sort(
    (a, b) =>
      ((b[1].coins || 0) + (b[1].bank || 0)) -
      ((a[1].coins || 0) + (a[1].bank || 0))
  );

  const index = sorted.findIndex(
    ([id]) => id === userId
  );

  return index === -1
    ? "Unranked"
    : `#${index + 1}`;
}

// =====================
// COMMAND
// =====================
module.exports = {
  name: "mizuiprol",

  async execute(message) {

    const db = loadDB();

    const user = getUser(
      message.author.id,
      message.author.username,
      message.author.displayAvatarURL({
        dynamic: true,
        size: 512
      })
    );

    const rank = getRank(
      db,
      message.author.id
    );

    // =====================
    // CASAMENTO
    // =====================
    const marriages =
      loadMarriages();

    const raw =
      marriages[message.author.id];

    const marriedTo =
      Array.isArray(raw)
        ? raw
        : raw
          ? [raw]
          : [];

    // =====================
    // STATS
    // =====================
    const stats = loadStats();

    const guildStats =
      stats[message.guild.id] || {};

    const userStats =
      guildStats[message.author.id] || {};

    const todayCount =
      userStats.today?.count || 0;

    const weekCount =
      typeof userStats.week === "object"
        ? userStats.week?.count || 0
        : userStats.week || 0;

    const monthCount =
      typeof userStats.month === "object"
        ? userStats.month?.count || 0
        : userStats.month || 0;

    const yearCount =
      typeof userStats.year === "object"
        ? userStats.year?.count || 0
        : userStats.year || 0;

    const totalCount =
      userStats.total || 0;

    const wallet =
      user.coins || 0;

    const bank =
      user.bank || 0;

    const totalMoney =
      wallet + bank;

    // =====================
    // EMBED
    // =====================
    const embed =
      new EmbedBuilder()
        .setColor("#9370DB")
        .setTitle(
          `👤 Perfil de ${message.author.username}`
        )
        .setThumbnail(
          message.author.displayAvatarURL({
            dynamic: true
          })
        )

        .addFields(

          {
            name: "💰 Carteira",
            value: `${wallet} MZCoins`,
            inline: true
          },

          {
            name: "🏦 Banco",
            value: `${bank} MZCoins`,
            inline: true
          },

          {
            name: "💎 Patrimônio",
            value: `${totalMoney} MZCoins`,
            inline: true
          },

          {
            name: "🏆 Rank Global",
            value: rank,
            inline: true
          },

          {
            name: "💼 Works",
            value: `${user.work || 0}`,
            inline: true
          },

          {
            name: "📅 Dailys",
            value: `${user.daily || 0}`,
            inline: true
          },

          {
            name: "💬 Hoje",
            value: `${todayCount}`,
            inline: true
          },

          {
            name: "📅 Semana",
            value: `${weekCount}`,
            inline: true
          },

          {
            name: "🗓️ Mês",
            value: `${monthCount}`,
            inline: true
          },

          {
            name: "📆 Ano",
            value: `${yearCount}`,
            inline: true
          },

          {
            name: "📊 Total Mensagens",
            value: `${totalCount}`,
            inline: true
          },

          {
            name: "💍 Status",
            value:
              marriedTo.length > 0
                ? marriedTo
                    .map(
                      id => `<@${id}>`
                    )
                    .join(", ") + " 💕"
                : "💔 Solteiro",
            inline: false
          }
        )

        .setFooter({
          text:
            "Sistema Econômico Mizui"
        });

    return message.reply({
      embeds: [embed]
    });
  }
};