// FluxCode – obrazki w przeglądarce: zmniejszanie przed wysyłką (emotki, avatar, okładki portfolio)

const TYPY = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];

const czytaj = (plik) =>
  new Promise((ok, nie) => {
    const r = new FileReader();
    r.onload = () => ok(r.result);
    r.onerror = () => nie(new Error('Nie udało się odczytać pliku.'));
    r.readAsDataURL(plik);
  });

async function bitmapa(plik) {
  try {
    return await createImageBitmap(plik);
  } catch {
    throw new Error('Tego obrazka nie da się otworzyć – spróbuj PNG albo JPG.');
  }
}

// emotka / avatar: kwadrat (contain albo cover), PNG. GIF zostaje animowany, jeśli jest mały.
export async function kwadrat(plik, { rozmiar = 128, maxKB = 160, wypelnij = false } = {}) {
  if (!TYPY.includes(plik.type)) throw new Error('Wgraj PNG, JPG, GIF albo WebP.');
  if (plik.type === 'image/gif') {
    if (plik.size > maxKB * 1024) throw new Error(`Animowany GIF może mieć max ${maxKB} KB.`);
    return czytaj(plik);
  }
  const b = await bitmapa(plik);
  const c = document.createElement('canvas');
  c.width = c.height = rozmiar;
  const x = c.getContext('2d');
  const skala = wypelnij ? Math.max(rozmiar / b.width, rozmiar / b.height) : Math.min(rozmiar / b.width, rozmiar / b.height);
  const w = b.width * skala;
  const h = b.height * skala;
  x.imageSmoothingQuality = 'high';
  x.drawImage(b, (rozmiar - w) / 2, (rozmiar - h) / 2, w, h);
  b.close?.();
  let url = c.toDataURL('image/png');
  if (url.length * 0.75 > maxKB * 1024) url = c.toDataURL('image/webp', 0.9);
  if (url.length * 0.75 > maxKB * 1024) throw new Error(`Obrazek jest za duży nawet po zmniejszeniu (max ${maxKB} KB).`);
  return url;
}

// okładka portfolio: max szerokość, JPEG – coraz mocniej ściskany, aż zmieści się w limicie
export async function okladkaPliku(plik, { szerokosc = 1600, maxKB = 1400 } = {}) {
  if (!TYPY.includes(plik.type)) throw new Error('Wgraj PNG, JPG, GIF albo WebP.');
  const b = await bitmapa(plik);
  const skala = Math.min(1, szerokosc / b.width);
  const c = document.createElement('canvas');
  c.width = Math.round(b.width * skala);
  c.height = Math.round(b.height * skala);
  const x = c.getContext('2d');
  x.fillStyle = '#0b0b0b';
  x.fillRect(0, 0, c.width, c.height);
  x.imageSmoothingQuality = 'high';
  x.drawImage(b, 0, 0, c.width, c.height);
  b.close?.();
  for (const q of [0.86, 0.78, 0.68, 0.56]) {
    const url = c.toDataURL('image/jpeg', q);
    if (url.length * 0.75 <= maxKB * 1024) return url;
  }
  throw new Error('Obrazek jest za duży – zmniejsz go i spróbuj jeszcze raz.');
}

// data:…;base64,XXXX → XXXX (tak wysyłamy na serwer)
export const base64 = (dataUrl) => String(dataUrl || '').replace(/^data:[^,]*,/, '');
