const fs = require('fs');
const path = require('path');
const pkg = require('../package.json');

const versionData = {
  version: pkg.version || '1.0.0',
  buildTime: Date.now(),
  app: 'Nesse Horário',
  name: pkg.name || 'nesse-horario-frontend',
  description: 'PWA Offline-First de Agendamentos, Pacotes e Lembretes WhatsApp Anti-Ban'
};

const targetPath = path.join(__dirname, '..', 'public', 'version.json');
fs.writeFileSync(targetPath, JSON.stringify(versionData, null, 2));
console.log('🗓️ [PWA] public/version.json gerado com sucesso. buildTime:', versionData.buildTime);
