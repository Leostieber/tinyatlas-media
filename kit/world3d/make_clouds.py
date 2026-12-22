"""Own procedural cloud map for planet.js (no third-party cloud image). Writes data/planet/clouds.png"""
import os
import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates
H, W = 1024, 2048
lat = (0.5 - (np.arange(H) + .5) / H) * np.pi; lon = (np.arange(W) + .5) / W * 2 * np.pi
la, lo = np.meshgrid(lat, lon, indexing='ij'); X = np.stack([np.cos(la) * np.cos(lo), np.cos(la) * np.sin(lo), np.sin(la)], -1)
def noise(P, f, seed):                       # periodic lattice, so there are no seams
    g = np.random.default_rng(seed).random((48, 48, 48)); q = P * f + 100
    i = np.floor(q); r = q - i; q = i + r * r * (3 - 2 * r)
    return map_coordinates(g, [q[..., k] % 48 for k in range(3)], order=1, mode='grid-wrap')
def fbm(P, f, seed, o): return sum(noise(P + i * 5.1, f * 2 ** i, seed + i) * .55 ** i for i in range(o)) / sum(.55 ** i for i in range(o))
warp = np.stack([fbm(X, 2.0, s, 5) for s in (11, 23, 37)], -1) - .5
fine = np.stack([fbm(X, 9.0, s, 4) for s in (61, 73, 87)], -1) - .5
n = fbm(X * np.array([1, 1, 2.0]) + warp * 1.5 + fine * .16, 3.2, 51, 8)
band = .055 * np.cos(la * 6) + .03 * np.sin(np.abs(la) * 2)          # wet equator, dry subtropics, stormy mid latitudes
c = np.clip((n + band - .545) / .17, 0, 1); c = c ** 1.5 * (.62 + .38 * fbm(X, 30, 91, 4) * 2)
Image.fromarray((np.clip(c, 0, 1) * 255).astype('uint8')).save(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data', 'planet', 'clouds.png')); print('cloud cover', round(float((c > .3).mean()), 2))
