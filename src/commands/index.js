const fs = require('fs');
const path = require('path');

const commands = new Map();

const folders = fs.readdirSync(__dirname);

for (const folder of folders) {
  const folderPath = path.join(__dirname, folder);

  if (!fs.lstatSync(folderPath).isDirectory()) continue;

  const files = fs.readdirSync(folderPath).filter(f => f.endsWith('.js'));

  for (const file of files) {
    const command = require(path.join(folderPath, file));
    commands.set(command.name, command);
  }
}

module.exports = commands;