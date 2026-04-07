module.exports = {
  name: 'roll',

  async execute(msg, args) {
    const [dice, mode] = args;

    if (!dice) return msg.reply('Use: !roll 2d6');

    let [count, sides] = dice.toLowerCase().split('d');

    count = count === '' ? 1 : parseInt(count);
    sides = parseInt(sides);

    if (isNaN(count) || isNaN(sides)) {
      return msg.reply('Formato inválido. Use algo como: !roll d20 ou !roll 2d6');
    }

    const roll = () =>
      Array.from({ length: count }, () => Math.floor(Math.random() * sides) + 1);

    if (mode === 'adv' || mode === 'dis') {
      const r1 = roll();
      const r2 = roll();

      const t1 = r1.reduce((a, b) => a + b, 0);
      const t2 = r2.reduce((a, b) => a + b, 0);

      const final = mode === 'adv' ? Math.max(t1, t2) : Math.min(t1, t2);

      return msg.reply(
        `🎲 ${count}d${sides} (${mode})\n1: [${r1.join(', ')}] (${t1})\n2: [${r2.join(', ')}] (${t2})\nFinal: ${final}`
      );
    }

    const r = roll();
    const total = r.reduce((a, b) => a + b, 0);

    msg.reply(`🎲 ${count}d${sides}: [${r.join(', ')}] (Total: ${total})`);
  }
};