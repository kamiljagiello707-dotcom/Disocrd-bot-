# 🐒 avatar.gif (animowane logo właściciela, zapętlone co do klatki) i avatar.png. Użycie: python avatar.py <folder z klatkami 001.png…>
import os, sys
from PIL import Image
D = sys.argv[1]; WY = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets')
OD, OKRES, CO, BOK = 66, 92, 2, 320  # pętla = 92 klatki filmiku; zaczyna się od małpki, żeby nieruchomy podgląd też wyglądał
kl = [Image.open(f'{D}/{k:03d}.png').convert('RGB').resize((BOK, BOK), Image.LANCZOS) for k in range(OD, OD + OKRES, CO)]
mapa = Image.new('RGB', (BOK * 6, BOK))
for n in range(6): mapa.paste(kl[n * len(kl) // 6], (n * BOK, 0))
pal = mapa.quantize(255, method=Image.MEDIANCUT)
q = [k.quantize(palette=pal, dither=Image.Dither.NONE) for k in kl]
q[0].save(f'{WY}/avatar.gif', save_all=True, append_images=q[1:], duration=80, loop=0, optimize=True, disposal=1)
Image.open(f'{D}/077.png').convert('RGB').resize((1024, 1024), Image.LANCZOS).save(f'{WY}/avatar.png', optimize=True)
print(len(q), os.path.getsize(f'{WY}/avatar.gif') // 1024, 'KB', os.path.getsize(f'{WY}/avatar.png') // 1024, 'KB')
