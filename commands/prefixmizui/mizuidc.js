module.exports = {
  name: "mizuidc",

  async execute(message, args, client) {

    if (global.mizuiRotatingStatus) {
      clearInterval(global.mizuiRotatingStatus);
    }

    const statusList = [
      "online",
      "idle",
      "dnd"
    ];

    const endTime = Date.now() + (3 * 60 * 1000); // 3 min

    global.mizuiRotatingStatus = setInterval(() => {

      if (Date.now() >= endTime) {
        clearInterval(global.mizuiRotatingStatus);
        global.mizuiRotatingStatus = null;

        client.user.setPresence({
          status: "online"
        });

        return;
      }

      const randomStatus =
        statusList[Math.floor(Math.random() * statusList.length)];

      client.user.setPresence({
        status: randomStatus
      });

    }, 1000);

    return message.reply(
      "🔄 Status aleatório ativado por 3 minutos."
    );
  }
};