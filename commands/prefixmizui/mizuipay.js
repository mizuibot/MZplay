const {
  EmbedBuilder
} = require("discord.js");

const {
  loadDB,
  saveDB,
  getUser
} = require("../../economy");

module.exports = {
  name: "mizuipay",

  async execute(message, args) {

    const target =
      message.mentions.users.first();

    if (!target) {
      return message.reply(
        "❌ Mencione alguém."
      );
    }

    if (target.bot) {
      return message.reply(
        "❌ Você não pode enviar dinheiro para bots."
      );
    }

    if (target.id === message.author.id) {
      return message.reply(
        "❌ Você não pode pagar a si mesmo."
      );
    }

    const amount =
      parseInt(args[1]);

    if (
      isNaN(amount) ||
      amount <= 0
    ) {
      return message.reply(
        "❌ Valor inválido."
      );
    }

    const db = loadDB();

    const sender = getUser(
      message.author.id,
      message.author.username,
      message.author.displayAvatarURL()
    );

    const receiver = getUser(
      target.id,
      target.username,
      target.displayAvatarURL()
    );

    if (sender.coins < amount) {
      return message.reply(
        "❌ Você não possui saldo suficiente."
      );
    }

    db.users[message.author.id].coins -= amount;
    db.users[target.id].coins += amount;

    saveDB(db);

    const embed =
      new EmbedBuilder()
        .setColor("#00C853")
        .setTitle("💸 Transferência")
        .setDescription(
          `Você enviou **${amount} MZCoins** para ${target}.`
        )
        .addFields(
          {
            name: "💰 Carteira Atual",
            value:
              `${db.users[message.author.id].coins} MZCoins`,
            inline: true
          }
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