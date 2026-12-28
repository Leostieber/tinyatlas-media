"""Paints the world above the clouds for Flexus Maximus: a ray-marched sea of clouds with towers on the horizon (no photo, no stock).
python3 make_sky.py [width]  →  pano.jpg (360° × elevation −40…+50°), env.jpg (full sphere for reflections), puff0-3.png (soft single clouds for the foreground)"""
import sys, numpy as np, time
from numba import njit, prange
from PIL import Image
@njit(fastmath=True)
def h3(x, y, z): n = (x * 374761393 + y * 668265263 + z * 2147483647 * 3) & 0xffffffff; n = ((n ^ (n >> 13)) * 1274126177) & 0xffffffff; return ((n ^ (n >> 16)) & 0xffff) / 65535.0
@njit(fastmath=True)
def vn(x, y, z):
    i, j, k = int(np.floor(x)), int(np.floor(y)), int(np.floor(z)); a, b, c = x - i, y - j, z - k; a = a * a * a * (a * (a * 6 - 15) + 10); b = b * b * b * (b * (b * 6 - 15) + 10); c = c * c * c * (c * (c * 6 - 15) + 10); r = 0.0
    for q in range(8): u, v, w = q & 1, (q >> 1) & 1, q >> 2; r += h3(i + u, j + v, k + w) * (a if u else 1 - a) * (b if v else 1 - b) * (c if w else 1 - c)
    return r
@njit(fastmath=True)
def billow(x, y, z, oct):          # cauliflower: folded noise
    s = 0.0; g = .5; t = 0.0
    for o in range(oct): s += g * (1 - abs(2 * vn(x, y, z) - 1)); t += g; x, y, z = x * 2.07 + 3.1, y * 2.07 + 7.7, z * 2.07 + 1.3; g *= .52
    return s / t
@njit(fastmath=True)
def smooth(a, b, x): t = min(1.0, max(0.0, (x - a) / (b - a))); return t * t * (3 - 2 * t)
@njit(fastmath=True)
def dens(x, y, z, oct):            # deck between y −3.2 and −0.55, towers up to +2.2 far away
    if y > 3.4 or y < -3.4: return 0.0
    r = np.sqrt(x * x + z * z); m = billow(x * .30 + 2.2, 4.4, z * .30 + 9.1, 3); big = vn(x * .13 + 11, 2.5, z * .13 + 4) * .7 + vn(x * .33 + 5, 7.5, z * .33) * .3
    tw = smooth(6.5, 13, r) * smooth(.56, .80, big); top = -2.05 + 1.15 * m * m + .35 * big + tw * (2.2 + 2.0 * m)
    if y > top + .30: return 0.0
    n = billow(x * (1.05 - .45 * tw), y * 1.15, z * (1.05 - .45 * tw), oct); return max(0.0, (top - y) * (2.2 - 1.2 * tw) + (n - .56) * 1.25) * 3.0
@njit(parallel=True, fastmath=True)
def pano(W, H, e0, e1, sun):
    im = np.zeros((H, W, 3), np.float32)
    for py in prange(H):
        el = (e1 - (py + .5) / H * (e1 - e0)) * np.pi / 180
        for px in range(W):
            az = (px + .5) / W * 2 * np.pi; dx, dy, dz = np.cos(el) * np.sin(az), np.sin(el), np.cos(el) * np.cos(az); mu = dx * sun[0] + dy * sun[1] + dz * sun[2]
            t = max(0.0, dy); k = np.exp(-t * 5.2); sr, sg, sb = .105 + .52 * k, .330 + .47 * k, .720 + .25 * k; gl = max(0.0, mu); g1 = gl ** 9 * .22 + gl ** 90 * .5 + gl ** 1600 * 4; sr += g1; sg += g1 * .86; sb += g1 * .62
            w = vn(dx * 2.2 / (dy + .22), 3.3, dz * 5.5 / (dy + .22)) * .6 + vn(dx * 5.5 / (dy + .22), 9.3, dz * 15 / (dy + .22)) * .4; ci = smooth(.52, .95, w) * smooth(.06, .30, dy) * .28; sr += (1 - sr) * ci; sg += (1 - sg) * ci; sb += (1 - sb) * ci         # thin high clouds
            # march through the layer
            T = 1.0; cr = cg = cb = 0.0
            if dy < .30:
                t0 = max(0.0, .55 / max(1e-3, -dy) - .1) if dy < 0 else 7.0; t0 = min(t0, 7.0); far = 34.0; s = max(1.1, t0); ph = .55 + .45 * gl ** 4
                s += h3(px, py, 7) * .10
                while s < far and T > .02:
                    x, y, z = dx * s, dy * s, dz * s; step = .045 + s * .0125; d = dens(x, y, z, 5)
                    if d > .01:
                        l = 0.0
                        for q in range(1, 5): u = q * q * .055; l += dens(x + sun[0] * u, y + sun[1] * u, z + sun[2] * u, 3) * (.055 * (2 * q - 1))
                        lit = np.exp(-l * 2.3) * .8 + np.exp(-l * .5) * .2; pw = 1 - np.exp(-d * 5.0); hh = smooth(-2.3, -.6, y); a = 1 - np.exp(-d * step * 7.5); fog = 1 - np.exp(-(s * .052) ** 2.2)
                        r_ = .33 + .17 * hh + lit * (.66 * ph + .24) * (.55 + .45 * pw); g_ = .46 + .16 * hh + lit * (.54 * ph + .19) * (.55 + .45 * pw); b_ = .74 + .10 * hh + lit * (.30 * ph + .10) * (.55 + .45 * pw)
                        hz = np.exp(-max(0.0, dy) * 5.2); r_ += (.105 + .55 * hz + g1 * .8 - r_) * fog; g_ += (.330 + .49 * hz + g1 * .7 - g_) * fog; b_ += (.720 + .25 * hz + g1 * .5 - b_) * fog; cr += T * a * r_; cg += T * a * g_; cb += T * a * b_; T *= 1 - a
                    s += step * (1.0 if d > .01 else 1.6)
                if dy < 0 and T > .02: sr, sg, sb = .60 + g1, .76 + g1 * .8, .95 + g1 * .6
            im[py, px, 0], im[py, px, 1], im[py, px, 2] = cr + T * sr, cg + T * sg, cb + T * sb
    return im
@njit(parallel=True, fastmath=True)
def puff(N, seed, sun):
    im = np.zeros((N, N, 4), np.float32)
    for py in prange(N):
        for px in range(N):
            x, y = (px + .5) / N * 2 - 1, 1 - (py + .5) / N * 2; T = 1.0; c0 = c1 = c2 = 0.0; z = 1.0
            while z > -1.0 and T > .02:
                d = pf(x, y, z, seed)
                if d > .01:
                    l = 0.0
                    for q in range(1, 5): u = q * q * .022; l += pf(x + sun[0] * u, y + sun[1] * u, z + sun[2] * u, seed) * .022 * (2 * q - 1)
                    lit = np.exp(-l * 7.5); a = 1 - np.exp(-d * .035 * 15); c0 += T * a * (.50 + .58 * lit); c1 += T * a * (.61 + .46 * lit); c2 += T * a * (.83 + .22 * lit); T *= 1 - a
                z -= .035
            al = 1 - T
            if al > .003: im[py, px, 0], im[py, px, 1], im[py, px, 2], im[py, px, 3] = c0 / al, c1 / al, c2 / al, al
    return im
@njit(fastmath=True)
def pf(x, y, z, seed):
    r = -9.0
    for q in range(7): cx, cy, cz, R = h3(q, seed, 1) * 1.1 - .55, h3(q, seed, 2) * .34 - .22, h3(q, seed, 3) * .6 - .3, .20 + .20 * h3(q, seed, 4); e = 1 - ((x - cx) ** 2 + ((y - cy) * 1.25) ** 2 + (z - cz) ** 2) / (R * R); r = max(r, e)
    if r <= -.35: return 0.0
    n = billow(x * 3.6 + seed * 9, y * 3.6, z * 3.6, 6); edge = smooth(1.0, .72, max(abs(x), abs(y))); return max(0.0, r * .80 + n * 1.35 - .92) * 1.5 * edge
def enc(a): a = np.clip(a, 0, None); a = a / (1 + np.maximum(0, a - .82) * .75); return (np.clip(a, 0, 1) * 255 + np.random.default_rng(1).random(a.shape) - .5).clip(0, 255).astype(np.uint8)
if __name__ == '__main__':
    W = int(sys.argv[1]) if len(sys.argv) > 1 else 6144; H = W // 4; az, el = np.radians(188), np.radians(30); sun = np.array([np.cos(el) * np.sin(az), np.sin(el), np.cos(el) * np.cos(az)]); t = time.time()
    p = pano(W, H, -40.0, 50.0, sun); Image.fromarray(enc(p)).save('pano.jpg', quality=93); print('pano', time.time() - t)
    e = pano(1024, 512, -90.0, 90.0, sun); Image.fromarray(enc(e)).save('env.jpg', quality=92); s2 = np.array([-.35, .80, .48]); s2 /= np.linalg.norm(s2)
    for k in range(4): Image.fromarray(enc(puff(512, k + 3, s2))).save(f'puff{k}.png')
    print('all', time.time() - t)
