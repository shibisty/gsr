# Планы уровней Penumbra / Amnesia для карт gsr: растры .plan (gmv/tools/hpl-plan.ts — геометрия загрузчиками gmv,
# сверху полы и стены, координаты HPL → план: X = x·40, Y = −z·40, Z = y·40) → этажи-срезы и слои, как у VTMB
# (tools/vtmb-pack/bspmap.py: levels, layer) → <игра>-maps.gsvpack (версия hpl-maps-1).
#   python3 maps.py <папка .plan> <выход.gsvpack>
import os, sys, json, zlib, struct, glob
import numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'vtmb-pack'))
import bspmap

def read_plan(path):
    b = open(path, 'rb').read(); nl = b.index(b'\n'); h = json.loads(b[:nl]); p = nl + 1
    fc = np.frombuffer(b, '<i4', h['nf'], p).astype(np.int64); p += 4 * h['nf']
    fz = np.frombuffer(b, '<f4', h['nf'], p).astype(np.float64); p += 4 * h['nf']
    w = np.frombuffer(b, '<f4', h['nw'], p); walls = []; i = 0
    while i < len(w):
        n = int(w[i]); walls.append((w[i + 3:i + 3 + n].astype(np.int64), float(w[i + 1]), float(w[i + 2]))); i += 3 + n
    r = dict(lo=np.array(h['lo']), hi=np.array(h['hi']), cell=h['cell'], W=h['W'], H=h['H'], fc=fc, fz=fz, walls=walls)
    return h, r

def main(src, out):
    maps, blobs = {}, []
    def blob(b): blobs.append(bytes(b)); return len(blobs) - 1
    for f in sorted(glob.glob(os.path.join(src, '*.plan'))):
        h, r = read_plan(f)
        if not len(r['fz']): print('empty', h['name']); continue
        lv = bspmap.levels(r)
        z0, z1 = float(np.floor(r['fz'].min())), float(np.ceil(r['fz'].max()))
        L = []
        for cut in lv:
            top, wall, prop = bspmap.layer(r, cut)
            q = np.where(top > -1e8, np.clip(np.round((top - z0) / max(1, z1 - z0) * 253) + 1, 1, 254), 0).astype(np.uint8)
            d = q.astype(np.int16); d[:, 1:] -= q[:, :-1].astype(np.int16)
            L.append({'z': int(cut), 'floor': blob((d & 255).astype(np.uint8).tobytes()), 'wall': blob(np.packbits(wall.reshape(-1)).tobytes()), 'area': int((q > 0).sum())})
        maps[h['name']] = {'file': h['file'], 'cell': r['cell'], 'x0': round(float(r['lo'][0]), 1), 'y1': round(float(r['hi'][1]), 1),
                           'cols': r['W'], 'rows': r['H'], 'z0': z0, 'z1': z1, 'levels': L}
        print(h['name'], r['cell'], r['W'], r['H'], [l['z'] for l in L], flush=True)
    meta = {'version': 'hpl-maps-1', 'scale': 40, 'maps': maps}
    parts = [json.dumps(meta, separators=(',', ':')).encode()] + blobs
    with open(out, 'wb') as fo:
        fo.write(b'GSVPACK1' + struct.pack('<I', len(parts)))
        for p in parts:
            z = zlib.compress(p, 9); fo.write(struct.pack('<II', len(p), len(z))); fo.write(z)
    print('maps', len(maps), 'bytes', os.path.getsize(out))

if __name__ == '__main__': main(sys.argv[1], sys.argv[2])
