const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const fs = require("fs");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("leaderboardlocal")
    .setDescription("Ranking do servidor"),

  async execute(interaction) {

    const db = JSON.parse(fs.readFileSync("./economy.json", "utf8"));

    const members = interaction.guild.members.cache;

    const users = Object.entries(db.users || {})
      .filter(([id]) => members.has(id))
      .sort((a, b) => b[1].coins - a[1].coins)
      .slice(0, 10);

    if (users.length === 0) {
      return interaction.reply({
        content: "Ninguém possui moedas neste servidor.",
        ephemeral: true
      });
    }

    let ranking = "";

    users.forEach((user, index) => {
      ranking += `**${index + 1}.** ${user[1].username}\n`;
      ranking += `💰 Coins: \`${user[1].coins}\`\n\n`;
    });

    const embed = new EmbedBuilder()
      .setTitle(`🏰 Leaderboard • ${interaction.guild.name}`)
      .setDescription(ranking)
      .setColor("#ff4fd8")
      .setFooter({
        text: `Top ${users.length} membros`
      })
      .setTimestamp();

    interaction.reply({
      embeds: [embed]
    });
  }
};