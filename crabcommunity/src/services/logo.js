// 🦀 CrabCommunity︲avatar bota: logo/logo-animowane-lekkie.gif (albo logo.png) ustawia się samo (raz na każdą nową wersję pliku – Discord pozwala na to tylko co jakiś czas)
const fs = require('fs');
const path = require('path');
const { createHash } = require('crypto');
const config = require('../config.js');
const state = require('../state.js');

const PLIK = ['logo-animowane-lekkie.gif', 'logo.png'].map((n) => path.join(__dirname, '..', '..', 'logo', n)).find((p) => fs.existsSync(p));

async function ustaw(guild) {
  if (!config.autoAvatar || !PLIK) return false;
  const dane = fs.readFileSync(PLIK);
  const odcisk = createHash('sha1').update(dane).digest('hex').slice(0, 12);
  if (state.get(guild.id).settings.avatar === odcisk) return false;
  try {
    await guild.client.user.setAvatar(dane);
  } catch (e) {
    console.error(`⚠️ Avatar bota: ${e.message} – wgraj logo/${path.basename(PLIK)} w Developer Portal (Bot → Icon) albo spróbuję przy następnym starcie.`);
    return false;
  }
  await state.ustaw(guild.id, 'settings', 'avatar', odcisk);
  console.log(`✅ Bot ma nowy avatar (logo/${path.basename(PLIK)})`);
  return true;
}

module.exports = { ustaw };
