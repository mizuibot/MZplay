const { EmbedBuilder } = require("discord.js");
const { loadDB, saveDB, getUser } = require("../../economy");

module.exports = {
  name: "mizuidep",

  async execute(message, args) {
    const amount = args[0];

    if (!amount) {
      return message.reply(
        "❌ Use: `mizuidep <quantidade>` ou `mizuidep all`"
      );
    }

    const db = loadDB();

    if (!db.bank) db.bank = {};

    const user = getUser(
      message.author.id,
      message.author.username,
      message.author.displayAvatarURL({ dynamic: true })
    );

    if (!db.bank[message.author.id]) {
      db.bank[message.author.id] = {
        coins: 0
      };
    }

    let depositAmount;

    if (amount.toLowerCase() === "all") {
      depositAmount = user.coins;
    } else {
      depositAmount = parseInt(amount);

      if (isNaN(depositAmount) || depositAmount <= 0) {
        return message.reply(
          "❌ Digite uma quantidade válida."
        );
      }
    }

    if (depositAmount > user.coins) {
      return message.reply(
        "❌ Você não possui essa quantidade na carteira."
      );
    }

    user.coins -= depositAmount;
    db.bank[message.author.id].coins += depositAmount;

    saveDB(db);

    const embed = new EmbedBuilder()
      .setColor("#9370DB")
      .setTitle("🏦 Depósito Realizado")
      .setThumbnail(
        message.author.displayAvatarURL({
          dynamic: true
        })
      )
      .addFields(
        {
          name: "💸 Depositado",
          value: `${depositAmount.toLocaleString()} MZCoins`,
          inline: true
        },
        {
          name: "👛 Carteira",
          value: `${user.coins.toLocaleString()} MZCoins`,
          inline: true
        },
        {
          name: "🏦 Banco",
          value: `${db.bank[message.author.id].coins.toLocaleString()} MZCoins`,
          inline: true
        }
      )
      .setTimestamp();

    return message.reply({
      embeds: [embed]
    });
  }
};