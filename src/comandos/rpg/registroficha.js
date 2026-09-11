const {
  criarFicha,
  carregarFicha,
  salvarFicha,
  apagarFicha
} = require('../../servicos/fichas');


// ======================================================
// MODIFICADOR
// ======================================================

function modificador(valor) {
  return Math.floor((valor - 10) / 2);
}


// Formata um atributo diretamente
// Exemplo: 15 -> +2
function formatarModificador(valor) {
  const mod = modificador(valor);
  return mod >= 0 ? `+${mod}` : `${mod}`;
}


// Formata um bônus que já foi calculado
// Exemplo: 0 -> +0
// Exemplo: 2 -> +2
// Exemplo: -1 -> -1
function formatarBonus(valor) {
  return valor >= 0 ? `+${valor}` : `${valor}`;
}


// ======================================================
// BÔNUS DE PROFICIÊNCIA
// ======================================================

function bonusProficiencia(nivel) {
  return Math.ceil(nivel / 4) + 1;
}


// ======================================================
// PERÍCIAS
// ======================================================

const PERICIAS = {

  atletismo: {
    nome: 'Atletismo',
    atributo: 'for'
  },

  acrobacia: {
    nome: 'Acrobacia',
    atributo: 'des'
  },

  furtividade: {
    nome: 'Furtividade',
    atributo: 'des'
  },

  prestidigitacao: {
    nome: 'Prestidigitação',
    atributo: 'des'
  },

  arcanismo: {
    nome: 'Arcanismo',
    atributo: 'int'
  },

  historia: {
    nome: 'História',
    atributo: 'int'
  },

  investigacao: {
    nome: 'Investigação',
    atributo: 'int'
  },

  natureza: {
    nome: 'Natureza',
    atributo: 'int'
  },

  religiao: {
    nome: 'Religião',
    atributo: 'int'
  },

  intuicao: {
    nome: 'Intuição',
    atributo: 'sab'
  },

  lidarComAnimais: {
    nome: 'Lidar com Animais',
    atributo: 'sab'
  },

  medicina: {
    nome: 'Medicina',
    atributo: 'sab'
  },

  percepcao: {
    nome: 'Percepção',
    atributo: 'sab'
  },

  sobrevivencia: {
    nome: 'Sobrevivência',
    atributo: 'sab'
  },

  atuacao: {
    nome: 'Atuação',
    atributo: 'car'
  },

  enganacao: {
    nome: 'Enganação',
    atributo: 'car'
  },

  intimidacao: {
    nome: 'Intimidação',
    atributo: 'car'
  },

  persuasao: {
    nome: 'Persuasão',
    atributo: 'car'
  }

};


// ======================================================
// SALVAGUARDAS
// ======================================================

const SALVAGUARDAS = {
  for: 'Força',
  des: 'Destreza',
  con: 'Constituição',
  int: 'Inteligência',
  sab: 'Sabedoria',
  car: 'Carisma'
};


// ======================================================
// CALCULAR PERÍCIA
// ======================================================

function calcularPericia(ficha, chave) {

  const pericia = PERICIAS[chave];

  if (!pericia) {
    return 0;
  }

  // Sem proficiência = +0
  if (ficha.pericias?.[chave] !== true) {
    return 0;
  }

  // Com proficiência = modificador do atributo
  const atributo = ficha.atributos?.[pericia.atributo] ?? 10;

  return modificador(atributo);
}


// ======================================================
// CALCULAR SALVAGUARDA
// ======================================================

function calcularSalvaguarda(ficha, atributo) {

  // Sem proficiência = +0
  if (ficha.salvaguardas?.[atributo] !== true) {
    return 0;
  }

  // Com proficiência = modificador do atributo
  const valor = ficha.atributos?.[atributo] ?? 10;

  return modificador(valor);
}


// ======================================================
// SIM / NÃO
// ======================================================

function interpretarBooleano(valor) {

  if (!valor) {
    return null;
  }

  const texto = valor.toLowerCase();

  if (
    texto === 'sim' ||
    texto === 's' ||
    texto === 'true' ||
    texto === '1'
  ) {
    return true;
  }

  if (
    texto === 'nao' ||
    texto === 'não' ||
    texto === 'n' ||
    texto === 'false' ||
    texto === '0'
  ) {
    return false;
  }

  return null;
}


// ======================================================
// COMANDO
// ======================================================

module.exports = {

  name: 'registroficha',

  aliases: ['ficha'],

  async execute(msg, args) {

    try {

      const subcomando = args[0]?.toLowerCase();


      // ==================================================
      // CRIAR
      // ==================================================

      if (subcomando === 'criar') {

        const nome = args.slice(1).join(' ');

        if (!nome) {
          return msg.reply(
            'Use: `!registroficha criar Nome do Personagem`'
          );
        }

        const ficha = criarFicha(
          msg.guild.id,
          msg.author.id,
          nome
        );

        if (!ficha) {
          return msg.reply(
            '❌ Você já possui uma ficha neste servidor.'
          );
        }

        return msg.reply(
          `✅ Ficha criada para **${nome}**!`
        );
      }


      // ==================================================
      // VER FICHA
      // ==================================================

      if (subcomando === 'ver') {

        const ficha = carregarFicha(
          msg.guild.id,
          msg.author.id
        );

        if (!ficha) {
          return msg.reply(
            '❌ Você não possui uma ficha.\n' +
            'Use `!registroficha criar Nome` para criar uma.'
          );
        }

        const nivel = ficha.nivel || 1;

        const atributos = ficha.atributos || {
          for: 10,
          des: 10,
          con: 10,
          int: 10,
          sab: 10,
          car: 10
        };

        const pericias = ficha.pericias || {};
        const salvaguardas = ficha.salvaguardas || {};


        // ==================================================
        // BÔNUS DE PROFICIÊNCIA
        // ==================================================

        const prof = bonusProficiencia(nivel);


        // ==================================================
        // ATRIBUTOS
        // ==================================================

        const atributosTexto =
          `💪 **Força:** ${atributos.for} (${formatarModificador(atributos.for)})\n` +
          `🏹 **Destreza:** ${atributos.des} (${formatarModificador(atributos.des)})\n` +
          `❤️ **Constituição:** ${atributos.con} (${formatarModificador(atributos.con)})\n` +
          `🧠 **Inteligência:** ${atributos.int} (${formatarModificador(atributos.int)})\n` +
          `👁️ **Sabedoria:** ${atributos.sab} (${formatarModificador(atributos.sab)})\n` +
          `🗣️ **Carisma:** ${atributos.car} (${formatarModificador(atributos.car)})`;


        // ==================================================
        // SALVAGUARDAS
        // ==================================================

        let salvaguardasTexto = '';

        for (const atributo of Object.keys(SALVAGUARDAS)) {

          const valor = calcularSalvaguarda(
            ficha,
            atributo
          );

          const treinado =
            salvaguardas[atributo] === true
              ? ' ✓'
              : '';

          salvaguardasTexto +=
            `${SALVAGUARDAS[atributo]}: **${formatarBonus(valor)}**${treinado}\n`;
        }


        // ==================================================
        // PERÍCIAS
        // ==================================================

        const grupos = {
          for: [],
          des: [],
          int: [],
          sab: [],
          car: []
        };

        for (const chave of Object.keys(PERICIAS)) {

          const pericia = PERICIAS[chave];

          const valor = calcularPericia(
            ficha,
            chave
          );

          const treinado =
            pericias[chave] === true
              ? ' ✓'
              : '';

          grupos[pericia.atributo].push(
            `${pericia.nome}: **${formatarBonus(valor)}**${treinado}`
          );
        }

        const periciasTexto =
          grupos.for.join('\n') +
          '\n' +
          grupos.des.join('\n') +
          '\n' +
          grupos.int.join('\n') +
          '\n' +
          grupos.sab.join('\n') +
          '\n' +
          grupos.car.join('\n');


        // ==================================================
        // PERCEPÇÃO PASSIVA
        // ==================================================

        const percepcaoPassiva =
          10 +
          calcularPericia(
            ficha,
            'percepcao'
          );


        // ==================================================
        // INVENTÁRIO
        // ==================================================

        let inventarioTexto = 'Vazio';

        if (
          Array.isArray(ficha.inventario) &&
          ficha.inventario.length > 0
        ) {

          inventarioTexto = ficha.inventario
            .map((item, index) =>
              `${index + 1}. ${item}`
            )
            .join('\n');
        }


        // ==================================================
        // HABILIDADES
        // ==================================================

        let habilidadesTexto = 'Nenhuma';

        if (
          Array.isArray(ficha.habilidades) &&
          ficha.habilidades.length > 0
        ) {

          habilidadesTexto = ficha.habilidades
            .map((habilidade, index) =>
              `${index + 1}. ${habilidade}`
            )
            .join('\n');
        }


        // ==================================================
        // MAGIAS
        // ==================================================

        let magiasTexto = 'Nenhuma';

        if (
          Array.isArray(ficha.magias) &&
          ficha.magias.length > 0
        ) {

          magiasTexto = ficha.magias
            .map((magia, index) =>
              `${index + 1}. ${magia}`
            )
            .join('\n');
        }


        // ==================================================
        // MOEDAS
        // ==================================================

        const moedas = ficha.moedas || {
          ouro: 0,
          prata: 0,
          cobre: 0
        };


        // ==================================================
        // FICHA
        // ==================================================

        const resposta =
          `╔══════════════════════════════╗\n` +
          `       📜 **FICHA DE PERSONAGEM**\n` +
          `╚══════════════════════════════╝\n\n` +

          `👤 **Nome:** ${ficha.nome}\n` +
          `⭐ **Nível:** ${nivel}\n` +
          `✨ **XP:** ${ficha.xp || 0}\n` +
          `⚔️ **Classe:** ${ficha.classe || 'Não definida'}\n` +
          `🧬 **Raça:** ${ficha.raca || 'Não definida'}\n` +
          `📖 **Antecedente:** ${ficha.antecedente || 'Não definido'}\n` +
          `☯️ **Alinhamento:** ${ficha.alinhamento || 'Não definido'}\n\n` +

          `❤️ **HP:** ${ficha.hp || 0}/${ficha.hpMax || 0}\n` +
          `🛡️ **Classe de Armadura:** ${ficha.classeArmadura || 10}\n` +
          `⚡ **Iniciativa:** ${formatarModificador(atributos.des)}\n` +
          `🏃 **Velocidade:** ${ficha.velocidade || '9m'}\n` +
          `🎲 **Dado de Vida:** ${ficha.dadoVida || 'Não definido'}\n` +
          `🎯 **Bônus de Proficiência:** +${prof}\n` +
          `👁️ **Percepção Passiva:** ${percepcaoPassiva}\n\n` +

          `━━━━━━━━━━━━━━━━━━━━\n` +
          `📊 **ATRIBUTOS**\n` +
          `━━━━━━━━━━━━━━━━━━━━\n` +
          `${atributosTexto}\n\n` +

          `━━━━━━━━━━━━━━━━━━━━\n` +
          `🛡️ **SALVAGUARDAS**\n` +
          `━━━━━━━━━━━━━━━━━━━━\n` +
          `${salvaguardasTexto}\n` +

          `━━━━━━━━━━━━━━━━━━━━\n` +
          `🎯 **PERÍCIAS**\n` +
          `━━━━━━━━━━━━━━━━━━━━\n` +
          `${periciasTexto}\n\n` +

          `━━━━━━━━━━━━━━━━━━━━\n` +
          `🎒 **INVENTÁRIO**\n` +
          `━━━━━━━━━━━━━━━━━━━━\n` +
          `${inventarioTexto}\n\n` +

          `━━━━━━━━━━━━━━━━━━━━\n` +
          `💰 **MOEDAS**\n` +
          `━━━━━━━━━━━━━━━━━━━━\n` +
          `🟡 Ouro: ${moedas.ouro || 0}\n` +
          `⚪ Prata: ${moedas.prata || 0}\n` +
          `🟤 Cobre: ${moedas.cobre || 0}\n\n` +

          `━━━━━━━━━━━━━━━━━━━━\n` +
          `✨ **HABILIDADES**\n` +
          `━━━━━━━━━━━━━━━━━━━━\n` +
          `${habilidadesTexto}\n\n` +

          `━━━━━━━━━━━━━━━━━━━━\n` +
          `🔮 **MAGIAS**\n` +
          `━━━━━━━━━━━━━━━━━━━━\n` +
          `${magiasTexto}`;

        return msg.reply(resposta);
      }


      // ==================================================
      // SET
      // ==================================================

      if (subcomando === 'set') {

        const campo = args[1]?.toLowerCase();

        if (!campo) {
          return msg.reply(
            'Use `!registroficha ajuda` para ver os campos disponíveis.'
          );
        }

        const ficha = carregarFicha(
          msg.guild.id,
          msg.author.id
        );

        if (!ficha) {
          return msg.reply(
            '❌ Você não possui uma ficha.'
          );
        }


        // ==================================================
        // PERÍCIA
        // ==================================================

        if (campo === 'pericia') {

          const pericia = args[2]?.toLowerCase();

          if (!pericia || !PERICIAS[pericia]) {

            return msg.reply(
              '❌ Perícia inválida.\n\n' +
              'Perícias disponíveis:\n' +
              Object.keys(PERICIAS)
                .map(p => `• ${p}`)
                .join('\n')
            );
          }

          const valor = interpretarBooleano(
            args[3]
          );

          if (valor === null) {

            return msg.reply(
              `Use:\n` +
              `\`!registroficha set pericia ${pericia} sim\`\n` +
              `ou\n` +
              `\`!registroficha set pericia ${pericia} nao\``
            );
          }

          if (!ficha.pericias) {
            ficha.pericias = {};
          }

          ficha.pericias[pericia] = valor;

          salvarFicha(
            msg.guild.id,
            msg.author.id,
            ficha
          );

          return msg.reply(
            `✅ Perícia **${PERICIAS[pericia].nome}** ` +
            `${valor ? 'adicionada' : 'removida'} da proficiência.`
          );
        }


        // ==================================================
        // SALVAGUARDA
        // ==================================================

        if (
          campo === 'salvaguarda' ||
          campo === 'save' ||
          campo === 'resistencia'
        ) {

          const atributo = args[2]?.toLowerCase();

          if (
            !atributo ||
            !SALVAGUARDAS[atributo]
          ) {

            return msg.reply(
              '❌ Atributo inválido.\n\n' +
              'Use: `for`, `des`, `con`, `int`, `sab` ou `car`.'
            );
          }

          const valor = interpretarBooleano(
            args[3]
          );

          if (valor === null) {

            return msg.reply(
              `Use:\n` +
              `\`!registroficha set salvaguarda ${atributo} sim\`\n` +
              `ou\n` +
              `\`!registroficha set salvaguarda ${atributo} nao\``
            );
          }

          if (!ficha.salvaguardas) {
            ficha.salvaguardas = {};
          }

          ficha.salvaguardas[atributo] = valor;

          salvarFicha(
            msg.guild.id,
            msg.author.id,
            ficha
          );

          return msg.reply(
            `✅ Salvaguarda de **${SALVAGUARDAS[atributo]}** ` +
            `${valor ? 'adicionada' : 'removida'} da proficiência.`
          );
        }


        // ==================================================
        // HABILIDADE
        // ==================================================

        if (campo === 'habilidade') {

          const habilidade = args
            .slice(2)
            .join(' ');

          if (!habilidade) {
            return msg.reply(
              'Use: `!registroficha set habilidade Nome da habilidade`'
            );
          }

          if (!Array.isArray(ficha.habilidades)) {
            ficha.habilidades = [];
          }

          ficha.habilidades.push(
            habilidade
          );

          salvarFicha(
            msg.guild.id,
            msg.author.id,
            ficha
          );

          return msg.reply(
            `✅ Habilidade adicionada: **${habilidade}**`
          );
        }


        // ==================================================
        // MAGIA
        // ==================================================

        if (campo === 'magia') {

          const magia = args
            .slice(2)
            .join(' ');

          if (!magia) {
            return msg.reply(
              'Use: `!registroficha set magia Nome da magia`'
            );
          }

          if (!Array.isArray(ficha.magias)) {
            ficha.magias = [];
          }

          ficha.magias.push(
            magia
          );

          salvarFicha(
            msg.guild.id,
            msg.author.id,
            ficha
          );

          return msg.reply(
            `🔮 Magia adicionada: **${magia}**`
          );
        }


        // ==================================================
        // ITEM
        // ==================================================

        if (
          campo === 'item' ||
          campo === 'inventario'
        ) {

          const item = args
            .slice(2)
            .join(' ');

          if (!item) {
            return msg.reply(
              'Use: `!registroficha set item Nome do item`'
            );
          }

          if (!Array.isArray(ficha.inventario)) {
            ficha.inventario = [];
          }

          ficha.inventario.push(
            item
          );

          salvarFicha(
            msg.guild.id,
            msg.author.id,
            ficha
          );

          return msg.reply(
            `🎒 Item adicionado: **${item}**`
          );
        }


        // ==================================================
        // MOEDAS
        // ==================================================

        if (
          campo === 'ouro' ||
          campo === 'prata' ||
          campo === 'cobre'
        ) {

          const valor = Number(args[2]);

          if (Number.isNaN(valor)) {
            return msg.reply(
              '❌ O valor precisa ser um número.'
            );
          }

          if (!ficha.moedas) {
            ficha.moedas = {
              ouro: 0,
              prata: 0,
              cobre: 0
            };
          }

          ficha.moedas[campo] = valor;

          salvarFicha(
            msg.guild.id,
            msg.author.id,
            ficha
          );

          return msg.reply(
            `💰 ${campo} definido para **${valor}**.`
          );
        }


        // ==================================================
        // CAMPOS NUMÉRICOS
        // ==================================================

        const camposNumericos = [
          'hp',
          'hpmax',
          'nivel',
          'xp',
          'classearmadura',
          'iniciativa',
          'velocidade'
        ];

        if (camposNumericos.includes(campo)) {

          const valor = Number(args[2]);

          if (Number.isNaN(valor)) {
            return msg.reply(
              '❌ O valor precisa ser um número.'
            );
          }

          const mapa = {
            hp: 'hp',
            hpmax: 'hpMax',
            nivel: 'nivel',
            xp: 'xp',
            classearmadura: 'classeArmadura',
            iniciativa: 'iniciativa',
            velocidade: 'velocidade'
          };

          ficha[mapa[campo]] = valor;

          salvarFicha(
            msg.guild.id,
            msg.author.id,
            ficha
          );

          return msg.reply(
            `✅ **${mapa[campo]}** definido para **${valor}**.`
          );
        }


        // ==================================================
        // ATRIBUTOS
        // ==================================================

        const atributosValidos = [
          'for',
          'des',
          'con',
          'int',
          'sab',
          'car'
        ];

        if (
          atributosValidos.includes(campo)
        ) {

          const valor = Number(args[2]);

          if (Number.isNaN(valor)) {
            return msg.reply(
              '❌ O atributo precisa ser um número.'
            );
          }

          if (!ficha.atributos) {
            ficha.atributos = {
              for: 10,
              des: 10,
              con: 10,
              int: 10,
              sab: 10,
              car: 10
            };
          }

          ficha.atributos[campo] = valor;

          salvarFicha(
            msg.guild.id,
            msg.author.id,
            ficha
          );

          return msg.reply(
            `✅ **${SALVAGUARDAS[campo]}** definido para **${valor}**.`
          );
        }


        // ==================================================
        // CAMPOS DE TEXTO
        // ==================================================

        const camposTexto = {

          nome: 'nome',

          classe: 'classe',

          raca: 'raca',

          raça: 'raca',

          antecedente: 'antecedente',

          alinhamento: 'alinhamento',

          dadovida: 'dadoVida',

          'dado-vida': 'dadoVida',

          descricao: 'descricao',

          descrição: 'descricao',

          aparencia: 'aparencia',

          aparência: 'aparencia',

          personalidade: 'personalidade',

          historia: 'historia',

          história: 'historia'

        };


        if (camposTexto[campo]) {

          const valor = args
            .slice(2)
            .join(' ');

          if (!valor) {
            return msg.reply(
              `Use: \`!registroficha set ${campo} valor\``
            );
          }

          ficha[camposTexto[campo]] = valor;

          salvarFicha(
            msg.guild.id,
            msg.author.id,
            ficha
          );

          return msg.reply(
            `✅ **${camposTexto[campo]}** atualizado.`
          );
        }


        return msg.reply(
          '❌ Campo inválido.\n' +
          'Use `!registroficha ajuda` para ver todos os comandos.'
        );
      }


      // ==================================================
      // APAGAR
      // ==================================================

      if (subcomando === 'apagar') {

        const ficha = carregarFicha(
          msg.guild.id,
          msg.author.id
        );

        if (!ficha) {
          return msg.reply(
            '❌ Você não possui uma ficha.'
          );
        }

        apagarFicha(
          msg.guild.id,
          msg.author.id
        );

        return msg.reply(
          '🗑️ Sua ficha foi apagada.'
        );
      }


      // ==================================================
      // AJUDA
      // ==================================================

      if (
        subcomando === 'ajuda' ||
        subcomando === 'help' ||
        !subcomando
      ) {

        // -----------------------------------------------
        // PARTE 1
        // -----------------------------------------------

        const ajuda1 = `
📜 **REGISTRO DE FICHA — AJUDA**

**Criar**
\`!registroficha criar Kael\`

**Ver ficha**
\`!registroficha ver\`

━━━━━━━━━━━━━━━━━━━━
📊 **ATRIBUTOS**
━━━━━━━━━━━━━━━━━━━━

\`!registroficha set for 16\`
\`!registroficha set des 14\`
\`!registroficha set con 15\`
\`!registroficha set int 12\`
\`!registroficha set sab 15\`
\`!registroficha set car 10\`

━━━━━━━━━━━━━━━━━━━━
⚔️ **PERSONAGEM**
━━━━━━━━━━━━━━━━━━━━

\`!registroficha set classe Guerreiro\`
\`!registroficha set raca Humano\`
\`!registroficha set antecedente Soldado\`
\`!registroficha set alinhamento Neutro Bom\`
\`!registroficha set dadovida 1d10\`

━━━━━━━━━━━━━━━━━━━━
❤️ **COMBATE**
━━━━━━━━━━━━━━━━━━━━

\`!registroficha set hp 30\`
\`!registroficha set hpmax 30\`
\`!registroficha set classearmadura 16\`
\`!registroficha set iniciativa 2\`
\`!registroficha set velocidade 9\`
`;

        // -----------------------------------------------
        // PARTE 2
        // -----------------------------------------------

        const ajuda2 = `
━━━━━━━━━━━━━━━━━━━━
🎯 **PERÍCIAS**
━━━━━━━━━━━━━━━━━━━━

**Adicionar:**
\`!registroficha set pericia percepcao sim\`

**Remover:**
\`!registroficha set pericia percepcao nao\`

**Perícias disponíveis:**

• atletismo
• acrobacia
• furtividade
• prestidigitacao
• arcanismo
• historia
• investigacao
• natureza
• religiao
• intuicao
• lidarComAnimais
• medicina
• percepcao
• sobrevivencia
• atuacao
• enganacao
• intimidacao
• persuasao

━━━━━━━━━━━━━━━━━━━━
🛡️ **SALVAGUARDAS**
━━━━━━━━━━━━━━━━━━━━

**Adicionar:**
\`!registroficha set salvaguarda for sim\`

**Remover:**
\`!registroficha set salvaguarda for nao\`

**Atributos:**

• for
• des
• con
• int
• sab
• car
`;

        // -----------------------------------------------
        // PARTE 3
        // -----------------------------------------------

        const ajuda3 = `
━━━━━━━━━━━━━━━━━━━━
🎒 **INVENTÁRIO**
━━━━━━━━━━━━━━━━━━━━

\`!registroficha set item Espada longa\`
\`!registroficha set item Poção de cura\`
\`!registroficha set item Armadura de placas\`

━━━━━━━━━━━━━━━━━━━━
✨ **HABILIDADES**
━━━━━━━━━━━━━━━━━━━━

\`!registroficha set habilidade Ataque Extra\`
\`!registroficha set habilidade Segundo Fôlego\`

━━━━━━━━━━━━━━━━━━━━
🔮 **MAGIAS**
━━━━━━━━━━━━━━━━━━━━

\`!registroficha set magia Mísseis Mágicos\`
\`!registroficha set magia Escudo\`

━━━━━━━━━━━━━━━━━━━━
💰 **DINHEIRO**
━━━━━━━━━━━━━━━━━━━━

\`!registroficha set ouro 50\`
\`!registroficha set prata 20\`
\`!registroficha set cobre 15\`
`;

        // -----------------------------------------------
        // PARTE 4
        // -----------------------------------------------

        const ajuda4 = `
━━━━━━━━━━━━━━━━━━━━
📝 **DESCRIÇÃO**
━━━━━━━━━━━━━━━━━━━━

\`!registroficha set descricao Um guerreiro experiente\`
\`!registroficha set aparencia Alto e forte\`
\`!registroficha set personalidade Corajoso e impulsivo\`
\`!registroficha set historia Ex-soldado do reino\`

━━━━━━━━━━━━━━━━━━━━
🗑️ **APAGAR**
━━━━━━━━━━━━━━━━━━━━

\`!registroficha apagar\`

━━━━━━━━━━━━━━━━━━━━
💡 **COMO FUNCIONA**
━━━━━━━━━━━━━━━━━━━━

Perícias e salvaguardas começam em **+0**.

Quando você marca uma como proficiente,
ela passa a usar o modificador do atributo relacionado.

**Exemplo:**

Sabedoria 15 = **+2**

Sem Percepção:
**Percepção +0**

Com Percepção:
**Percepção +2 ✓**
`;

        // Envia em mensagens separadas para não ultrapassar
        // o limite de 2000 caracteres do Discord.

        await msg.reply(ajuda1);
        await msg.channel.send(ajuda2);
        await msg.channel.send(ajuda3);
        await msg.channel.send(ajuda4);

        return;
      }


      // ==================================================
      // COMANDO INVÁLIDO
      // ==================================================

      return msg.reply(
        '❌ Comando inválido. Use `!registroficha ajuda`.'
      );


    } catch (erro) {

      console.error(
        '[REGISTROFICHA] Erro:',
        erro
      );

      return msg.reply(
        '⚠️ Ocorreu um erro ao executar o comando da ficha.'
      );
    }
  }
};