require('dotenv').config();

const { Client, GatewayIntentBits } = require('discord.js');
const commands = require('./src/commands');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildVoiceStates
  ]
});

client.on('ready', () => {
  console.log(`⚡ Sparknot online como ${client.user.tag}`);
});

client.on('messageCreate', async (msg) => {
  try {
    if (msg.author.bot) return;

    const content = msg.content.trim();
    if (!content.startsWith('!')) return;

    const args = content.slice(1).split(' ');
    const commandName = args.shift().toLowerCase();

    const command = commands.get(commandName);

    if (!command) return;

    await command.execute(msg, args);

  } catch (error) {
    console.error(error);
    msg.reply('⚠️ Erro ao executar comando.');
  }
});

client.login(process.env.DISCORD_TOKEN);