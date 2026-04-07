const axios = require('axios');

module.exports = {
  name: 'weather',

  async execute(msg, args) {
    const city = args.join(' ');
    if (!city) return msg.reply('Use: !weather <cidade>');

    try {
      const res = await axios.get(`https://wttr.in/${encodeURIComponent(city)}?format=j1`);
      const temp = res.data.current_condition[0].temp_C;

      msg.reply(`Clima em ${city}: ${temp}°C`);
    } catch {
      msg.reply('Erro ao buscar clima.');
    }
  }
};