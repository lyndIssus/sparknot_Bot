const fs = require('fs');
const path = require('path');

// ============================================================
// CONFIGURAÇÃO
// ============================================================

// SRD 5.1 / 2014
const API =
  'https://api.open5e.com/v2/creatures/?document__key=srd-2014';

// Quantidade por página
const LIMITE_POR_PAGINA = 50;

// Pasta principal das criaturas
const pastaCriaturas = path.join(
  __dirname,
  '..',
  'data',
  'criaturas'
);

// Pastas de destino
const pastas = {
  monstros: path.join(pastaCriaturas, 'monstros'),

  monstrosfortes: path.join(
    pastaCriaturas,
    'monstrosfortes'
  ),

  boss: path.join(
    pastaCriaturas,
    'boss'
  )
};


// ============================================================
// UTILITÁRIOS
// ============================================================

function normalizarNome(nome) {
  return String(nome || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}


// ============================================================
// CRIA AS PASTAS
// ============================================================

function garantirPastas() {
  for (const pasta of Object.values(pastas)) {
    if (!fs.existsSync(pasta)) {
      fs.mkdirSync(pasta, {
        recursive: true
      });
    }
  }
}


// ============================================================
// CONVERSÃO DE TAMANHO
// ============================================================

function converterTamanho(tamanho) {
  const mapa = {
    tiny: 'Minúsculo',
    small: 'Pequeno',
    medium: 'Médio',
    large: 'Grande',
    huge: 'Enorme',
    gargantuan: 'Colossal'
  };

  if (!tamanho) {
    return '';
  }

  const chave = String(tamanho).toLowerCase();

  return mapa[chave] || tamanho;
}


// ============================================================
// CONVERSÃO DE TIPO
// ============================================================

function converterTipo(tipo) {
  if (!tipo) {
    return '';
  }

  const mapa = {
    aberration: 'Aberração',
    beast: 'Besta',
    celestial: 'Celestial',
    construct: 'Constructo',
    dragon: 'Dragão',
    elemental: 'Elemental',
    fey: 'Fada',
    fiend: 'Ínfero',
    giant: 'Gigante',
    humanoid: 'Humanoide',
    monstrosity: 'Monstruosidade',
    ooze: 'Gosma',
    plant: 'Planta',
    undead: 'Morto-vivo'
  };

  const chave = String(tipo).toLowerCase();

  return mapa[chave] || tipo;
}


// ============================================================
// CONVERSÃO DO ND
// ============================================================

function converterDesafio(valor) {
  if (
    valor === undefined ||
    valor === null ||
    valor === ''
  ) {
    return '';
  }

  return String(valor);
}


// ============================================================
// TRANSFORMA ND EM NÚMERO
// Necessário para decidir a pasta
// ============================================================

function valorNumericoDesafio(valor) {
  if (
    valor === undefined ||
    valor === null ||
    valor === ''
  ) {
    return 0;
  }

  const texto = String(valor).trim();

  // Exemplo: 1/4
  if (texto.includes('/')) {
    const partes = texto.split('/');

    const numerador = Number(partes[0]);
    const denominador = Number(partes[1]);

    if (
      Number.isFinite(numerador) &&
      Number.isFinite(denominador) &&
      denominador !== 0
    ) {
      return numerador / denominador;
    }
  }

  const numero = Number(texto);

  if (Number.isFinite(numero)) {
    return numero;
  }

  return 0;
}


// ============================================================
// ATRIBUTOS
// ============================================================

function extrairAtributos(monstro) {
  return {
    for: monstro.strength ?? 10,
    des: monstro.dexterity ?? 10,
    con: monstro.constitution ?? 10,
    int: monstro.intelligence ?? 10,
    sab: monstro.wisdom ?? 10,
    car: monstro.charisma ?? 10
  };
}


// ============================================================
// DESCRIÇÃO DE HABILIDADES
// ============================================================

function formatarHabilidade(habilidade) {
  if (!habilidade) {
    return null;
  }

  const nome = habilidade.name || '';

  const descricao =
    habilidade.desc ||
    habilidade.description ||
    '';

  if (!nome) {
    return null;
  }

  if (!descricao) {
    return nome;
  }

  return `${nome}: ${descricao}`;
}


// ============================================================
// HABILIDADES ESPECIAIS
// ============================================================

function extrairHabilidades(monstro) {
  const habilidades = [];

  const fontes = [
    monstro.special_abilities,
    monstro.traits
  ];

  for (const lista of fontes) {
    if (!Array.isArray(lista)) {
      continue;
    }

    for (const habilidade of lista) {
      const resultado =
        formatarHabilidade(habilidade);

      if (resultado) {
        habilidades.push(resultado);
      }
    }
  }

  return habilidades;
}


// ============================================================
// AÇÕES
// ============================================================

function extrairAcoes(monstro) {
  const acoes = [];

  if (!Array.isArray(monstro.actions)) {
    return acoes;
  }

  for (const acao of monstro.actions) {
    const resultado =
      formatarHabilidade(acao);

    if (resultado) {
      acoes.push(resultado);
    }
  }

  return acoes;
}


// ============================================================
// AÇÕES LENDÁRIAS
// ============================================================

function possuiAcoesLendarias(monstro) {
  return (
    Array.isArray(monstro.legendary_actions) &&
    monstro.legendary_actions.length > 0
  );
}


// ============================================================
// VELOCIDADE
// ============================================================

function converterVelocidade(velocidade) {
  if (!velocidade) {
    return '';
  }

  if (typeof velocidade === 'string') {
    return velocidade;
  }

  if (typeof velocidade === 'object') {
    return Object.entries(velocidade)
      .map(([tipo, valor]) => {
        return `${tipo}: ${valor}`;
      })
      .join(', ');
  }

  return String(velocidade);
}


// ============================================================
// CONVERTE MONSTRO PARA O FORMATO DO SPARKNOT
// ============================================================

function converterMonstro(monstro) {
  const desafio =
    monstro.challenge_rating ??
    monstro.challenge_rating_decimal ??
    '';

  const resultado = {
    nome:
      monstro.name ||
      'Criatura desconhecida',

    categoria: 'monstro',

    tipo:
      converterTipo(monstro.type),

    tamanho:
      converterTamanho(monstro.size),

    alinhamento:
      monstro.alignment || '',

    ca:
      monstro.armor_class ?? 10,

    hp:
      monstro.hit_points ?? 1,

    velocidade:
      converterVelocidade(monstro.speed),

    desafio:
      converterDesafio(desafio),

    atributos:
      extrairAtributos(monstro),

    habilidades:
      extrairHabilidades(monstro),

    acoes:
      extrairAcoes(monstro),

    descricao:
      monstro.desc ||
      `Criatura do SRD 5.1: ${monstro.name || 'desconhecida'}.`
  };

  return resultado;
}


// ============================================================
// DECIDE A PASTA
// ============================================================

function escolherCategoria(monstroOriginal) {
  const desafio =
    monstroOriginal.challenge_rating ??
    monstroOriginal.challenge_rating_decimal ??
    '';

  const nd =
    valorNumericoDesafio(desafio);

  // Qualquer criatura com ações lendárias
  // vira automaticamente um boss.
  if (possuiAcoesLendarias(monstroOriginal)) {
    return 'boss';
  }

  // ND 5 ou maior
  if (nd >= 5) {
    return 'boss';
  }

  // Acima de ND 1 até abaixo de ND 5
  if (nd > 1) {
    return 'monstrosfortes';
  }

  // ND 0, 1/8, 1/4, 1/2 e 1
  return 'monstros';
}


// ============================================================
// SALVA MONSTRO
// ============================================================

function salvarMonstro(monstro, categoria) {
  const pastaDestino =
    pastas[categoria];

  if (!pastaDestino) {
    throw new Error(
      `Categoria inválida: ${categoria}`
    );
  }

  const nomeArquivo =
    `${normalizarNome(monstro.nome)}.json`;

  const caminho =
    path.join(
      pastaDestino,
      nomeArquivo
    );

  fs.writeFileSync(
    caminho,
    JSON.stringify(
      monstro,
      null,
      2
    ),
    'utf8'
  );

  return caminho;
}


// ============================================================
// BUSCA UMA PÁGINA
// ============================================================

async function buscarPagina(url) {
  console.log(
    `📡 Buscando: ${url}`
  );

  const resposta =
    await fetch(url);

  if (!resposta.ok) {
    throw new Error(
      `Erro HTTP ${resposta.status}: ${resposta.statusText}`
    );
  }

  return resposta.json();
}


// ============================================================
// BUSCA TODOS OS MONSTROS
// ============================================================

async function buscarTodosMonstros() {
  const monstros = [];

  let url =
    `${API}&limit=${LIMITE_POR_PAGINA}`;

  let pagina = 1;

  while (url) {
    console.log('');
    console.log(
      `📖 Página ${pagina}`
    );

    const dados =
      await buscarPagina(url);

    if (
      Array.isArray(
        dados.results
      )
    ) {
      monstros.push(
        ...dados.results
      );
    }

    url =
      dados.next || null;

    pagina++;
  }

  return monstros;
}


// ============================================================
// LIMPA OS MONSTROS IMPORTADOS ANTERIORMENTE
// ============================================================

function limparMonstrosImportados() {
  console.log('');
  console.log(
    '🧹 Limpando monstros importados anteriormente...'
  );

  for (
    const pasta of Object.values(pastas)
  ) {
    if (!fs.existsSync(pasta)) {
      continue;
    }

    const arquivos =
      fs.readdirSync(pasta);

    for (
      const arquivo of arquivos
    ) {
      if (
        arquivo.toLowerCase().endsWith('.json')
      ) {
        const caminho =
          path.join(
            pasta,
            arquivo
          );

        fs.unlinkSync(caminho);
      }
    }
  }
}


// ============================================================
// MAIN
// ============================================================

async function main() {
  console.log('');
  console.log(
    '=============================================='
  );
  console.log(
    '       IMPORTADOR DE MONSTROS - SPARKNOT'
  );
  console.log(
    '=============================================='
  );
  console.log('');

  garantirPastas();

  try {
    // ==========================================
    // BUSCA
    // ==========================================

    const monstros =
      await buscarTodosMonstros();

    console.log('');
    console.log(
      `📦 Criaturas recebidas: ${monstros.length}`
    );

    if (monstros.length === 0) {
      console.log('');
      console.log(
        '⚠️ Nenhuma criatura foi encontrada.'
      );

      return;
    }

    // ==========================================
    // LIMPA OS JSON ANTIGOS
    // ==========================================

    limparMonstrosImportados();

    // ==========================================
    // CONTADORES
    // ==========================================

    let quantidadeMonstros = 0;
    let quantidadeFortes = 0;
    let quantidadeBoss = 0;
    let erros = 0;

    // ==========================================
    // IMPORTAÇÃO
    // ==========================================

    for (
      const original of monstros
    ) {
      try {
        if (!original.name) {
          continue;
        }

        const monstro =
          converterMonstro(
            original
          );

        const categoria =
          escolherCategoria(
            original
          );

        const caminho =
          salvarMonstro(
            monstro,
            categoria
          );

        // ======================================
        // CONTADORES
        // ======================================

        if (
          categoria === 'monstros'
        ) {
          quantidadeMonstros++;
        }

        else if (
          categoria === 'monstrosfortes'
        ) {
          quantidadeFortes++;
        }

        else if (
          categoria === 'boss'
        ) {
          quantidadeBoss++;
        }

        // ======================================
        // LOG
        // ======================================

        console.log(
          `✅ [${categoria}] ${monstro.nome} | ND ${monstro.desafio}`
        );

      } catch (erro) {
        erros++;

        console.error(
          `❌ Erro ao importar criatura:`,
          erro.message
        );
      }
    }

    // ==========================================
    // RESULTADO
    // ==========================================

    console.log('');
    console.log(
      '=============================================='
    );
    console.log(
      '              IMPORTAÇÃO FINALIZADA'
    );
    console.log(
      '=============================================='
    );

    console.log(
      `🐺 Monstros:       ${quantidadeMonstros}`
    );

    console.log(
      `⚔️ Monstros fortes: ${quantidadeFortes}`
    );

    console.log(
      `👑 Bosses:         ${quantidadeBoss}`
    );

    console.log(
      `❌ Erros:          ${erros}`
    );

    console.log(
      `📦 Total:          ${
        quantidadeMonstros +
        quantidadeFortes +
        quantidadeBoss
      }`
    );

    console.log('');
    console.log(
      '📁 Destinos:'
    );

    console.log(
      `   → ${pastas.monstros}`
    );

    console.log(
      `   → ${pastas.monstrosfortes}`
    );

    console.log(
      `   → ${pastas.boss}`
    );

    console.log(
      '=============================================='
    );
    console.log('');

  } catch (erro) {
    console.error('');
    console.error(
      '❌ FALHA NO IMPORTADOR'
    );

    console.error(
      erro.message
    );

    console.error('');

    process.exitCode = 1;
  }
}


// ============================================================
// EXECUTA
// ============================================================

main();