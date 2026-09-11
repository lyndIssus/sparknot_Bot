const OpenAI = require('openai');
const fs = require('fs');
const path = require('path');

const {
  buscarCriatura,
  salvarCriatura
} = require('../../servicos/criaturas');

const musics = require('../../data/musics.json');
const history = require('../../data/history');

const {
  falar
} = require('../../servicos/narrador');

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

// ======================================================
// CONFIGURAÇÕES DE PERFORMANCE
// ======================================================

const LIMITE_HISTORICO = 12;

const cacheCriaturas = new Map();

let cacheNomesCriaturas = null;

// ======================================================
// NORMALIZAÇÃO
// ======================================================

function normalizarTexto(texto) {
  return String(texto || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

// ======================================================
// VERIFICAR TERMO EXATO
// ======================================================

function contemTermoExato(texto, termo) {
  const textoNormalizado = normalizarTexto(texto);
  const termoNormalizado = normalizarTexto(termo);

  if (!textoNormalizado || !termoNormalizado) {
    return false;
  }

  const escapado = termoNormalizado.replace(
    /[.*+?^${}()|[\]\\]/g,
    '\\$&'
  );

  const regex = new RegExp(
    `(^|[^a-z0-9])${escapado}([^a-z0-9]|$)`,
    'i'
  );

  return regex.test(textoNormalizado);
}

// ======================================================
// LIMPAR JSON
// ======================================================

function limparJSON(texto) {
  return String(texto || '')
    .replace(/^```json/i, '')
    .replace(/^```/, '')
    .replace(/```$/, '')
    .trim();
}

// ======================================================
// CARREGAR FICHAS DOS JOGADORES
// ======================================================

function carregarFichasJogadores(guildId) {
  const fichas = [];

  const pastaFichas = path.join(
    __dirname,
    '../../../data/fichas',
    guildId
  );

  if (!fs.existsSync(pastaFichas)) {
    return fichas;
  }

  let arquivos;

  try {
    arquivos = fs.readdirSync(pastaFichas);
  } catch (err) {
    console.error(
      '[NARRAR] Erro ao listar fichas:',
      err
    );

    return fichas;
  }

  for (const arquivo of arquivos) {
    if (!arquivo.endsWith('.json')) {
      continue;
    }

    try {
      const caminho = path.join(
        pastaFichas,
        arquivo
      );

      const ficha = JSON.parse(
        fs.readFileSync(
          caminho,
          'utf8'
        )
      );

      if (!ficha) {
        continue;
      }

      fichas.push({
        id: path.basename(
          arquivo,
          '.json'
        ),

        nome: ficha.nome || 'Sem nome',
        nivel: ficha.nivel || 1,
        classe: ficha.classe || '',
        raca: ficha.raca || '',
        antecedente: ficha.antecedente || '',
        alinhamento: ficha.alinhamento || '',

        hp: ficha.hp ?? 0,
        hpMax: ficha.hpMax ?? 0,

        classeArmadura:
          ficha.classeArmadura ?? 10,

        iniciativa:
          ficha.iniciativa ?? 0,

        velocidade:
          ficha.velocidade || '9m',

        dadoVida:
          ficha.dadoVida || '',

        atributos:
          ficha.atributos || {},

        pericias:
          ficha.pericias || {},

        salvaguardas:
          ficha.salvaguardas || {},

        habilidades:
          ficha.habilidades || [],

        descricao:
          ficha.descricao || '',

        personalidade:
          ficha.personalidade || ''
      });
    } catch (err) {
      console.error(
        `[NARRAR] Erro ao ler ficha ${arquivo}:`,
        err
      );
    }
  }

  return fichas;
}

// ======================================================
// ÍNDICE RÁPIDO DE CRIATURAS E NPCs
// ======================================================

function listarArquivosCriaturas(
  pasta,
  arquivos = []
) {
  if (!fs.existsSync(pasta)) {
    return arquivos;
  }

  let itens;

  try {
    itens = fs.readdirSync(
      pasta,
      {
        withFileTypes: true
      }
    );
  } catch (err) {
    console.error(
      '[NARRAR] Erro ao listar pasta de criaturas:',
      err
    );

    return arquivos;
  }

  for (const item of itens) {
    const caminho = path.join(
      pasta,
      item.name
    );

    if (item.isDirectory()) {
      listarArquivosCriaturas(
        caminho,
        arquivos
      );

      continue;
    }

    if (
      item.isFile() &&
      item.name.endsWith('.json')
    ) {
      arquivos.push(caminho);
    }
  }

  return arquivos;
}

function listarNomesCriaturas() {
  if (cacheNomesCriaturas) {
    return cacheNomesCriaturas;
  }

  const pastaCriaturas = path.join(
    __dirname,
    '../../../data/criaturas'
  );

  if (!fs.existsSync(pastaCriaturas)) {
    cacheNomesCriaturas = [];
    return cacheNomesCriaturas;
  }

  try {
    const arquivos =
      listarArquivosCriaturas(
        pastaCriaturas
      );

    cacheNomesCriaturas =
      arquivos.map(caminho => {
        const nomeArquivo =
          path.basename(
            caminho,
            '.json'
          );

        return {
          nomeArquivo,
          caminho
        };
      });

    return cacheNomesCriaturas;
  } catch (err) {
    console.error(
      '[NARRAR] Erro ao listar criaturas:',
      err
    );

    cacheNomesCriaturas = [];

    return cacheNomesCriaturas;
  }
}

// ======================================================
// CARREGAR UMA CRIATURA ESPECÍFICA
// ======================================================

function carregarCriaturaRapido(
  nomeArquivo,
  caminhoArquivo = null
) {
  const chave =
    normalizarTexto(
      nomeArquivo
    );

  if (cacheCriaturas.has(chave)) {
    return cacheCriaturas.get(chave);
  }

  let criatura = null;

  if (
    caminhoArquivo &&
    fs.existsSync(caminhoArquivo)
  ) {
    try {
      criatura = JSON.parse(
        fs.readFileSync(
          caminhoArquivo,
          'utf8'
        )
      );
    } catch (err) {
      console.error(
        `[NARRAR] Erro ao carregar criatura ${nomeArquivo}:`,
        err
      );
    }
  }

  if (!criatura) {
    try {
      criatura =
        buscarCriatura(
          nomeArquivo
        );
    } catch {
      criatura = null;
    }
  }

  if (criatura) {
    cacheCriaturas.set(
      chave,
      criatura
    );

    return criatura;
  }

  return null;
}

// ======================================================
// NPCs GENÉRICOS
// ======================================================

const aliasesNPC = {
  taverneiro: ['aldeao_comum'],
  taverneira: ['aldeao_comum'],

  estalajadeiro: ['aldeao_comum'],
  estalajadeira: ['aldeao_comum'],

  comerciante: ['aldeao_comum', 'nobre'],
  mercador: ['aldeao_comum', 'nobre'],
  mercadora: ['aldeao_comum', 'nobre'],

  vendedor: ['aldeao_comum'],
  vendedora: ['aldeao_comum'],

  aldeao: ['aldeao_comum'],
  campones: ['aldeao_comum'],
  camponesa: ['aldeao_comum'],

  morador: ['aldeao_comum'],
  moradora: ['aldeao_comum'],
  habitante: ['aldeao_comum'],

  cliente: ['aldeao_comum'],
  fregues: ['aldeao_comum'],
  freguesa: ['aldeao_comum'],

  guarda: ['guarda'],
  sentinela: ['guarda'],
  vigia: ['guarda'],

  cavaleiro: ['cavaleiro'],
  cavaleira: ['cavaleiro'],

  nobre: ['nobre'],

  sacerdote: ['sacerdote'],
  sacerdotisa: ['sacerdote'],
  padre: ['sacerdote'],

  bardo: ['bardo'],

  mago: ['mago'],
  maga: ['mago'],

  arquimago: ['arquimago'],

  assassino: ['assassino'],
  assassina: ['assassino'],

  bandido: ['bandido'],
  bandida: ['bandido'],

  cultista: ['cultista'],
  druida: ['druida'],

  gladiador: ['gladiador'],
  gladiadora: ['gladiador'],

  espiao: ['espiao'],

  ladrao: ['espiao', 'capanga'],
  ladra: ['espiao', 'capanga'],

  capanga: ['capanga'],

  batedor: ['batedor'],
  batedora: ['batedor'],

  veterano: ['veterano'],
  veterana: ['veterano'],

  guerreiro_tribal: ['guerreiro_tribal']
};

const marcadoresPessoa = [
  'homem',
  'mulher',
  'senhor',
  'senhora',
  'jovem',
  'velho',
  'velha',
  'crianca',
  'pessoa',
  'figura',
  'estranho',
  'estranha',
  'cliente',
  'viajante',
  'morador',
  'moradora',
  'habitante',
  'aldeao'
];

// ======================================================
// ENCONTRAR ARQUIVO EXATO
// ======================================================

function encontrarArquivoExato(
  nome,
  arquivos
) {
  const busca =
    normalizarTexto(nome)
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '');

  if (!busca) {
    return null;
  }

  for (const entrada of arquivos) {
    const nomeArquivo =
      normalizarTexto(
        entrada.nomeArquivo
      )
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '');

    if (
      nomeArquivo === busca
    ) {
      return entrada;
    }
  }

  return null;
}

// ======================================================
// VERIFICAR SE É NPC GENÉRICO
// ======================================================

function ehNPCGenerico(criatura) {
  if (!criatura) {
    return false;
  }

  const nome =
    normalizarTexto(
      criatura.nome
    )
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '');

  const nomesGenericos = new Set([
    'acolito',
    'aldeao_comum',
    'arquimago',
    'assassino',
    'bandido',
    'bardo',
    'berserker',
    'cultista',
    'druida',
    'gladiador',
    'guarda',
    'cavaleiro',
    'mago',
    'nobre',
    'sacerdote',
    'batedor',
    'espiao',
    'capanga',
    'guerreiro_tribal',
    'veterano'
  ]);

  return nomesGenericos.has(nome);
}

// ======================================================
// ENCONTRAR CRIATURAS / NPCs USADOS
// ======================================================

function encontrarCriaturasUsadas(
  action,
  mensagens
) {
  const nomes =
    listarNomesCriaturas();

  if (!nomes.length) {
    return [];
  }

  const textoAcao =
    normalizarTexto(action);

  const textoHistorico =
    normalizarTexto(
      mensagens
        .slice(-4)
        .join(' ')
    );

  const encontradas = [];

  function adicionar(
    entrada,
    origem
  ) {
    if (!entrada) {
      return;
    }

    if (
      encontradas.some(
        item =>
          item.entrada.caminho ===
          entrada.caminho
      )
    ) {
      return;
    }

    const criatura =
      carregarCriaturaRapido(
        entrada.nomeArquivo,
        entrada.caminho
      );

    if (!criatura) {
      return;
    }

    encontradas.push({
      entrada,
      origem,
      criatura
    });
  }

  // ====================================================
  // 1. CRIATURAS / NPCs EXATOS NA AÇÃO
  // ====================================================

  for (const entrada of nomes) {
    const nomeArquivo =
      entrada.nomeArquivo
        .replace(/_/g, ' ');

    if (
      nomeArquivo.length < 3
    ) {
      continue;
    }

    if (
      contemTermoExato(
        textoAcao,
        nomeArquivo
      )
    ) {
      adicionar(
        entrada,
        'ACAO'
      );
    }
  }

  // ====================================================
  // 2. CONTINUIDADE PELO HISTÓRICO
  // ====================================================

  for (const entrada of nomes) {
    const nomeArquivo =
      entrada.nomeArquivo
        .replace(/_/g, ' ');

    if (
      nomeArquivo.length < 3
    ) {
      continue;
    }

    if (
      contemTermoExato(
        textoHistorico,
        nomeArquivo
      )
    ) {
      adicionar(
        entrada,
        'HISTORICO'
      );
    }
  }

  // ====================================================
  // 3. NPC GENÉRICO POR FUNÇÃO
  // ====================================================

  const candidatosGenericos =
    new Set();

  for (
    const [termo, candidatos]
    of Object.entries(
      aliasesNPC
    )
  ) {
    if (
      contemTermoExato(
        textoAcao,
        termo
      )
    ) {
      for (
        const candidato
        of candidatos
      ) {
        candidatosGenericos.add(
          candidato
        );
      }
    }
  }

  // ====================================================
  // 4. PESSOA GENÉRICA
  // ====================================================

  const possuiPessoa =
    marcadoresPessoa.some(
      marcador =>
        contemTermoExato(
          textoAcao,
          marcador
        )
    );

  if (possuiPessoa) {
    candidatosGenericos.add(
      'aldeao_comum'
    );
  }

  // ====================================================
  // 5. CARREGAR FICHAS GENÉRICAS
  // ====================================================

  for (
    const candidato
    of candidatosGenericos
  ) {
    const entrada =
      encontrarArquivoExato(
        candidato,
        nomes
      );

    if (!entrada) {
      continue;
    }

    const existeEspecifica =
      encontradas.some(
        item =>
          item.origem === 'ACAO' &&
          !ehNPCGenerico(
            item.criatura
          )
      );

    if (
      existeEspecifica
    ) {
      continue;
    }

    adicionar(
      entrada,
      'NPC_GENERICO'
    );
  }

  return encontradas
    .slice(0, 8)
    .map(item => {
      const criatura =
        item.criatura;

      return {
        nome:
          criatura.nome,

        tipo:
          criatura.tipo,

        papel:
          criatura.papel || '',

        tamanho:
          criatura.tamanho,

        alinhamento:
          criatura.alinhamento,

        ca:
          criatura.ca,

        hp:
          criatura.hp,

        velocidade:
          criatura.velocidade,

        desafio:
          criatura.desafio,

        atributos:
          criatura.atributos,

        habilidades:
          criatura.habilidades,

        acoes:
          criatura.acoes,

        descricao:
          criatura.descricao,

        categoria:
          item.entrada.caminho
            .toLowerCase()
            .includes(
              `${path.sep}npcs${path.sep}`
            )
            ? 'NPC'
            : 'CRIATURA',

        fichaOrigem:
          item.origem ===
          'NPC_GENERICO'
            ? 'GENERICA'
            : 'ESPECIFICA'
      };
    });
}

// ======================================================
// TAGS DE CENÁRIO
// ======================================================

const tagsCenario = [
  'bar',
  'taverna',
  'taberna',
  'estalagem',
  'cidade',
  'aldeia',
  'vila',
  'castelo',
  'fortaleza',
  'torre',
  'palacio',
  'mansao',
  'mercado',
  'templo',
  'igreja',
  'catedral',
  'caverna',
  'masmorra',
  'subterraneo',
  'esgoto',
  'floresta',
  'bosque',
  'pantano',
  'deserto',
  'montanha',
  'campo',
  'praia',
  'porto',
  'doca',
  'navio',
  'estrada',
  'rua',
  'ruela',
  'ponte',
  'ruinas',
  'cemiterio',
  'prisao',
  'biblioteca',
  'laboratorio',
  'arena',
  'casa',
  'quarto',
  'corredor',
  'sala',
  'inferno'
];

// ======================================================
// TAGS DE ATMOSFERA
// ======================================================

const tagsAtmosfera = [
  'dia',
  'noite',
  'amanhecer',
  'entardecer',
  'madrugada',
  'chuva',
  'tempestade',
  'neblina',
  'calmo',
  'tenso',
  'sombrio',
  'misterioso',
  'epico',
  'melancolico',
  'perigoso',
  'solitario',
  'magico',
  'sagrado',
  'macabro',
  'festivo',
  'triste',
  'urgente',
  'estranho'
];

// ======================================================
// TAGS DE BATALHA
// ======================================================

const tagsBatalha = [
  'combate',
  'batalha',
  'luta',
  'guerra',
  'boss',
  'inimigo',
  'inimigos',
  'monstro',
  'monstros'
];

const tagsBatalhaForte = [
  'batalha',
  'combate',
  'guerra',
  'luta',
  'boss'
];

// ======================================================
// ALIASES DE TAGS
// ======================================================

const aliasesTags = {
  pub: 'bar',
  boteco: 'bar',
  barzinho: 'bar',

  taberna: 'taverna',
  estalagem: 'taverna',
  hospedaria: 'taverna',

  ruina: 'ruinas',
  pantano: 'pantano',
  nevoa: 'neblina',

  epico: 'epico',
  magico: 'magico',
  sombrio: 'sombrio'
};

// ======================================================
// PRIORIDADE DOS LOCAIS
// ======================================================

const prioridadeLocal = [
  'bar',
  'taverna',
  'estalagem',
  'quarto',
  'sala',
  'corredor',
  'biblioteca',
  'laboratorio',
  'masmorra',
  'caverna',
  'esgoto',
  'templo',
  'igreja',
  'catedral',
  'mercado',
  'castelo',
  'fortaleza',
  'torre',
  'mansao',
  'casa',
  'arena',
  'porto',
  'doca',
  'navio',
  'ponte',
  'ruela',
  'rua',
  'estrada',
  'cemiterio',
  'ruinas',
  'floresta',
  'bosque',
  'pantano',
  'deserto',
  'montanha',
  'praia',
  'campo',
  'aldeia',
  'vila',
  'cidade',
  'inferno'
];

// ======================================================
// NORMALIZAR TAG
// ======================================================

function normalizarTag(tag) {
  const normalizada =
    normalizarTexto(tag)
      .trim();

  if (!normalizada) {
    return null;
  }

  return (
    aliasesTags[normalizada] ||
    normalizada
  );
}

// ======================================================
// VERIFICAR TAG VÁLIDA
// ======================================================

function tagValida(tag) {
  const normalizada =
    normalizarTag(tag);

  if (!normalizada) {
    return false;
  }

  return (
    tagsCenario.includes(
      normalizada
    ) ||
    tagsAtmosfera.includes(
      normalizada
    ) ||
    tagsBatalha.includes(
      normalizada
    )
  );
}

// ======================================================
// DETECTAR LOCAL EXPLÍCITO NA AÇÃO
// ======================================================

function detectarLocalNaAcao(action) {
  const encontrados = [];

  for (const tag of tagsCenario) {
    if (
      contemTermoExato(
        action,
        tag
      )
    ) {
      encontrados.push(tag);
    }
  }

  for (
    const [alias, destino]
    of Object.entries(
      aliasesTags
    )
  ) {
    if (
      !tagsCenario.includes(
        alias
      ) &&
      contemTermoExato(
        action,
        alias
      )
    ) {
      encontrados.push(destino);
    }
  }

  const unicos =
    [...new Set(encontrados)];

  unicos.sort(
    (a, b) =>
      prioridadeLocal.indexOf(a) -
      prioridadeLocal.indexOf(b)
  );

  return unicos;
}

// ======================================================
// LIMPAR TAGS DA IA
// ======================================================

function limparTags(
  tags,
  action = ''
) {
  if (!Array.isArray(tags)) {
    tags = [];
  }

  const resultado = [];

  function adicionar(tag) {
    const normalizada =
      normalizarTag(tag);

    if (!normalizada) {
      return;
    }

    if (
      !tagValida(
        normalizada
      )
    ) {
      return;
    }

    if (
      resultado.includes(
        normalizada
      )
    ) {
      return;
    }

    resultado.push(
      normalizada
    );
  }

  // Tags vindas da IA.
  for (const tag of tags) {
    adicionar(tag);
  }

  // ====================================================
  // LOCAL INFORMADO PELO PRÓPRIO JOGADOR
  // ====================================================

  const locaisDaAcao =
    detectarLocalNaAcao(
      action
    );

  // Se o jogador informou um local específico,
  // ele tem prioridade sobre o que a IA inventou.
  if (
    locaisDaAcao.length
  ) {
    const localDaAcao =
      locaisDaAcao[0];

    const semLocais =
      resultado.filter(
        tag =>
          !tagsCenario.includes(
            tag
          )
      );

    resultado.length = 0;

    resultado.push(
      localDaAcao
    );

    for (const tag of semLocais) {
      if (
        resultado.length >= 5
      ) {
        break;
      }

      resultado.push(tag);
    }

    return resultado;
  }

  // ====================================================
  // PRIORIDADE DO LOCAL RETORNADO PELA IA
  // ====================================================

  const locais =
    resultado.filter(
      tag =>
        tagsCenario.includes(
          tag
        )
    );

  if (locais.length > 1) {
    locais.sort(
      (a, b) =>
        prioridadeLocal.indexOf(a) -
        prioridadeLocal.indexOf(b)
    );

    const localPrincipal =
      locais[0];

    return [
      localPrincipal,
      ...resultado.filter(
        tag =>
          !tagsCenario.includes(
            tag
          )
      )
    ].slice(0, 5);
  }

  return resultado.slice(0, 5);
}

// ======================================================
// DETECTAR BATALHA
// ======================================================

function detectarBatalha(
  action,
  tags = []
) {
  for (const tag of tags) {
    const normalizada =
      normalizarTag(tag);

    if (
      tagsBatalha.includes(
        normalizada
      )
    ) {
      return true;
    }
  }

  for (
    const batalhaTag
    of tagsBatalha
  ) {
    if (
      contemTermoExato(
        action,
        batalhaTag
      )
    ) {
      return true;
    }
  }

  return false;
}

// ======================================================
// FALLBACKS DE LOCAL
// ======================================================
//
// IMPORTANTE:
//
// O fallback NÃO é usado como pontuação genérica.
//
// Ele só é considerado se a música possuir exatamente
// a tag de fallback.
//
// ======================================================

const fallbacksLocal = {
  bar: ['taverna', 'estalagem'],
  taverna: ['estalagem'],
  estalagem: ['taverna']
};

// ======================================================
// PROCURAR MÚSICA
// ======================================================

function procurarMusica(
  tags,
  action,
  batalhaAtiva = false
) {
  const tagsNormalizadas =
    limparTags(
      tags,
      action
    );

  const emBatalha =
    batalhaAtiva ||
    detectarBatalha(
      action,
      tagsNormalizadas
    );

  const locais =
    tagsNormalizadas.filter(
      tag =>
        tagsCenario.includes(
          tag
        )
    );

  const localPrincipal =
    locais[0] || null;

  const atmosferas =
    tagsNormalizadas.filter(
      tag =>
        tagsAtmosfera.includes(
          tag
        )
    );

  const candidatosFallback =
    localPrincipal
      ? (
          fallbacksLocal[
            localPrincipal
          ] || []
        )
      : [];

  let bestMusic = null;
  let bestScore = -Infinity;

  for (
    const music
    of musics
  ) {
    if (
      !music ||
      !music.url ||
      !Array.isArray(
        music.tags
      )
    ) {
      continue;
    }

    const musicTags =
      music.tags
        .map(tag =>
          normalizarTexto(
            tag
          ).trim()
        )
        .filter(Boolean);

    if (!musicTags.length) {
      continue;
    }

    let score = 0;

    const possuiTagBatalha =
      musicTags.some(
        tag =>
          tagsBatalha.includes(
            tag
          )
      );

    // ==================================================
    // BATALHA
    // ==================================================

    if (emBatalha) {
      if (
        possuiTagBatalha
      ) {
        score += 150;

        for (
          const tag
          of tagsBatalhaForte
        ) {
          if (
            musicTags.includes(
              tag
            )
          ) {
            score += 30;
          }
        }
      } else {
        score -= 100;
      }
    } else {
      if (
        possuiTagBatalha
      ) {
        score -= 80;
      }
    }

    // ==================================================
    // LOCAL PRINCIPAL
    // ==================================================

    if (localPrincipal) {
      // Correspondência EXATA do local.
      if (
        musicTags.includes(
          localPrincipal
        )
      ) {
        score += 200;
      }

      // Fallback explícito.
      for (
        const fallback
        of candidatosFallback
      ) {
        if (
          musicTags.includes(
            fallback
          )
        ) {
          score += 100;
        }
      }

      // ==================================================
      // LOCAL ESPECÍFICO NÃO PODE SER SUBSTITUÍDO
      // POR CIDADE
      // ==================================================

      const locaisGenericos = [
        'cidade',
        'aldeia',
        'vila',
        'campo'
      ];

      if (
        localPrincipal !== 'cidade' &&
        musicTags.some(
          tag =>
            locaisGenericos.includes(
              tag
            )
        ) &&
        !musicTags.includes(
          localPrincipal
        ) &&
        !candidatosFallback.some(
          fallback =>
            musicTags.includes(
              fallback
            )
        )
      ) {
        score -= 150;
      }
    }

    // ==================================================
    // OUTRAS TAGS DE CENÁRIO
    // ==================================================

    for (const local of locais) {
      if (
        local ===
        localPrincipal
      ) {
        continue;
      }

      if (
        musicTags.includes(
          local
        )
      ) {
        score += 10;
      }
    }

    // ==================================================
    // ATMOSFERA
    // ==================================================

    for (
      const atmosfera
      of atmosferas
    ) {
      if (
        musicTags.includes(
          atmosfera
        )
      ) {
        score += 15;
      }
    }

    // ==================================================
    // EVITAR TAGS GENÉRICAS
    // ==================================================

    if (
      musicTags.includes(
        'ambiente'
      )
    ) {
      score -= 3;
    }

    // ==================================================
    // IMPORTANTE:
    // SE EXISTE LOCAL PRINCIPAL, UMA MÚSICA SEM
    // LOCAL/FALLBACK NÃO PODE GANHAR SÓ POR ATMOSFERA.
    // ==================================================

    if (
      localPrincipal &&
      !musicTags.includes(
        localPrincipal
      ) &&
      !candidatosFallback.some(
        fallback =>
          musicTags.includes(
            fallback
          )
      )
    ) {
      score -= 80;
    }

    if (
      score > bestScore
    ) {
      bestScore = score;
      bestMusic = music;
    }
  }

  return {
    music:
      bestMusic,

    score:
      bestScore,

    batalha:
      emBatalha,

    tags:
      tagsNormalizadas,

    local:
      localPrincipal
  };
}

// ======================================================
// SALVAR NOVA CRIATURA
// ======================================================

function salvarNovaCriatura(
  dados
) {
  if (
    !dados ||
    !dados.nome
  ) {
    return null;
  }

  const criatura = {
    nome:
      dados.nome,

    tipo:
      dados.tipo ||
      'Criatura',

    papel:
      dados.papel ||
      '',

    tamanho:
      dados.tamanho ||
      'Médio',

    alinhamento:
      dados.alinhamento ||
      'Neutro',

    ca:
      Number(dados.ca) ||
      10,

    hp:
      Number(dados.hp) ||
      1,

    velocidade:
      dados.velocidade ||
      '9m',

    desafio:
      dados.desafio ||
      '—',

    atributos:
      dados.atributos || {
        for: 10,
        des: 10,
        con: 10,
        int: 10,
        sab: 10,
        car: 10
      },

    habilidades:
      Array.isArray(
        dados.habilidades
      )
        ? dados.habilidades
        : [],

    acoes:
      Array.isArray(
        dados.acoes
      )
        ? dados.acoes
        : [],

    descricao:
      dados.descricao ||
      ''
  };

  try {
    salvarCriatura(
      criatura
    );

    cacheCriaturas.set(
      normalizarTexto(
        criatura.nome
      ),
      criatura
    );

    cacheNomesCriaturas = null;

    return criatura;
  } catch (err) {
    console.error(
      '[NARRAR] Erro ao salvar nova criatura:',
      err
    );

    return null;
  }
}

// ======================================================
// GARANTIR CAMPANHA
// ======================================================

function garantirCampanha(
  guildId
) {
  if (
    !history.has(
      guildId
    )
  ) {
    history.set(
      guildId,
      {
        mensagens: [],
        cenarioAtual: null,
        musicaAtual: null,
        missaoAtual: null,
        batalhaAtual: false
      }
    );
  }

  let campanha =
    history.get(
      guildId
    );

  if (
    Array.isArray(
      campanha
    )
  ) {
    campanha = {
      mensagens:
        campanha,

      cenarioAtual:
        null,

      musicaAtual:
        null,

      missaoAtual:
        null,

      batalhaAtual:
        false
    };

    history.set(
      guildId,
      campanha
    );
  }

  if (
    !Array.isArray(
      campanha.mensagens
    )
  ) {
    campanha.mensagens = [];
  }

  if (
    typeof campanha.batalhaAtual !==
    'boolean'
  ) {
    campanha.batalhaAtual =
      false;
  }

  return campanha;
}

// ======================================================
// EXECUTE
// ======================================================

module.exports = {
  name: [
    'narrar',
    'nar',
    'narra'
  ],

  async execute(
    msg,
    args
  ) {
    const inicio =
      Date.now();

    const action =
      args
        .join(' ')
        .trim();

    if (!action) {
      return msg.reply(
        'Use: !narrar ação'
      );
    }

    const guildId =
      msg.guild.id;

    const campanha =
      garantirCampanha(
        guildId
      );

    let thinking;

    try {
      thinking =
        await msg.reply(
          '🎙️ Narrando...'
        );
    } catch (err) {
      console.error(
        '[NARRAR] Erro ao responder:',
        err
      );

      return;
    }

    try {
      // ==================================================
      // CARREGAMENTO LOCAL
      // ==================================================

      const inicioDados =
        Date.now();

      const fichas =
        carregarFichasJogadores(
          guildId
        );

      const criaturasUsadas =
        encontrarCriaturasUsadas(
          action,
          campanha.mensagens
        );

      console.log(
        `[NARRAR] Dados locais: ${Date.now() - inicioDados}ms`
      );

      console.log(
        `[NARRAR] Fichas: ${fichas.length} | ` +
        `Criaturas/NPCs carregados: ${criaturasUsadas.length}`
      );

      if (
        criaturasUsadas.length
      ) {
        console.log(
          '[NARRAR] Criaturas/NPCs:',
          criaturasUsadas.map(
            criatura =>
              `${criatura.nome} (${criatura.categoria}) [${criatura.fichaOrigem}]`
          )
        );
      }

      // ==================================================
      // HISTÓRICO
      // ==================================================

      const historico =
        campanha.mensagens
          .slice(-LIMITE_HISTORICO)
          .join('\n');

      // ==================================================
      // PROMPT
      // ==================================================

      const prompt = `Você é o MESTRE NARRADOR de uma campanha de RPG de fantasia.

Sua função é narrar o resultado das ações dos jogadores de maneira cinematográfica, natural, coerente e imersiva.

==================================================
AÇÃO DO JOGADOR
==================================================

${action}

==================================================
HISTÓRICO RECENTE
==================================================

${historico || 'Nenhum histórico anterior.'}

==================================================
MISSÃO ATUAL
==================================================

${campanha.missaoAtual || 'Nenhuma missão registrada.'}

==================================================
CENÁRIO ATUAL
==================================================

${campanha.cenarioAtual || 'Não definido.'}

==================================================
BATALHA ATUAL
==================================================

${campanha.batalhaAtual ? 'SIM' : 'NÃO'}

==================================================
FICHAS DOS JOGADORES
==================================================

${JSON.stringify(
  fichas,
  null,
  2
)}

==================================================
CRIATURAS E NPCs DISPONÍVEIS
==================================================

${JSON.stringify(
  criaturasUsadas,
  null,
  2
)}

==================================================
REGRAS GERAIS
==================================================

- Não controle as decisões dos jogadores.
- Não invente ações para os personagens dos jogadores.
- Não invente personagens jogadores.
- Respeite as fichas fornecidas.
- Respeite a continuidade da campanha.
- Ações possuem consequências.
- Não peça teste para ações triviais.
- Peça teste somente quando houver chance real de falha.
- Não altere HP, atributos ou capacidades dos jogadores sem consequência narrativa apropriada.
- Não transforme automaticamente uma criatura em inimiga.
- Não transforme automaticamente um NPC em aliado.
- Não transforme automaticamente uma cena em combate.
- Não fale como IA.
- Não explique suas regras internas.

==================================================
NÃO DÊ DICAS AO JOGADOR
==================================================

Você NÃO é um conselheiro.

Você é o narrador.

Não diga ao jogador o que ele deve fazer.
Não ofereça opções.
Não sugira ações.
Não explique qual seria a melhor decisão.

Nunca escreva:

"Você pode..."
"Você poderia..."
"Talvez seja melhor..."
"Seria uma boa ideia..."
"Se quiser..."
"Uma opção seria..."
"Você deveria..."
"O ideal seria..."
"Vale a pena..."
"Talvez vocês devam..."
"Vocês podem tentar..."

Também NÃO termine perguntando o que o jogador fará.

A criatividade deve vir dos detalhes apresentados, não de instruções.

==================================================
DETALHES ÚTEIS
==================================================

Forneça normalmente de 2 a 4 detalhes concretos que ajudem a imaginar e explorar a cena.

Podem ser portas, janelas, escadas, corredores, saídas, objetos, pistas visuais, marcas, pegadas, iluminação, terreno, cobertura, distância aproximada, sons, cheiros, comportamento de NPCs, objetos carregados, armas visíveis, conversas parcialmente audíveis ou mudanças no ambiente.

Escolha somente os detalhes relevantes para a situação.

Não transforme cada detalhe em uma pista secreta.

==================================================
QUANTIDADE DE DESCRIÇÃO
==================================================

Normalmente escreva 1 ou 2 parágrafos.

Evite paredes enormes de texto.

Evite repetir informações já conhecidas.

A descrição deve avançar a cena.

==================================================
NPCs
==================================================

NPCs não são automaticamente bons ou maus.

Eles podem ser amigáveis, neutros, desconfiados, assustados, curiosos, gananciosos, manipuladores, cruéis, corruptos, perigosos, secretamente hostis ou secretamente aliados.

Um NPC pode mentir, esconder informações, manipular, negociar, ajudar ou trair.

Não revele automaticamente suas verdadeiras intenções.

Não transforme todo NPC suspeito em vilão.

==================================================
FICHAS DE NPC
==================================================

Se existir uma ficha específica para determinado NPC, use essa ficha.

Uma ficha específica representa aquele indivíduo.

Não confunda dois NPCs diferentes.

Se existirem dois indivíduos com o mesmo nome em locais diferentes, trate-os como pessoas diferentes, a menos que a história estabeleça claramente que são a mesma pessoa.

NPC genérico não é uma pessoa única.

Se não existir ficha específica, use a ficha genérica correspondente ao papel quando houver.

A ficha fornece características mecânicas.

A personalidade e o comportamento dependem do indivíduo e da situação.

==================================================
CRIATURAS
==================================================

Uma criatura possuir uma ficha não significa automaticamente que seja inimiga.

Uma criatura pode ser hostil, neutra, amigável, assustada, curiosa, cooperativa, aliada, manipuladora ou negociadora.

Não transforme automaticamente uma criatura em combate.

==================================================
INFORMAÇÕES SECRETAS
==================================================

Diferencie:

1. O que o jogador sabe.
2. O que o personagem sabe.
3. O que o NPC sabe.
4. O que existe secretamente na história.

Não revele informações secretas apenas porque o narrador sabe.

Não revele automaticamente intenções ocultas, segredos, identidades verdadeiras, alianças secretas ou traições futuras.

==================================================
TESTES
==================================================

Quando existir risco real de falha:

[TESTE]

Nome - Tipo do teste - CD

Não diga o resultado antes do teste.

Não peça teste para ações triviais.

==================================================
TAGS DE MÚSICA
==================================================

As tags NÃO são texto livre.

Use SOMENTE estas tags.

CENÁRIO:

${JSON.stringify(tagsCenario)}

ATMOSFERA:

${JSON.stringify(tagsAtmosfera)}

BATALHA:

${JSON.stringify(tagsBatalha)}

REGRAS:

1. Gere de 1 a 5 tags.
2. A primeira tag deve ser o local mais específico.
3. "bar" significa exatamente BAR.
4. NÃO use "barulho" para representar bar.
5. NÃO invente tags.
6. NÃO use palavras fora das listas.
7. Não use "cidade" quando existir um local específico.

Exemplo:

Se estiver dentro de um bar:

[TAGS]

bar, noite, tenso

Não:

cidade, barulho, pessoas

Se estiver em uma taverna:

[TAGS]

taverna, noite

==================================================
COMBATE
==================================================

Quando houver combate real, inclua uma tag de batalha.

==================================================
FORMATO DA RESPOSTA
==================================================

Responda exatamente:

[TAGS]

tag1, tag2, tag3

[NARRAÇÃO]

Texto da narração.

Se houver teste:

[TESTE]

Nome - Tipo do teste - CD

Se houver uma criatura ORIGINAL que realmente precise de ficha:

[NOVA_CRIATURA]

JSON válido.

==================================================
NOVA CRIATURA
==================================================

Somente crie [NOVA_CRIATURA] se for necessário criar uma criatura ou NPC original que ainda não exista na base.

==================================================
REGRA FINAL
==================================================

Narre o resultado da ação.

Descreva o mundo.

Forneça detalhes úteis.

Não dê dicas.

Não diga o que o jogador deve fazer.

Não ofereça opções.

Não termine perguntando o que ele fará.

Deixe o jogador decidir a próxima ação.

AÇÃO DO JOGADOR:

${action}`.trim();

      // ==================================================
      // OPENAI
      // ==================================================

      const inicioIA =
        Date.now();

      const response =
        await client.responses.create({
          model: 'gpt-5-mini',
          input: prompt
        });

      console.log(
        `[NARRAR] IA: ${Date.now() - inicioIA}ms`
      );

      let text =
        (
          response.output_text ||
          ''
        ).trim();

      if (!text) {
        throw new Error(
          'A IA retornou uma resposta vazia.'
        );
      }

      // ==================================================
      // TAGS
      // ==================================================

      const tagsMatch =
        text.match(
          /\[TAGS\]([\s\S]*?)(?=\[NARRAÇÃO\])/i
        );

      let tags =
        tagsMatch
          ? tagsMatch[1]
              .split(',')
              .map(tag =>
                normalizarTag(
                  tag.trim()
                )
              )
              .filter(Boolean)
          : [];

      tags =
        limparTags(
          tags,
          action
        );

      // ==================================================
      // NARRAÇÃO
      // ==================================================

      const narrationMatch =
        text.match(
          /\[NARRAÇÃO\]([\s\S]*?)(?=\[TESTE\]|\[NOVA_CRIATURA\]|$)/i
        );

      let narration =
        narrationMatch
          ? narrationMatch[1].trim()
          : text;

      narration =
        narration
          .replace(
            /\s*(O que você faz\?|O que pretende fazer\?|O que vocês fazem\?)\s*$/i,
            ''
          )
          .trim();

      // ==================================================
      // TESTE
      // ==================================================

      const testeMatch =
        text.match(
          /\[TESTE\]([\s\S]*?)(?=\[NOVA_CRIATURA\]|$)/i
        );

      const teste =
        testeMatch
          ? testeMatch[1].trim()
          : '';

      // ==================================================
      // NOVA CRIATURA
      // ==================================================

      const criaturaMatch =
        text.match(
          /\[NOVA_CRIATURA\]\s*([\s\S]*)/i
        );

      if (
        criaturaMatch
      ) {
        try {
          const jsonTexto =
            limparJSON(
              criaturaMatch[1]
            );

          const dados =
            JSON.parse(
              jsonTexto
            );

          const novaCriatura =
            salvarNovaCriatura(
              dados
            );

          if (
            novaCriatura
          ) {
            console.log(
              '[NOVA CRIATURA]',
              novaCriatura.nome
            );
          }
        } catch (err) {
          console.error(
            '[NARRAR] Erro ao criar criatura:',
            err
          );
        }
      }

      // ==================================================
      // HISTÓRICO
      // ==================================================

      campanha.mensagens.push(
        `[PLAYER] ${action}`
      );

      campanha.mensagens.push(
        `[NARRACAO] ${narration}`
      );

      if (teste) {
        campanha.mensagens.push(
          `[TESTE] ${teste}`
        );
      }

      while (
        campanha.mensagens.length >
        LIMITE_HISTORICO
      ) {
        campanha.mensagens.shift();
      }

      // ==================================================
      // BATALHA
      // ==================================================

      const batalha =
        detectarBatalha(
          action,
          tags
        );

      // ==================================================
      // CENÁRIO
      // ==================================================

      const novoCenario =
        tags.find(
          tag =>
            tagsCenario.includes(
              tag
            )
        ) || null;

      const mudouCenario =
        !!(
          novoCenario &&
          novoCenario !==
            campanha.cenarioAtual
        );

      const mudouBatalha =
        batalha !==
        campanha.batalhaAtual;

      campanha.batalhaAtual =
        batalha;

      if (
        novoCenario
      ) {
        campanha.cenarioAtual =
          novoCenario;
      }

      // ==================================================
      // MOSTRAR NARRAÇÃO
      // ==================================================

      let respostaDiscord =
        narration;

      if (teste) {
        respostaDiscord +=
          `\n\n**🎲 TESTE**\n${teste}`;
      }

      await thinking.edit(
        respostaDiscord
      );

      // ==================================================
      // SALVAR HISTÓRICO
      // ==================================================

      history.set(
        guildId,
        campanha
      );

      // ==================================================
      // MÚSICA
      // ==================================================

      const primeiraMusica =
        !campanha.musicaAtual;

      const contextoMudou =
        primeiraMusica ||
        mudouCenario ||
        mudouBatalha;

      if (
        contextoMudou
      ) {
        const resultado =
          procurarMusica(
            tags,
            action,
            batalha
          );

        const bestMusic =
          resultado.music;

        const bestScore =
          resultado.score;

        console.log(
          '[TAGS]',
          resultado.tags
        );

        console.log(
          '[CENARIO]',
          resultado.local
        );

        console.log(
          '[BATALHA]',
          resultado.batalha
        );

        console.log(
          '[MUSICA SCORE]',
          bestScore
        );

        if (
          bestMusic
        ) {
          console.log(
            '[MUSICA]',
            bestMusic.title
          );

          console.log(
            '[MUSICA TAGS]',
            bestMusic.tags
          );
        }

        if (
          bestMusic &&
          bestScore > 0 &&
          bestMusic.url !==
            campanha.musicaAtual
        ) {
          try {
            const tocar =
              require('../musica/tocar');

            if (
              primeiraMusica
            ) {
              await tocar.execute(
                msg,
                [
                  bestMusic.url
                ]
              );
            } else if (
              typeof tocar.trocarAgora ===
              'function'
            ) {
              await tocar.trocarAgora(
                msg,
                bestMusic.url
              );
            } else {
              await tocar.execute(
                msg,
                [
                  bestMusic.url
                ]
              );
            }

            campanha.musicaAtual =
              bestMusic.url;

            history.set(
              guildId,
              campanha
            );
          } catch (musicError) {
            console.error(
              '[NARRAR] Erro ao tocar música:',
              musicError
            );
          }
        }
      }

      // ==================================================
      // VOZ
      // ==================================================

      const inicioVoz =
        Date.now();

      try {
        await falar(
          guildId,
          narration
        );

        console.log(
          `[NARRAR] TTS: ${Date.now() - inicioVoz}ms`
        );
      } catch (voiceError) {
        console.error(
          '[NARRAR] Erro ao narrar em voz:',
          voiceError
        );
      }

      // ==================================================
      // TEMPO TOTAL
      // ==================================================

      console.log(
        `[NARRAR] TEMPO TOTAL: ${Date.now() - inicio}ms`
      );

    } catch (err) {
      console.error(
        '[NARRAR] Erro:',
        err
      );

      try {
        await thinking.edit(
          'Erro ao narrar.'
        );
      } catch {
        await msg.reply(
          'Erro ao narrar.'
        );
      }
    }
  }
};