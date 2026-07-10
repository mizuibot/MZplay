const { EmbedBuilder } = require("discord.js");
const {
  addCoins,
  canUse,
  formatTime
} = require("../../economy");

module.exports = {
  name: "mizuiwork",

  async execute(message) {

    const result = canUse(
      message.author.id,
      "work",
      2 * 60 * 60 * 1000
    );

    if (!result.ok) {
      return message.reply(
        `⏳ Você ainda não pode trabalhar.\n\nTempo restante: **${formatTime(result.remaining)}**`
      );
    }

    const reward =
      Math.floor(Math.random() * 500) + 100;

    addCoins(
      message.author.id,
      reward
    );

    const embed =
      new EmbedBuilder()
        .setColor("#9370DB")
        .setTitle("💼 Trabalho")
        .setDescription(
          `Você trabalhou e recebeu **${reward} MZCoins**.`
        )
        .setThumbnail(
          message.author.displayAvatarURL({
            dynamic: true
          })
        )
        .setTimestamp();

    return message.reply({
      embeds: [embed]
    });
  }
};