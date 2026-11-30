// Zdjęcia z formularzy: linki z Discorda po czasie wygasają, więc bot pobiera pliki
// i wysyła je jeszcze raz razem z wiadomością (produkt, dowody) – wtedy zostają na zawsze.
const { AttachmentBuilder } = require('./lib');

// pliki wgrane w formularzu (FileUpload)
function przeslane(i, id) {
  try {
    return [...(i.fields.getUploadedFiles(id)?.values() || [])];
  } catch {
    return [];
  }
}

// limit wysyłki na serwerze (bez boosta 10 MB, poziom 2 – 50 MB, poziom 3 – 100 MB)
const limitUploadu = (guild) => ({ 2: 50, 3: 100 }[guild?.premiumTier] || 10) * 1024 * 1024 - 300 * 1024;

const EXT = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif' };

// → { files: [AttachmentBuilder], pominiete: liczba }
async function pobierzZdjecia(atts, prefix, guild) {
  const max = limitUploadu(guild);
  const files = [];
  let razem = 0;
  let pominiete = 0;
  for (const a of atts) {
    const type = String(a.contentType || '').split(';')[0];
    const ext = EXT[type] || (/\.(png|jpe?g|webp|gif)$/i.exec(a.name || '')?.[1] || '').toLowerCase().replace('jpeg', 'jpg');
    if (!ext) {
      pominiete += 1;
      continue;
    }
    try {
      const r = await fetch(a.url, { signal: AbortSignal.timeout(20000) });
      if (!r.ok) throw new Error(String(r.status));
      const buf = Buffer.from(await r.arrayBuffer());
      if (razem + buf.length > max) {
        pominiete += 1;
        continue;
      }
      razem += buf.length;
      files.push(new AttachmentBuilder(buf, { name: `${prefix}-${files.length + 1}.${ext}` }));
    } catch {
      pominiete += 1;
    }
  }
  return { files, pominiete };
}

// świeże linki do zdjęć z wiadomości (np. do podglądu produktu)
async function linkiZWiadomosci(client, channelId, messageId) {
  const ch = await client.channels.fetch(channelId).catch(() => null);
  const msg = ch && (await ch.messages.fetch(messageId).catch(() => null));
  return msg ? [...msg.attachments.values()].filter((a) => /^image\//.test(a.contentType || 'image/')).map((a) => a.url) : [];
}

module.exports = { przeslane, pobierzZdjecia, linkiZWiadomosci, limitUploadu };
