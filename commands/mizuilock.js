const { SlashCommandBuilder, EmbedBuilder, PermissionsBitField } = require("discord.js");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("mizuilock")
    .setDescription("Tranca um canal"),

  async execute(interaction) {
    if (!interaction.member.permissions.has(PermissionsBitField.Flags.ManageChannels)) {
      return interaction.reply({ content: "Sem permissão.", ephemeral: true });
    }

    const channel = interaction.channel;

    await channel.permissionOverwrites.edit(interaction.guild.roles.everyone, {
      SendMessages: false,
    });

    const embed = new EmbedBuilder()
      .setTitle("🔒 Canal trancado")
      .setDescription(`O canal foi bloqueado por ${interaction.user.tag}`)
      .setColor(0xff0000);

    return interaction.reply({ embeds: [embed] });
  },
};