const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const fs = require("fs");
const path = require("path");

const MARRIAGES_FILE = path.join(process.cwd(), "marriages.json");

function loadMarriages() {
  if (!fs.existsSync(MARRIAGES_FILE)) return {};
  return JSON.parse(fs.readFileSync(MARRIAGES_FILE, "utf8"));
}

function saveMarriages(data) {
  fs.writeFileSync(MARRIAGES_FILE, JSON.stringify(data, null, 2));
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName("mizuimarry")
    .setDescription("Casar com alguém")
    .addUserOption(o =>
      o.setName("user")
        .setDescription("Usuário")
        .setRequired(true)
    ),

  async execute(interaction) {
    const userId = interaction.user.id;
    const target = interaction.options.getUser("user");

    if (target.bot) {
      return interaction.reply({
        content: "❌ Você não pode casar com bot.",
        ephemeral: true
      });
    }

    const marriages = loadMarriages();

    if (!marriages[userId]) marriages[userId] = [];
    if (!marriages[target.id]) marriages[target.id] = [];

    if (!marriages[userId].includes(target.id)) {
      marriages[userId].push(target.id);
    }

    if (!marriages[target.id].includes(userId)) {
      marriages[target.id].push(userId);
    }

    saveMarriages(marriages);

    const embed = new EmbedBuilder()
      .setTitle("💍 Casamento")
      .setDescription(`${interaction.user.tag} casou com ${target.tag} 💕`)
      .setColor(0xff69b4);

    return interaction.reply({ embeds: [embed] });
  }
};