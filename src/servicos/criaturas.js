
const fs = require('fs');
const path = require('path');

const pastaBase = path.join(
  __dirname,
  '..',
  '..',
  'data',
  'criaturas'
);

function garantirPasta() {

  if (!fs.existsSync(pastaBase)) {
    fs.mkdirSync(
      pastaBase,
      { recursive: true }
    );
  }

  return pastaBase;
}

function normalizarNome(nome) {

  return nome
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

function caminhoCriatura(nome) {

  return path.join(
    garantirPasta(),
    `${normalizarNome(nome)}.json`
  );
}

function salvarCriatura(criatura) {

  const caminho = caminhoCriatura(
    criatura.nome
  );

  fs.writeFileSync(
    caminho,
    JSON.stringify(criatura, null, 2)
  );

  return criatura;
}

function buscarCriatura(nome) {

  const arquivos = fs.readdirSync(
    garantirPasta()
  );

  const busca = normalizarNome(nome);

  const arquivo = arquivos.find(
    arquivo => {
      const nomeArquivo =
        path.basename(
          arquivo,
          '.json'
        );

      return nomeArquivo === busca;
    }
  );

  if (!arquivo) {
    return null;
  }

  try {

    return JSON.parse(
      fs.readFileSync(
        path.join(pastaBase, arquivo),
        'utf8'
      )
    );

  } catch {

    return null;
  }
}

function pesquisarCriaturas(nome) {

  const arquivos = fs.readdirSync(
    garantirPasta()
  );

  const busca = normalizarNome(nome);

  return arquivos
    .filter(arquivo => {
      const nomeArquivo =
        path.basename(
          arquivo,
          '.json'
        );

      return nomeArquivo.includes(busca);
    })
    .map(arquivo => {

      try {

        return JSON.parse(
          fs.readFileSync(
            path.join(
              pastaBase,
              arquivo
            ),
            'utf8'
          )
        );

      } catch {

        return null;
      }
    })
    .filter(Boolean);
}

function listarCriaturas() {

  const arquivos = fs.readdirSync(
    garantirPasta()
  );

  return arquivos
    .filter(arquivo =>
      arquivo.endsWith('.json')
    )
    .map(arquivo => {

      try {

        return JSON.parse(
          fs.readFileSync(
            path.join(
              pastaBase,
              arquivo
            ),
            'utf8'
          )
        );

      } catch {

        return null;
      }
    })
    .filter(Boolean);
}

function apagarCriatura(nome) {

  const caminho = caminhoCriatura(nome);

  if (!fs.existsSync(caminho)) {
    return false;
  }

  fs.unlinkSync(caminho);

  return true;
}

module.exports = {
  salvarCriatura,
  buscarCriatura,
  pesquisarCriaturas,
  listarCriaturas,
  apagarCriatura
};