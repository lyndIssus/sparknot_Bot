const axios = require('axios');

module.exports = {
  name: 'meme',

  async execute(msg) {
    try {
      const res = await axios.get('https://meme-api.com/gimme');
      return msg.reply(res.data.url);
    } catch {
      return msg.reply('Erro ao buscar meme, acabou com a comédia.');
    }
  }
};