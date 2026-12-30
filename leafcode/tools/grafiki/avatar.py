import glob, os, sys
from PIL import Image
K = os.environ.get('BOT') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
Image.open('avatar-duzy.png').convert('RGB').resize((1024, 1024), Image.LANCZOS).save(K + '/assets/avatar.png', optimize=True)
Image.open('avatar-duzy.png').convert('RGB').resize((1024, 1024), Image.LANCZOS).save(K + '/grafiki/ikona-serwera.png', optimize=True)
f = [Image.open(p).convert('RGB') for p in sorted(glob.glob('kl/*.png'))]
pal = Image.new('RGB', (320 * 4, 320)); [pal.paste(f[i * 7], (320 * i, 0)) for i in range(4)]; pal = pal.quantize(200, method=Image.MEDIANCUT)
q = [x.quantize(palette=pal, dither=Image.Dither.NONE) for x in f]
for d in ('/assets/avatar.gif', '/grafiki/ikona-serwera.gif'): q[0].save(K + d, save_all=True, append_images=q[1:], duration=80, loop=0, optimize=True, disposal=1)
print(os.path.getsize(K + '/assets/avatar.gif') // 1024, 'KB')
