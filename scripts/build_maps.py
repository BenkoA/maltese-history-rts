#!/usr/bin/env python3
"""
Chronicles of Malta — map generator.

Builds Malta-shaped tile maps for every mission (1-8) and Skirmish (99) from
simplified, hand-authored coastline outlines of Malta, Gozo, Comino & islets
(lon/lat vertices below).  Every mission is a *window* (centre + width in km)
onto the archipelago, rasterised at the mission's own tile resolution.

Outputs
  src/data/maps/mapData.generated.ts   committed data module (tile strings,
                                       resource nodes, spawns, landmarks)
  scripts/maps_preview/mission_<id>.txt ASCII previews for eyeballing

Usage:  python3 scripts/build_maps.py

Tile legend (matches TileKind in src/types/game.ts):
  w sea            p globigerina limestone plateau (defensible high ground)
  g globigerina    c coralline limestone      s garigue scrub
  t terraced field v wied (valley)            k cliff (impassable)
  a sand bay       l salt-pan flat            e temple pad
"""
import math
import os
import random
import sys
from collections import deque

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
KM_LON = 90.0  # km per degree longitude @ 36N
KM_LAT = 111.0


def km(lon, lat):
    return ((lon - 14.2) * KM_LON, (36.12 - lat) * KM_LAT)


# ---------------------------------------------------------------- outlines
MALTA = [
    (14.3220, 35.9840), (14.3330, 35.9930), (14.3520, 35.9885), (14.3590, 35.9790), (14.3640, 35.9710),
    (14.3730, 35.9760), (14.3860, 35.9740), (14.4010, 35.9680), (14.4040, 35.9620), (14.3990, 35.9520),
    (14.4100, 35.9455), (14.4260, 35.9500), (14.4300, 35.9585), (14.4380, 35.9560), (14.4450, 35.9470),
    (14.4540, 35.9500), (14.4700, 35.9390), (14.4860, 35.9250), (14.4970, 35.9150), (14.5085, 35.9125),
    # Marsamxett harbour
    (14.4985, 35.9055), (14.4905, 35.8985), (14.4965, 35.8945), (14.5060, 35.9000), (14.5215, 35.9045),
    # Valletta (Mount Sciberras) tip, Grand Harbour south-east shore
    (14.5245, 35.9020), (14.5190, 35.8975), (14.5100, 35.8935), (14.5030, 35.8890), (14.4990, 35.8800),
    (14.5020, 35.8775), (14.5100, 35.8790),
    # French Creek / Cospicua / Senglea / Dockyard Creek / Birgu / Kalkara Creek
    (14.5150, 35.8810), (14.5150, 35.8860), (14.5160, 35.8905), (14.5195, 35.8910), (14.5200, 35.8830),
    (14.5215, 35.8825), (14.5220, 35.8905), (14.5260, 35.8912), (14.5262, 35.8830), (14.5290, 35.8835),
    (14.5300, 35.8870), (14.5318, 35.8960),
    # east coast
    (14.5400, 35.8900), (14.5500, 35.8880), (14.5620, 35.8800), (14.5660, 35.8730), (14.5610, 35.8660),
    (14.5560, 35.8625), (14.5640, 35.8595), (14.5760, 35.8545), (14.5700, 35.8460), (14.5660, 35.8380),
    (14.5640, 35.8300), (14.5625, 35.8265), (14.5560, 35.8268), (14.5500, 35.8330), (14.5470, 35.8390),
    (14.5440, 35.8425), (14.5385, 35.8400), (14.5340, 35.8340), (14.5300, 35.8280), (14.5285, 35.8250),
    (14.5340, 35.8195), (14.5300, 35.8130),
    # south coast
    (14.5100, 35.8110), (14.4900, 35.8120), (14.4700, 35.8150), (14.4545, 35.8175), (14.4400, 35.8190),
    (14.4290, 35.8250),
    # Dingli cliffs / west coast
    (14.4100, 35.8400), (14.3900, 35.8520), (14.3780, 35.8600), (14.3650, 35.8720), (14.3500, 35.8830),
    (14.3380, 35.8950), (14.3320, 35.9050), (14.3290, 35.9200), (14.3405, 35.9290), (14.3350, 35.9350),
    (14.3330, 35.9480), (14.3250, 35.9650), (14.3170, 35.9780),
]
GOZO = [
    (14.2990, 36.0215), (14.3150, 36.0270), (14.3300, 36.0360), (14.3440, 36.0430), (14.3350, 36.0540),
    (14.3200, 36.0620), (14.3030, 36.0680), (14.2900, 36.0720), (14.2830, 36.0650), (14.2780, 36.0735),
    (14.2650, 36.0810), (14.2570, 36.0740), (14.2480, 36.0790), (14.2350, 36.0810), (14.2200, 36.0770),
    (14.2050, 36.0720), (14.1900, 36.0690), (14.1850, 36.0600), (14.1900, 36.0480), (14.1840, 36.0380),
    (14.1870, 36.0260), (14.1980, 36.0230), (14.2150, 36.0270), (14.2300, 36.0180), (14.2500, 36.0150),
    (14.2680, 36.0140), (14.2850, 36.0190),
]
COMINO = [(14.3290, 36.0130), (14.3330, 36.0200), (14.3450, 36.0230), (14.3540, 36.0190),
          (14.3490, 36.0100), (14.3380, 36.0070)]
COMINOTTO = [(14.3220, 36.0130), (14.3260, 36.0165), (14.3265, 36.0120)]
SELMUNETT = [(14.4070, 35.9640), (14.4100, 35.9650), (14.4115, 35.9625), (14.4085, 35.9605)]
FILFLA = [(14.4095, 35.7940), (14.4125, 35.7945), (14.4130, 35.7915), (14.4100, 35.7910)]
POLYS = [MALTA, GOZO, COMINO, COMINOTTO, SELMUNETT, FILFLA]

# ------------------------------------------------------- geography zones
# (lon, lat, radius_km)
PLATEAUS = [
    (14.4025, 35.8855, 2.0),   # Mdina / Rabat plateau
    (14.5130, 35.8995, 0.8),   # Valletta (Mount Sciberras)
    (14.5210, 35.8870, 0.45),  # Birgu & Senglea
    (14.3830, 35.8650, 1.8),   # Dingli plateau
    (14.2660, 36.0500, 1.8),   # Xaghra / Ggantija plateau
    (14.2395, 36.0445, 0.8),   # Victoria citadel
    (14.3680, 35.9600, 1.3),   # Mellieha ridge
    (14.4420, 35.8300, 0.9),   # Haġar Qim plateau
]
COASTAL_CLIFFS = [  # (lon, lat, radius_km)  coast tiles with shallow depth
    (14.3750, 35.8650, 3.2), (14.3350, 35.9050, 2.2), (14.4450, 35.8220, 3.0),
    (14.1900, 36.0500, 3.0), (14.2000, 36.0300, 2.0), (14.2300, 36.0800, 2.5),
    (14.3400, 36.0120, 0.6), (14.3300, 35.9700, 1.5), (14.5550, 35.8250, 1.0),
    (14.5650, 35.8700, 0.8), (14.4020, 35.9660, 0.6), (14.3050, 36.0120, 1.2),
]
RIDGES = [  # inland cliff pieces: Great Fault / Victoria Lines with passes between
    [(14.3340, 35.9000), (14.3800, 35.9130)],
    [(14.3950, 35.9170), (14.4250, 35.9260)],
    [(14.4380, 35.9290), (14.4680, 35.9390)],
    [(14.4950, 35.8470), (14.5100, 35.8330)],
]
SAND = [
    (14.3620, 35.9720, 1.0), (14.3420, 35.9290, 0.5), (14.3340, 35.9140, 0.4), (14.5300, 35.8250, 0.9),
    (14.5440, 35.8400, 0.9), (14.5700, 35.8580, 1.0), (14.2840, 36.0680, 0.6), (14.2570, 36.0720, 0.4),
    (14.3050, 36.0630, 0.4), (14.2150, 36.0290, 0.3), (14.3330, 36.0140, 0.5), (14.4160, 35.9500, 0.8),
    (14.3320, 35.9890, 0.5), (14.4290, 35.8270, 0.3), (14.4545, 35.8180, 0.2), (14.4960, 35.9100, 0.4),
]
SALT = [(14.2670, 36.0790, 0.9), (14.4450, 35.9490, 0.8), (14.5460, 35.8420, 0.5), (14.2410, 36.0800, 0.6)]
WIEDIEN = [
    [(14.4555, 35.8185), (14.4580, 35.8300), (14.4620, 35.8420), (14.4700, 35.8520)],
    [(14.4290, 35.8270), (14.4200, 35.8380), (14.4150, 35.8500)],
    [(14.5250, 35.8240), (14.5200, 35.8320), (14.5160, 35.8400), (14.5100, 35.8480)],
    [(14.5080, 35.8795), (14.5000, 35.8650), (14.4900, 35.8550), (14.4800, 35.8480)],
    [(14.4700, 35.9390), (14.4600, 35.9200), (14.4400, 35.9050)],
    [(14.3640, 35.9710), (14.3700, 35.9550), (14.3800, 35.9400)],
    [(14.3980, 35.9500), (14.4000, 35.9300), (14.4050, 35.9150)],
    [(14.2250, 36.0720), (14.2300, 36.0600), (14.2350, 36.0480)],
    [(14.2237, 36.0675), (14.2250, 36.0560), (14.2300, 36.0450)],
    [(14.2640, 36.0150), (14.2600, 36.0300), (14.2580, 36.0420)],
    [(14.2850, 36.0660), (14.2750, 36.0520), (14.2650, 36.0450)],
    [(14.2570, 36.0740), (14.2500, 36.0600), (14.2450, 36.0480)],
    [(14.3950, 35.8750), (14.4150, 35.8600), (14.4300, 35.8500)],
    [(14.3365, 35.9255), (14.3500, 35.9150), (14.3650, 35.9050)],
]
TERRACES = [  # lon, lat, radius_km, strength
    (14.2500, 36.0500, 8.0, 0.55), (14.4300, 35.8600, 3.5, 0.5), (14.3700, 35.9200, 3.0, 0.45),
    (14.3700, 35.9500, 2.2, 0.4), (14.4700, 35.8700, 3.0, 0.45), (14.4600, 35.8350, 2.5, 0.5),
    (14.5400, 35.8600, 2.5, 0.4), (14.4300, 35.9150, 2.5, 0.35),
]

# ----------------------------------------------------------- mission specs
# anchors: name -> (lon, lat, flags)   flags: 'coast' (allow thin land), 'water' (sea tile),
#          'patch:p|g' (flatten a buildable patch around it)
M = {}
M[1] = dict(name='3600 BC — Mnajdra & Ħaġar Qim coast', cols=64, rows=48, center=(14.445, 35.835), width=14.0,
            seed=11, prefix='', frawli=True,
            anchors=dict(camp=(14.4215, 35.8495, 'patch:g'), temple=(14.4425, 35.8269, 'patch:g'),
                         luzzu=None, raider=(14.4990, 35.8400, '')),
            landmarks=[('temple', 0, -1.4, '🏛️ Mnajdra & Ħaġar Qim Equinox Pad'),
                       ('mid:camp:temple', 0, -0.8, '⚪ Rombli (Stone Rollers) Path'),
                       ('camp', 0, -1.2, '🔥 Skorba Kenur Hearth')],
            decor=[('rombli', 'camp', 'temple', 0.35), ('rombli', 'camp', 'temple', 0.55),
                   ('rombli', 'camp', 'temple', 0.75)])
M[2] = dict(name='218 BC — Melite (Mdina plateau)', cols=72, rows=54, center=(14.385, 35.915), width=16.0,
            seed=22, prefix='m2_',
            anchors=dict(camp=(14.4025, 35.8855, 'patch:p'), luzzu=None, raider=(14.4150, 35.9540, ''),
                         wall_1=('camp', 5, -1), wall_2=('camp', 5, 0)),
            landmarks=[('camp', 0, -1.2, '🏰 Melite Ridge (+35% 🛡️)'),
                       ('luzzu', 0, -1.2, '⚓ Roman Fleet Anchorage')])
M[3] = dict(name='1565 AD — Grand Harbour', cols=72, rows=54, center=(14.515, 35.885), width=9.5,
            seed=33, prefix='m3_',
            anchors=dict(camp=(14.5235, 35.8870, 'coast,patch:p'), stElmo=(14.5205, 35.9030, 'coast,patch:p'),
                         chainA=(14.5190, 35.8905, 'coast'), chainB=(14.5250, 35.8912, 'coast'),
                         luzzu=None, galley=(14.5450, 35.9100, 'water'), raider=(14.5010, 35.8815, '')),
            landmarks=[('camp', 0, -1.4, '🏰 Il-Birgu & Sant’Anġlu'), ('stElmo', 0, -1.4, '🛡️ Forti Sant’Iermu'),
                       ('mid:chainA:chainB', 0, -1.1, '⛓️ Grand Harbour Iron Chain & Swimmers')],
            decor=[('chain', 'chainA', 'chainB', 0)])
M[4] = dict(name='1798 AD — Mdina & Valletta blockade', cols=72, rows=54, center=(14.465, 35.890), width=16.0,
            seed=44, prefix='m4_', salini=True,
            anchors=dict(camp=(14.4025, 35.8855, 'patch:p'), torri_1=('camp', 4, 0), luzzu=None,
                         gate=(14.5075, 35.8955, 'patch:p'), raider=(14.5075, 35.8955, '')),
            landmarks=[('camp', 0, -1.2, '🏰 L-Imdina National Congress'),
                       ('mid:camp:gate', 0, -0.6, '🧱 Tas-Samra Blockade Battery'),
                       ('gate', 0, -1.2, '🚪 Besieged Valletta Gate (French Sortie)')],
            decor=[('gate', 'gate', 'gate', 0)])
M[5] = dict(name='1942 AD — Operation Pedestal', cols=80, rows=60, center=(14.465, 35.855), width=20.0,
            seed=55, prefix='m5_',
            anchors=dict(camp=(14.5010, 35.8800, 'patch:p'), dock=(14.5235, 35.8875, 'coast,patch:p'),
                         torri_1=('camp', -3, 2), xelter=('camp', 3, -1), guard_1=('camp', 4, 1),
                         ohioStart=(14.375, 35.790, 'water'), ohioGoal=(14.5230, 35.8945, 'water'),
                         luzzu=(14.400, 35.800, 'water')),
            survivors=[(14.450, 35.800), (14.520, 35.806)],
            landmarks=[('dock', 0, -1.4, '⚓ Il-Port il-Kbir Breakwater'),
                       ('xelter', 0, -1.4, '🚨 Rock-Cut Xelter & Victory Kitchen'),
                       ('ohioStart', 8, 0, '🚢 Santa Marija Convoy Channel')])
M[6] = dict(name='60 AD — St Paul’s Bay', cols=72, rows=54, center=(14.410, 35.965), width=16.0,
            seed=66, prefix='m6_',
            anchors=dict(camp=(14.4020, 35.9440, 'patch:g'), luzzu=None),
            survivors=[(14.415, 35.971), (14.447, 35.987), (14.378, 35.986)],
            landmarks=[('pt:14.4085:35.9630', 0, -1.0, '🪨 Il-Gżejjer ta’ San Pawl (Selmunett)'),
                       ('camp', 0, -1.2, '🔥 San Pawl il-Baħar Bonfire Shore')])
M[7] = dict(name='c. 1050 AD — Gozo terraces', cols=80, rows=60, center=(14.260, 36.045), width=20.0,
            seed=77, prefix='m7_', salini=True, frawli=True, patata=True,
            anchors=dict(camp=(14.2550, 36.0420, 'patch:g'), luzzu=None, pad=(14.2695, 36.0472, 'patch:g')),
            landmarks=[('pt:14.2300:36.0560', 0, -1.2, '🌿 c. 1050 Sienja & Terraced Valley'),
                       ('pt:14.2670:36.0790', 0, -1.2, '🧂 Is-Salini ta’ Xwejni (Salt Pans)'),
                       ('pad', 0, -1.2, '🏛️ Ġgantija Temples')],
            decor=[('pad', 'pad', 'pad', 0)])
M[8] = dict(name='1566 AD — Mount Sciberras', cols=96, rows=64, center=(14.510, 35.895), width=12.8,
            seed=88, prefix='m8_', patata=True,
            anchors=dict(camp=(14.5105, 35.8985, 'coast,patch:p'), luzzu=None),
            landmarks=[('camp', 0, -1.4, '📐 Għolja Xebb ir-Ras (Il-Belt Valletta)'),
                       ('pt:14.4990:35.9050', 0, 0, '🌊 Marsamxett'),
                       ('pt:14.5170:35.8900', 0, 0.8, '⚓ Il-Port il-Kbir')])
M[99] = dict(name='Skirmish — Island of Malta', cols=96, rows=64, center=(14.435, 35.910), width=29.0,
             seed=99, prefix='sk_', salini=True, frawli=True, patata=True,
             anchors=dict(camp=(14.4050, 35.8855, 'patch:p'), luzzu=None, raider=(14.5550, 35.8700, '')),
             landmarks=[('camp', 0, -1.2, '🛡️ Maltese Ridge (+35% Defense)'),
                        ('pt:14.4450:35.9490', 0, 0, '🧂 Coastal Salini')])

# resource plan: (suffix, kind, tier, lo, hi)
PLAN = [
    ('quarry_1', 'quarry', 'starter', 2000, 2200), ('quarry_2', 'quarry', 'starter', 1500, 1800),
    ('olive_1', 'olive_tree', 'starter', 900, 1100), ('olive_2', 'olive_tree', 'starter', 900, 1100),
    ('fish_1', 'fish_shoal', 'starter', 1400, 1600),
    ('quarry_3', 'quarry', 'mid', 2200, 2600), ('quarry_4', 'quarry', 'mid', 2200, 2600),
    ('olive_3', 'olive_tree', 'mid', 1200, 1500), ('olive_4', 'olive_tree', 'mid', 1200, 1500),
    ('olive_5', 'olive_tree', 'mid', 1200, 1500),
    ('fish_2', 'fish_shoal', 'mid', 1800, 2200), ('fish_3', 'fish_shoal', 'mid', 1800, 2200),
    ('quarry_5', 'quarry', 'contested', 2800, 3000), ('quarry_6', 'quarry', 'contested', 2800, 3000),
    ('olive_6', 'olive_tree', 'contested', 1500, 1700), ('olive_7', 'olive_tree', 'contested', 1500, 1700),
    ('fish_4', 'fish_shoal', 'contested', 2400, 2600), ('fish_5', 'fish_shoal', 'contested', 2400, 2600),
]
RINGS = {'starter': (4, 9), 'mid': (14, 28), 'contested': (30, 54)}
FISH_RINGS = {'starter': (3, 10), 'mid': (12, 26), 'contested': (28, 48)}

# ------------------------------------------------------------- math utils
def hash2(ix, iy, seed):
    n = (ix * 374761393 + iy * 668265263 + seed * 1442695041) & 0xFFFFFFFF
    n = ((n ^ (n >> 13)) * 1274126177) & 0xFFFFFFFF
    n ^= n >> 16
    return (n & 0xFFFFFF) / float(0xFFFFFF)


def vnoise(x, y, seed):
    ix, iy = math.floor(x), math.floor(y)
    fx, fy = x - ix, y - iy
    fx = fx * fx * (3 - 2 * fx)
    fy = fy * fy * (3 - 2 * fy)
    a = hash2(ix, iy, seed)
    b = hash2(ix + 1, iy, seed)
    c = hash2(ix, iy + 1, seed)
    d = hash2(ix + 1, iy + 1, seed)
    return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy


def fbm(x, y, seed, octaves=3):
    v, amp, tot, f = 0.0, 1.0, 0.0, 1.0
    for o in range(octaves):
        v += amp * vnoise(x * f, y * f, seed + o * 17)
        tot += amp
        amp *= 0.5
        f *= 2.0
    return v / tot


def seg_dist(px, py, ax, ay, bx, by):
    dx, dy = bx - ax, by - ay
    l2 = dx * dx + dy * dy
    t = 0.0 if l2 == 0 else max(0.0, min(1.0, ((px - ax) * dx + (py - ay) * dy) / l2))
    cx, cy = ax + t * dx, ay + t * dy
    return math.hypot(px - cx, py - cy)


def inside(px, py, poly):
    c = False
    n = len(poly)
    j = n - 1
    for i in range(n):
        xi, yi = poly[i]
        xj, yj = poly[j]
        if (yi > py) != (yj > py) and px < (xj - xi) * (py - yi) / (yj - yi + 1e-12) + xi:
            c = not c
        j = i
    return c


KM_POLYS = [[km(*p) for p in poly] for poly in POLYS]
KM_BOX = [(min(p[0] for p in poly) - 3, max(p[0] for p in poly) + 3, min(p[1] for p in poly) - 3,
           max(p[1] for p in poly) + 3) for poly in KM_POLYS]


def signed_depth(x, y):
    """km: + inside land (distance to coast), - in sea."""
    best = 1e9
    ins = False
    for poly, (x0, x1, y0, y1) in zip(KM_POLYS, KM_BOX):
        if not (x0 <= x <= x1 and y0 <= y <= y1):
            continue
        if inside(x, y, poly):
            ins = True
        n = len(poly)
        for i in range(n):
            ax, ay = poly[i]
            bx, by = poly[(i + 1) % n]
            d = seg_dist(x, y, ax, ay, bx, by)
            if d < best:
                best = d
    if best > 1e8:
        return -50.0
    return best if ins else -best


def poly_dist(x, y, pts):
    return min(seg_dist(x, y, *pts[i], *pts[i + 1]) for i in range(len(pts) - 1))


# ---------------------------------------------------------------- builder
class MapBuilder:
    def __init__(self, mid, spec):
        self.id = mid
        self.s = spec
        self.cols, self.rows = spec['cols'], spec['rows']
        self.rng = random.Random(spec['seed'] * 7919 + 13)
        cx, cy = spec['center']
        self.span_lon = spec['width'] / KM_LON
        self.height_km = spec['width'] * self.rows / self.cols
        self.span_lat = self.height_km / KM_LAT
        self.cx, self.cy = cx, cy
        self.tkm = spec['width'] / self.cols
        self.seed = spec['seed']

    def lonlat(self, tx, ty):
        return (self.cx + ((tx + 0.5) / self.cols - 0.5) * self.span_lon,
                self.cy - ((ty + 0.5) / self.rows - 0.5) * self.span_lat)

    def tile_of(self, lon, lat):
        tx = int(((lon - self.cx) / self.span_lon + 0.5) * self.cols)
        ty = int(((self.cy - lat) / self.span_lat + 0.5) * self.rows)
        return tx, ty

    def kmxy(self, tx, ty):
        lon, lat = self.lonlat(tx, ty)
        return km(lon, lat)

    def in_map(self, x, y):
        return 0 <= x < self.cols and 0 <= y < self.rows

    # --- terrain
    def build_terrain(self):
        C, R = self.cols, self.rows
        depth = [[0.0] * C for _ in range(R)]
        land = [[False] * C for _ in range(R)]
        for ty in range(R):
            for tx in range(C):
                x, y = self.kmxy(tx, ty)
                d = signed_depth(x, y)
                rough = (fbm(tx * 0.23, ty * 0.23, self.seed + 5) - 0.5) * 1.1 * self.tkm
                d += rough
                depth[ty][tx] = d
                land[ty][tx] = d > 0
        self.remove_specks(land)
        self.depth, self.land = depth, land
        T = [['w'] * C for _ in range(R)]
        # precompute zone helpers in km space
        def zone(tx, ty, lst):
            x, y = self.kmxy(tx, ty)
            out = 0.0
            for z in lst:
                zx, zy = km(z[0], z[1])
                d = math.hypot(x - zx, y - zy)
                if d < z[2]:
                    out = max(out, 1 - d / z[2])
            return out

        for ty in range(R):
            for tx in range(C):
                if not land[ty][tx]:
                    continue
                lon, lat = self.lonlat(tx, ty)
                n1 = fbm(tx * 0.12, ty * 0.12, self.seed + 1)
                n2 = fbm(tx * 0.20, ty * 0.20, self.seed + 2)
                gozo = lat > 36.0 and lon < 14.37
                if gozo:
                    cor = lon < 14.285
                else:
                    cor = lon < 14.395 or lat > 35.925 or (lat < 35.835 and lon < 14.50)
                if abs(n1 - 0.5) < 0.04:
                    cor = not cor
                t = 'c' if cor else 'g'
                if n2 > (0.55 if cor else 0.64):
                    t = 's'
                ter = 0.0
                x, y = self.kmxy(tx, ty)
                for z in TERRACES:
                    zx, zy = km(z[0], z[1])
                    d = math.hypot(x - zx, y - zy)
                    if d < z[2]:
                        ter = max(ter, z[3] * (1 - d / z[2]))
                if ter > 0 and n1 * 0.55 + ter * 0.8 > 0.60 and depth[ty][tx] > 0.25:
                    t = 't'
                pl = zone(tx, ty, PLATEAUS)
                if pl > 0.12 + (n2 - 0.5) * 0.25:
                    t = 'p'
                T[ty][tx] = t
        # cliffs: coastal zones with gaps, inland ridges with gaps
        for ty in range(R):
            for tx in range(C):
                if not land[ty][tx]:
                    continue
                cz = zone(tx, ty, [(a, b, r) for a, b, r in COASTAL_CLIFFS])
                gap = fbm(tx * 0.35, ty * 0.35, self.seed + 9) > 0.78
                if cz > 0 and depth[ty][tx] < max(0.42, self.tkm * 1.6) * (0.6 + 0.8 * cz) and not gap:
                    T[ty][tx] = 'k'
        for piece in RIDGES:
            pts = [km(*p) for p in piece]
            for ty in range(R):
                for tx in range(C):
                    if land[ty][tx]:
                        x, y = self.kmxy(tx, ty)
                        if poly_dist(x, y, pts) < max(0.12, self.tkm * 0.55):
                            T[ty][tx] = 'k'
        # salt pans & sand bays (coastal, shallow depth)
        for ty in range(R):
            for tx in range(C):
                if not land[ty][tx]:
                    continue
                d = depth[ty][tx]
                if zone(tx, ty, SALT) > 0 and d < max(0.4, self.tkm * 1.6):
                    T[ty][tx] = 'l'
                elif zone(tx, ty, SAND) > 0 and d < max(0.32, self.tkm * 1.4):
                    T[ty][tx] = 'a'
        # widien (valleys) carve through everything incl. cliffs
        for wd in WIEDIEN:
            pts = [km(*p) for p in wd]
            for ty in range(R):
                for tx in range(C):
                    if land[ty][tx]:
                        x, y = self.kmxy(tx, ty)
                        wob = (fbm(tx * 0.3, ty * 0.3, self.seed + 31) - 0.5) * 0.12
                        if poly_dist(x, y, pts) < max(0.11, self.tkm * 0.5) + wob:
                            T[ty][tx] = 'v'
        self.T = T

    def remove_specks(self, land):
        C, R = self.cols, self.rows
        seen = [[False] * C for _ in range(R)]
        for ty in range(R):
            for tx in range(C):
                if land[ty][tx] and not seen[ty][tx]:
                    comp = []
                    q = deque([(tx, ty)])
                    seen[ty][tx] = True
                    while q:
                        cx, cy = q.popleft()
                        comp.append((cx, cy))
                        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                            nx, ny = cx + dx, cy + dy
                            if self.in_map(nx, ny) and land[ny][nx] and not seen[ny][nx]:
                                seen[ny][nx] = True
                                q.append((nx, ny))
                    if len(comp) < 2:
                        for cx, cy in comp:
                            land[cy][cx] = False

    # --- helpers
    def walkable(self, x, y):
        return self.in_map(x, y) and self.T[y][x] not in ('w', 'k')

    def buildable(self, x, y):
        return self.in_map(x, y) and self.T[y][x] in 'pgcste'

    def snap(self, tx, ty, kind='land', min_depth=0.25, maxr=60):
        tx = max(0, min(self.cols - 1, tx))
        ty = max(0, min(self.rows - 1, ty))
        best = None
        for r in range(0, maxr):
            for dy in range(-r, r + 1):
                for dx in range(-r, r + 1):
                    if max(abs(dx), abs(dy)) != r:
                        continue
                    x, y = tx + dx, ty + dy
                    if not self.in_map(x, y):
                        continue
                    if kind == 'water':
                        if self.T[y][x] == 'w' and self.sea[y][x] and self.dist_land[y][x] >= 1:
                            return (x, y)
                    else:
                        if self.T[y][x] in 'pgcste' and self.depth[y][x] >= min_depth:
                            return (x, y)
            # continue growing
        return (tx, ty)

    def compute_sea(self):
        """main sea component + distance-to-land (chebyshev-ish)."""
        C, R = self.cols, self.rows
        sea = [[False] * C for _ in range(R)]
        best = []
        seen = [[False] * C for _ in range(R)]
        for ty in range(R):
            for tx in range(C):
                if self.T[ty][tx] == 'w' and not seen[ty][tx]:
                    comp = []
                    q = deque([(tx, ty)])
                    seen[ty][tx] = True
                    while q:
                        cx, cy = q.popleft()
                        comp.append((cx, cy))
                        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                            nx, ny = cx + dx, cy + dy
                            if self.in_map(nx, ny) and self.T[ny][nx] == 'w' and not seen[ny][nx]:
                                seen[ny][nx] = True
                                q.append((nx, ny))
                    if len(comp) > len(best):
                        best = comp
        for x, y in best:
            sea[y][x] = True
        # fill inland lakes (non-main water comps) as garigue so there are no puddles
        for ty in range(R):
            for tx in range(C):
                if self.T[ty][tx] == 'w' and not sea[ty][tx]:
                    self.T[ty][tx] = 's'
        dist = [[99] * C for _ in range(R)]
        q = deque()
        for ty in range(R):
            for tx in range(C):
                if self.T[ty][tx] != 'w':
                    dist[ty][tx] = 0
                    q.append((tx, ty))
        while q:
            cx, cy = q.popleft()
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (-1, -1), (1, -1), (-1, 1)):
                nx, ny = cx + dx, cy + dy
                if self.in_map(nx, ny) and dist[ny][nx] > dist[cy][cx] + 1:
                    dist[ny][nx] = dist[cy][cx] + 1
                    q.append((nx, ny))
        self.sea, self.dist_land = sea, dist

    def patch(self, tx, ty, r, kind):
        for dy in range(-r, r + 1):
            for dx in range(-r, r + 1):
                x, y = tx + dx, ty + dy
                if self.in_map(x, y) and self.T[y][x] in 'kvals' and self.T[y][x] != 'w':
                    self.T[y][x] = kind
                elif self.in_map(x, y) and self.T[y][x] in 'tsc':
                    if kind == 'p':
                        self.T[y][x] = 'p'

    def reachable(self, start):
        C, R = self.cols, self.rows
        seen = [[False] * C for _ in range(R)]
        q = deque([start])
        seen[start[1]][start[0]] = True
        while q:
            cx, cy = q.popleft()
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nx, ny = cx + dx, cy + dy
                if self.walkable(nx, ny) and not seen[ny][nx]:
                    seen[ny][nx] = True
                    q.append((nx, ny))
        return seen

    def carve(self, a, b):
        """carve a straight corridor of walkable tiles from a to b (turn cliffs into passes)."""
        n = int(max(abs(a[0] - b[0]), abs(a[1] - b[1]))) + 1
        for i in range(n + 1):
            x = round(a[0] + (b[0] - a[0]) * i / n)
            y = round(a[1] + (b[1] - a[1]) * i / n)
            if self.in_map(x, y) and self.T[y][x] in 'kw':
                self.T[y][x] = 'v' if self.T[y][x] == 'k' else 'a'

    # --- spawns/nodes
    def build_entities(self):
        s = self.s
        C, R = self.cols, self.rows
        self.compute_sea()
        sp = {}
        anchors = s['anchors']
        # land anchors first (lon/lat)
        for name, a in anchors.items():
            if a is None or (isinstance(a[0], str)):
                continue
            lon, lat, flags = a
            tx, ty = self.tile_of(lon, lat)
            fl = flags.split(',')
            if 'water' in fl:
                sp[name] = self.snap(tx, ty, 'water')
            else:
                md = 0.0 if 'coast' in fl else 0.45
                p = self.snap(tx, ty, 'land', md)
                sp[name] = p
                for f in fl:
                    if f.startswith('patch:'):
                        self.patch(p[0], p[1], 3 if name in ('camp', 'stElmo', 'dock', 'temple', 'gate') else 2,
                                   f.split(':')[1])
        # relative anchors
        for name, a in anchors.items():
            if a is not None and isinstance(a[0], str):
                base = sp[a[0]]
                p = self.snap(base[0] + a[1], base[1] + a[2], 'land', 0.0)
                sp[name] = p
        camp = sp['camp']
        # luzzu: nearest open sea to camp
        if anchors.get('luzzu') is None:
            sp['luzzu'] = self.snap(camp[0], camp[1], 'water', maxr=max(C, R))
        # make sure sea tile has some room
        # ensure raider/gates/etc reachable from camp by land
        reach = self.reachable(camp)
        for name, p in list(sp.items()):
            if name in ('luzzu', 'ohioStart', 'ohioGoal', 'galley'):
                continue
            if not reach[p[1]][p[0]]:
                best = None
                for y in range(R):
                    for x in range(C):
                        if reach[y][x]:
                            d = abs(x - p[0]) + abs(y - p[1])
                            if best is None or d < best[0]:
                                best = (d, x, y)
                self.carve((best[1], best[2]), p)
                reach = self.reachable(camp)
        self.sp = sp
        self.reach = reach
        # decor / temple pad
        if 'temple' in sp:
            tx, ty = sp['temple']
            for dy in (-1, 0, 1):
                for dx in (-1, 0, 1):
                    if self.in_map(tx + dx, ty + dy) and self.T[ty + dy][tx + dx] in 'pgcstvk':
                        self.T[ty + dy][tx + dx] = 'e'
        if 'pad' in sp:
            tx, ty = sp['pad']
            for dy in (-1, 0, 1):
                for dx in (-1, 0, 1):
                    if self.in_map(tx + dx, ty + dy) and self.T[ty + dy][tx + dx] in 'pgcstvk':
                        self.T[ty + dy][tx + dx] = 'e'
        self.place_nodes()

    def place_nodes(self):
        s = self.s
        prefix = s['prefix']
        camp = self.sp['camp']
        luzzu = self.sp['luzzu']
        sc = min(self.cols, self.rows) / 48.0
        nodes = []
        taken = []

        def far_enough(x, y, d=3):
            return all(abs(x - a) + abs(y - b) >= d for a, b in taken)

        def reserved(x, y):
            return any((x, y) == tuple(p) for p in self.sp.values())

        def pick(kind, ring, anchor, water, prefer_screen=False):
            lo, hi = ring[0] * sc, ring[1] * sc
            cands = []
            for y in range(self.rows):
                for x in range(self.cols):
                    d = math.hypot(x - anchor[0], y - anchor[1])
                    if d < lo or d > hi:
                        continue
                    if water:
                        if not (self.T[y][x] == 'w' and self.sea[y][x] and 2 <= self.dist_land[y][x] <= 9):
                            continue
                    else:
                        if not (self.walkable(x, y) and self.reach[y][x]) or self.T[y][x] in 'vael':
                            continue
                        if self.depth[y][x] < 0.2:
                            continue
                        if any(max(abs(x - px), abs(y - py)) <= 2 for px, py in
                               [self.sp[k] for k in ('camp', 'temple', 'stElmo', 'dock', 'gate', 'pad') if k in self.sp]):
                            continue
                    if reserved(x, y) or not far_enough(x, y, 4):
                        continue
                    cands.append((x, y))
            if prefer_screen:
                near = [c for c in cands if -7 <= c[0] - anchor[0] <= 3 and abs(c[1] - anchor[1]) <= 2 and
                        math.hypot(c[0] - anchor[0], c[1] - anchor[1]) >= 3.5]
                if near:
                    cands = near
            if kind == 'quarry':
                gc = [c for c in cands if self.T[c[1]][c[0]] in 'gp']
                cands = gc or cands
            elif kind == 'olive_tree':
                oc = [c for c in cands if self.T[c[1]][c[0]] in 'tsc']
                cands = oc or cands
            if not cands:
                return None
            return self.rng.choice(cands)

        for suffix, kind, tier, lo, hi in PLAN:
            water = kind == 'fish_shoal'
            ring = (FISH_RINGS if water else RINGS)[tier]
            anchor = luzzu if water else camp
            p = pick(kind, ring, anchor, water, prefer_screen=(suffix == 'quarry_1'))
            if p is None:  # widen
                p = pick(kind, (ring[0] * 0.5, ring[1] * 1.6), anchor, water)
            if p is None:
                print(f'  [warn] M{self.id}: could not place {suffix}', file=sys.stderr)
                continue
            taken.append(p)
            rem = self.rng.randrange(lo, hi + 1, 10)
            nodes.append((prefix + suffix, kind, p[0], p[1], rem, tier))
            if kind == 'quarry':  # quarry benches are cut into Globigerina
                for dy in (-1, 0, 1):
                    for dx in (-1, 0, 1):
                        x, y = p[0] + dx, p[1] + dy
                        if self.in_map(x, y) and self.T[y][x] in 'cst':
                            self.T[y][x] = 'g'
        extras = []
        if s.get('patata'):
            extras += [('patata_1', 'patata', 'starter', 1000, 1100), ('patata_2', 'patata', 'mid', 1200, 1400)]
        if s.get('salini'):
            extras += [('salini_1', 'salini', 'mid', 1000, 1200), ('salini_2', 'salini', 'contested', 1300, 1500)]
        if s.get('frawli'):
            extras += [('frawli_1', 'frawli', 'starter', 3, 3)]
        if self.id == 3:
            extras += [('patata_1', 'patata', 'starter', 1000, 1100)]
        for suffix, kind, tier, lo, hi in extras:
            if kind == 'salini':
                cands = [(x, y) for y in range(self.rows) for x in range(self.cols)
                         if self.T[y][x] in 'al' and self.reach[y][x]]
                cands = [c for c in cands if far_enough(c[0], c[1], 4)]
                cands.sort(key=lambda c: abs(math.hypot(c[0] - camp[0], c[1] - camp[1]) -
                                              (RINGS[tier][0] + RINGS[tier][1]) / 2 * sc))
                p = cands[0] if cands else pick('salini', RINGS[tier], camp, False)
            else:
                ring = RINGS[tier]
                p = pick(kind, ring, camp, False)
            if p is None:
                print(f'  [warn] M{self.id}: could not place {suffix}', file=sys.stderr)
                continue
            taken.append(p)
            nodes.append((prefix + suffix, kind, p[0], p[1], self.rng.randrange(lo, hi + 1, 10) if hi > lo else lo,
                          tier))
        # survivors
        for i, (lon, lat) in enumerate(s.get('survivors', [])):
            tx, ty = self.tile_of(lon, lat)
            p = self.snap(tx, ty, 'water')
            nm = ('survivor_%d' % (i + 1)) if self.id == 6 else ('m5_survivor_%d' % (i + 1))
            nodes.append((nm, 'survivor_raft', p[0], p[1], 1, 'mid'))
        self.nodes = nodes

    def lm_pos(self, ref):
        if ref.startswith('mid:'):
            _, a, b = ref.split(':')
            pa, pb = self.sp[a], self.sp[b]
            return ((pa[0] + pb[0]) / 2, (pa[1] + pb[1]) / 2)
        if ref.startswith('pt:'):
            _, lo, la = ref.split(':')
            return self.tile_of(float(lo), float(la))
        return self.sp[ref]

    def finish(self):
        s = self.s
        # connectivity validation
        camp = self.sp['camp']
        reach = self.reachable(camp)
        bad = [n for n in self.nodes if n[1] not in ('fish_shoal', 'survivor_raft') and not reach[n[3]][n[2]]]
        if bad:
            print(f'  [warn] M{self.id}: unreachable nodes {[b[0] for b in bad]}', file=sys.stderr)
        lm = []
        for ref, dx, dy, label in s.get('landmarks', []):
            x, y = self.lm_pos(ref)
            lm.append((round(x + dx, 2), round(y + dy, 2), label))
        decor = []
        for kind, a, b, t in s.get('decor', []):
            pa, pb = self.sp[a], self.sp[b]
            if kind == 'rombli':
                decor.append((kind, round(pa[0] + (pb[0] - pa[0]) * t, 1), round(pa[1] + (pb[1] - pa[1]) * t, 1)))
            elif kind == 'chain':
                decor.append(('chainA', pa[0], pa[1]))
                decor.append(('chainB', pb[0], pb[1]))
            else:
                decor.append((kind, pa[0], pa[1]))
        self.landmarks, self.decor = lm, decor

    def rows_str(self):
        return [''.join(r) for r in self.T]


def build(mid):
    b = MapBuilder(mid, M[mid])
    b.build_terrain()
    b.build_entities()
    b.finish()
    return b


def ts_str(s):
    return "'" + s.replace('\\', '\\\\').replace("'", "\\'") + "'"


def main():
    out = []
    os.makedirs(os.path.join(ROOT, 'scripts', 'maps_preview'), exist_ok=True)
    only = [int(a) for a in sys.argv[1:]]
    for mid in sorted(M):
        if only and mid not in only:
            continue
        print(f'building map {mid}: {M[mid]["name"]}')
        b = build(mid)
        rs = b.rows_str()
        counts = {}
        for r in rs:
            for ch in r:
                counts[ch] = counts.get(ch, 0) + 1
        print('   tiles:', counts, ' nodes:', len(b.nodes))
        grid = [list(r) for r in rs]
        for n in b.nodes:
            grid[n[3]][n[2]] = {'quarry': 'Q', 'olive_tree': 'O', 'fish_shoal': 'F', 'salini': 'S',
                                 'patata': 'P', 'frawli': 'R', 'survivor_raft': 'V'}[n[1]]
        for name, p in b.sp.items():
            grid[p[1]][p[0]] = {'camp': '@', 'luzzu': 'L', 'temple': 'T'}.get(name, '#')
        with open(os.path.join(ROOT, 'scripts', 'maps_preview', f'mission_{mid}.txt'), 'w') as f:
            f.write(f'# {b.s["name"]}  {b.cols}x{b.rows}\n')
            f.write('\n'.join(''.join(r) for r in grid) + '\n')
        out.append((mid, b, rs))
    if only:
        return
    lines = ['// AUTO-GENERATED by scripts/build_maps.py — do not edit by hand.',
             '// Re-run `python3 scripts/build_maps.py` after changing outlines/specs.', '',
             "export interface RawMapData {", "  id: number;", "  name: string;", "  cols: number;", "  rows: number;",
             "  /** one string per row; chars: w p g c s t v k a l e (see scripts/build_maps.py) */",
             "  tiles: string[];",
             "  /** [id, kind, tx, ty, remaining, tier] */",
             "  nodes: Array<[string, string, number, number, number, string]>;",
             "  spawns: Record<string, [number, number]>;",
             "  landmarks: Array<[number, number, string]>;",
             "  decor: Array<[string, number, number]>;",
             "}", '', 'export const RAW_MAPS: Record<number, RawMapData> = {']
    for mid, b, rs in out:
        lines.append(f'  {mid}: {{')
        lines.append(f'    id: {mid}, name: {ts_str(b.s["name"])}, cols: {b.cols}, rows: {b.rows},')
        lines.append('    tiles: [')
        for r in rs:
            lines.append(f"      '{r}',")
        lines.append('    ],')
        lines.append('    nodes: [')
        for n in b.nodes:
            lines.append(f"      [{ts_str(n[0])}, '{n[1]}', {n[2]}, {n[3]}, {n[4]}, '{n[5]}'],")
        lines.append('    ],')
        lines.append('    spawns: {' + ', '.join(f'{k}: [{v[0]}, {v[1]}]' for k, v in b.sp.items()) + '},')
        lines.append('    landmarks: [')
        for x, y, l in b.landmarks:
            lines.append(f'      [{x}, {y}, {ts_str(l)}],')
        lines.append('    ],')
        lines.append('    decor: [' + ', '.join(f"['{k}', {x}, {y}]" for k, x, y in b.decor) + '],')
        lines.append('  },')
    lines.append('};')
    path = os.path.join(ROOT, 'src', 'data', 'maps', 'mapData.generated.ts')
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'w') as f:
        f.write('\n'.join(lines) + '\n')
    print('wrote', path)


if __name__ == '__main__':
    main()
