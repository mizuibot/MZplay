module.exports = {
  name: "mizuiperturbe",

  async execute(message, args, client) {

    client.user.setPresence({
      status: "dnd"
    });

    return message.reply("⛔ Status alterado para Não Perturbe.");
  }
};