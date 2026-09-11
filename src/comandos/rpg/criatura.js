const OpenAI = require('openai');

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

const {
  salvarCriatura,
  buscarCriatura,
  pesquisarCriaturas,
  listarCriaturas,
  apagarCriatura
} = require('../../servicos/criaturas');


function mostrarCriatura(c) {

  const atributos = c.atributos || {};

  const habilidades =
    Array.isArray(c.habilidades) && c.habilidades.length
      ? c.habilidades.join('\n')
      : 'Nenhuma';

  const acoes =
    Array.isArray(c.acoes) && c.acoes.length
      ? c.acoes.join('\n')
      : 'Nenhuma';

  return `
━━━━━━━━━━━━━━━━━━━━
**${c.nome}**
━━━━━━━━━━━━━━━━━━━━

Tipo: ${c.tipo || 'Criatura'}
Tamanho: ${c.tamanho || 'Médio'}
Alinhamento: ${c.alinhamento || 'Neutro'}

**COMBATE**

CA: ${c.ca ?? 10}
HP: ${c.hp ?? 1}
Velocidade: ${c.velocidade || '9m'}
Desafio: ${c.desafio || '—'}

**ATRIBUTOS**

FOR: ${atributos.for ?? 10}
DES: ${atributos.des ?? 10}
CON: ${atributos.con ?? 10}
INT: ${atributos.int ?? 10}
SAB: ${atributos.sab ?? 10}
CAR: ${atributos.car ?? 10}

**HABILIDADES**

${habilidades}

**AÇÕES**

${acoes}

**DESCRIÇÃO**

${c.descricao || 'Sem descrição.'}
`;
}


module.exports = {

  name: 'criatura',

  async execute(msg, args) {

    const subcomando =
      args[0]?.toLowerCase();


    // =====================================================
    // BUSCAR
    // =====================================================

    if (subcomando === 'buscar') {

      const nome =
        args.slice(1).join(' ');

      if (!nome) {
        return msg.reply(
          'Use: `!criatura buscar goblin`'
        );
      }

      const criaturas =
        pesquisarCriaturas(nome);

      if (!criaturas.length) {
        return msg.reply(
          '❌ Nenhuma criatura encontrada.'
        );
      }

      return msg.reply(
        `🔎 **Criaturas encontradas:**\n\n${
          criaturas
            .map(c => `• ${c.nome}`)
            .join('\n')
        }`
      );
    }


    // =====================================================
    // VER
    // =====================================================

    if (subcomando === 'ver') {

      const nome =
        args.slice(1).join(' ');

      if (!nome) {
        return msg.reply(
          'Use: `!criatura ver goblin`'
        );
      }

      const criatura =
        buscarCriatura(nome);

      if (!criatura) {
        return msg.reply(
          '❌ Criatura não encontrada.'
        );
      }

      return msg.reply(
        mostrarCriatura(criatura)
      );
    }


    // =====================================================
    // LISTAR
    // =====================================================

    if (subcomando === 'listar') {

      const criaturas =
        listarCriaturas();

      if (!criaturas.length) {
        return msg.reply(
          '❌ Nenhuma criatura cadastrada.'
        );
      }

      return msg.reply(
        `📖 **Criaturas cadastradas:**\n\n${
          criaturas
            .map(c => `• ${c.nome}`)
            .join('\n')
        }`
      );
    }


    // =====================================================
    // REMOVER
    // =====================================================

    if (subcomando === 'remover') {

      const nome =
        args.slice(1).join(' ');

      if (!nome) {
        return msg.reply(
          'Use: `!criatura remover goblin`'
        );
      }

      const removida =
        apagarCriatura(nome);

      if (!removida) {
        return msg.reply(
          '❌ Criatura não encontrada.'
        );
      }

      return msg.reply(
        `🗑️ **${nome}** removido com sucesso.`
      );
    }


    // =====================================================
    // GERAR
    // =====================================================

    if (subcomando === 'gerar') {

      const ideia =
        args.slice(1).join(' ');

      if (!ideia) {
        return msg.reply(
          'Use: `!criatura gerar Goblin guerreiro`'
        );
      }

      const thinking =
        await msg.reply(
          '🤖 Criando criatura...'
        );


      try {

        const response =
          await client.responses.create({

            model: 'gpt-5-mini',

            input: `
Você é um designer de criaturas para um RPG de fantasia baseado em D&D 5e.

Crie uma ficha completa para a criatura, NPC ou MOB descrito abaixo.

IDEIA DO USUÁRIO:
${ideia}

REGRAS:

1. Crie valores coerentes com a ideia.
2. Se for um NPC, ele pode ser humano, elfo, anão, comerciante, guerreiro, mago, chefe, aliado etc.
3. Se for um MOB, crie uma criatura adequada para combate.
4. O campo "tipo" deve indicar claramente o que é.
5. A CA, HP, atributos e desafio devem ser coerentes entre si.
6. As ações devem ser utilizáveis em combate.
7. As habilidades podem conter passivas ou características especiais.
8. A descrição deve explicar aparência e comportamento.
9. Não invente campos que não estejam no formato.
10. Retorne SOMENTE JSON válido.
11. NÃO use markdown.
12. NÃO coloque \`\`\`json.
13. Os valores dos atributos devem ser números inteiros.

FORMATO OBRIGATÓRIO:

{
  "nome": "",
  "tipo": "",
  "tamanho": "",
  "alinhamento": "",
  "ca": 10,
  "hp": 10,
  "velocidade": "9m",
  "desafio": "",
  "atributos": {
    "for": 10,
    "des": 10,
    "con": 10,
    "int": 10,
    "sab": 10,
    "car": 10
  },
  "habilidades": [],
  "acoes": [],
  "descricao": ""
}
`
          });


        // =================================================
        // PEGAR TEXTO DA IA
        // =================================================

        let texto =
          response.output_text?.trim();

        if (!texto) {
          throw new Error(
            'A IA não retornou texto.'
          );
        }


        // =================================================
        // REMOVER MARKDOWN CASO A IA COLOQUE
        // =================================================

        texto =
          texto
            .replace(/^```json/i, '')
            .replace(/^```/i, '')
            .replace(/```$/i, '')
            .trim();


        // =================================================
        // CONVERTER JSON
        // =================================================

        let criatura;

        try {

          criatura =
            JSON.parse(texto);

        } catch (jsonError) {

          console.error(
            'JSON recebido da IA:',
            texto
          );

          throw new Error(
            'A IA retornou um JSON inválido.'
          );
        }


        // =================================================
        // VALIDAR CAMPOS
        // =================================================

        if (!criatura.nome) {

          throw new Error(
            'A criatura não possui nome.'
          );
        }


        if (!criatura.atributos) {
          criatura.atributos = {};
        }


        criatura.atributos = {

          for:
            Number.isFinite(
              Number(criatura.atributos.for)
            )
              ? Number(criatura.atributos.for)
              : 10,

          des:
            Number.isFinite(
              Number(criatura.atributos.des)
            )
              ? Number(criatura.atributos.des)
              : 10,

          con:
            Number.isFinite(
              Number(criatura.atributos.con)
            )
              ? Number(criatura.atributos.con)
              : 10,

          int:
            Number.isFinite(
              Number(criatura.atributos.int)
            )
              ? Number(criatura.atributos.int)
              : 10,

          sab:
            Number.isFinite(
              Number(criatura.atributos.sab)
            )
              ? Number(criatura.atributos.sab)
              : 10,

          car:
            Number.isFinite(
              Number(criatura.atributos.car)
            )
              ? Number(criatura.atributos.car)
              : 10
        };


        // =================================================
        // GARANTIR ARRAYS
        // =================================================

        if (!Array.isArray(criatura.habilidades)) {
          criatura.habilidades = [];
        }

        if (!Array.isArray(criatura.acoes)) {
          criatura.acoes = [];
        }


        // =================================================
        // GARANTIR VALORES BÁSICOS
        // =================================================

        criatura.tipo =
          criatura.tipo || 'Criatura';

        criatura.tamanho =
          criatura.tamanho || 'Médio';

        criatura.alinhamento =
          criatura.alinhamento || 'Neutro';

        criatura.ca =
          Number(criatura.ca) || 10;

        criatura.hp =
          Number(criatura.hp) || 1;

        criatura.velocidade =
          criatura.velocidade || '9m';

        criatura.desafio =
          criatura.desafio || '—';

        criatura.descricao =
          criatura.descricao || 'Sem descrição.';


        // =================================================
        // SALVAR
        // =================================================

        salvarCriatura(
          criatura
        );


        // =================================================
        // MOSTRAR RESULTADO
        // =================================================

        await thinking.edit(
          `✅ **Criatura ${criatura.nome} criada!**\n\n` +
          mostrarCriatura(criatura)
        );

      } catch (err) {

        console.error(
          'Erro ao gerar criatura:',
          err
        );

        await thinking.edit(
          '❌ Erro ao criar criatura.\n' +
          'Verifique o console para mais detalhes.'
        );
      }

      return;
    }


    // =====================================================
    // AJUDA
    // =====================================================

    return msg.reply(
`**🐉 Sistema de criaturas**

**Gerar**
\`!criatura gerar Goblin guerreiro\`

**Buscar**
\`!criatura buscar goblin\`

**Ver**
\`!criatura ver goblin\`

**Listar**
\`!criatura listar\`

**Remover**
\`!criatura remover goblin\``
    );
  }
};