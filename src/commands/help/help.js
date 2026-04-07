module.exports = {
  name: 'help',

  async execute(msg) {
    return msg.reply(`
**⚡ Sparknot Bot - Comandos**

**📌 Gerais**
!ping — Testa o bot
!dog — Imagem de cachorro
!cat — Imagem de gato
!meme — Meme aleatório
!weather <cidade> — Clima
!ppt <opção> — Pedra, papel e tesoura

**🎲 RPG**
!roll <dado> — Ex: !roll d20 / !roll 2d6 adv
!quest — Missão aleatória

**🎵 Música**
!join — Entrar no canal
!play <nome/link> — Tocar música
!stop — Parar música
!leave — Sair do canal
`);
  }
};