const { EmbedBuilder } = require("discord.js");

const fs = require("fs");
const path = require("path");

const STATS_FILE = path.join(__dirname, "../../stats.json");

function loadStats() {
  if (!fs.existsSync(STATS_FILE)) return {};
  return JSON.parse(fs.readFileSync(STATS_FILE, "utf8"));
}

module.exports = {
  name: "mizuip",

  async execute(message) {
    const stats = loadStats();
    const guildStats = stats[message.guild.id] || {};

    const ranking = Object.entries(guildStats)
      .map(([userId, data]) => ({
        userId,
        count: data?.today?.count || 0,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    const desc = ranking.map((u, i) =>
      `**${i + 1}.** <@${u.userId}> — ${u.count} msgs`
    ).join("\n") || "Sem dados hoje.";

    const embed = new EmbedBuilder()
      .setTitle("📊 Ranking Diário (Hoje)")
      .setDescription(desc)
      .setColor(0x8b5cf6);

    return message.reply({ embeds: [embed] });
  },
};