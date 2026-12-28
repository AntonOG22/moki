# Macht aus dem Blender-Ergebnis (EXR) die drei Bilder fuer den Browser. Aufruf: python backen.py roh_3072.exr
# bild = Farbe (Wurzel, damit dunkle Stufen sauber bleiben), daten = Deckung / Fensterlicht / Tiefe, ober = Richtung der Flaechen
import sys, os
import numpy as np, OpenEXR
from PIL import Image
from scipy.ndimage import gaussian_filter as g
P = {}
for p in OpenEXR.File(sys.argv[1]).parts:
    for k, v in p.channels.items(): P[k.replace('ViewLayer.', '')] = v.pixels.astype(np.float32)
a = P['Combined']; al = np.clip(a[..., 3], 0, 1); m = np.clip(P['Mist.Z'], 0, 1); h, w = al.shape; y = np.linspace(0, 1, h)[:, None]
dunst = np.stack([.040 * (.45 + 1.3 * y), .030 * (.45 + 1.3 * y), .062 * (.5 + 1.1 * y)], -1)
c = a[..., :3] * (1 - .60 * m[..., None]) * 1.15 + dunst * m[..., None] * al[..., None]
hell = np.maximum(a[..., :3] - .5, 0) * (1 - .5 * m[..., None]); schein = sum(np.stack([g(hell[..., i], s * w / 3072) for i in range(3)], -1) * k for s, k in ((4, .45), (14, .30), (46, .22)))
c = np.clip(c + schein * al[..., None], 0, 1)
em = np.clip(P['Emission'].max(-1) / 2.2, 0, 1) ** .6
n = np.stack([P['Normal.X'], P['Normal.Y'], P['Normal.Z']], -1); n[al < .02] = (0, -1, 0)
Z = os.path.dirname(os.path.abspath(__file__))
def s(n_, x, q, b=None):
    i = Image.fromarray((np.clip(x, 0, 1) * 255 + .5).astype('uint8'))
    if b: i = i.resize(b, Image.LANCZOS)
    f = os.path.join(Z, n_ + '.webp'); i.save(f, 'WEBP', quality=q, method=6); print(n_, i.size, os.path.getsize(f) // 1024, 'KB')
s('bild', np.sqrt(c), 86); s('daten', np.stack([al, em * al, m], -1), 88); s('ober', n * .5 + .5, 80, (w // 2, h // 2))
