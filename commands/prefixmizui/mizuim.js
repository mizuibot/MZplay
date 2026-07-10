const { EmbedBuilder } = require("discord.js");

const fs = require("fs");
const path = require("path");

const STATS_FILE = path.join(__dirname, "../../stats.json");

function loadStats() {
  if (!fs.existsSync(STATS_FILE)) return {};
  return JSON.parse(fs.readFileSync(STATS_FILE, "utf8"));
}

module.exports = {
  name: "mizuim",

  async execute(message) {
    const stats = loadStats();
    const guildStats = stats[message.guild.id] || {};

    const ranking = Object.entries(guildStats)
      .map(([userId, data]) => ({
        userId,
        count: data?.total || 0,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    const desc = ranking.map((u, i) =>
      `**${i + 1}.** <@${u.userId}> — ${u.count} msgs`
    ).join("\n") || "Sem dados no mês.";

    const embed = new EmbedBuilder()
      .setTitle("📊 Ranking Mensal")
      .setDescription(desc)
      .setColor(0x3b82f6);

    return message.reply({ embeds: [embed] });
  },
};