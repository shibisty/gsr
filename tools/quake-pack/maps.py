# Планы уровней Quake и Quake II для карт gsr: BSP из .pak игры (v29 / BSP2 — Quake, IBSP v38 — Quake II) →
# полы и стены сверху (tools/vtmb-pack/bspmap.py: raster, levels, layer) → <игра>-maps.gsvpack (версия quake-maps-1).
# Координаты плана — мировые координаты Quake (Z вверх, scale 1). Ключ карты — имя .bsp; одноимённые карты разных
# дополнений (start) — «имя@папка», различаются по message у worldspawn (title).
#   python3 maps.py <выход.gsvpack> <папка>=<pak> [<папка>=<pak> …]
import os, sys, json, zlib, struct, re
import numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'vtmb-pack'))
import bspmap

SKIP_MAP = re.compile(r'^(b_.*|runit\d+|.*dm\d*|ctf\d*|q2dm\d+|xdm\d+|e5dm|base64|.*_ctf\d*)$')

def pak_bsps(path):
    f = open(path, 'rb'); h = f.read(12); assert h[:4] == b'PACK', path
    o, n = struct.unpack('<ii', h[4:]); f.seek(o); d = f.read(n)
    for i in range(n // 64):
        name = d[i * 64:i * 64 + 56].split(b'\0')[0].decode('latin1'); fo, fl = struct.unpack_from('<ii', d, i * 64 + 56)
        if name.startswith('maps/') and name.endswith('.bsp') and '/' not in name[5:]:
            f.seek(fo); yield name[5:-4], f.read(fl)

def entities(t):
    out = []
    for m in re.finditer(r'\{([^{}]*)\}', t):
        e = {}
        for k, v in re.findall(r'"([^"]*)"\s+"([^"]*)"', m.group(1)): e.setdefault(k, v)
        out.append(e)
    return out

# Не пол и не стены: небо, триггеры, клипы, жидкости (поверхность воды закрыла бы дно), подсказки.
Q1_SKIP = re.compile(r'^(sky|trigger|clip|hint|skip|\*|waterskip|lavaskip|slimeskip)', re.I)
Q2_SKIP = 0x4 | 0x8 | 0x80 | 0x100 | 0x200  # SKY, WARP, NODRAW, HINT, SKIP
# Брашевые сущности, которые рисуются как часть плана (платформы, стены, лифты); двери — нет (они объекты карты).
SOLID_MODELS = {'func_wall', 'func_plat', 'func_episodegate', 'func_bossgate', 'func_illusionary', 'func_train', 'func_rotating', 'func_object'}

def load_bsp(b):
    magic = b[:4]
    if magic == b'IBSP':
        assert struct.unpack_from('<i', b, 4)[0] == 38
        ls = [struct.unpack_from('<2i', b, 8 + 8 * i) for i in range(19)]
        L = lambda i: b[ls[i][0]:ls[i][0] + ls[i][1]]
        ents = entities(L(0).decode('latin1', 'replace'))
        planes = np.frombuffer(L(1), dtype=np.dtype([('n', '<f4', 3), ('d', '<f4'), ('t', '<i4')]))
        verts = np.frombuffer(L(2), dtype='<f4').reshape(-1, 3)
        ti = np.frombuffer(L(5), dtype=np.dtype([('v', '<f4', 8), ('flags', '<i4'), ('value', '<i4'), ('tex', 'S32'), ('next', '<i4')]))
        fd = np.frombuffer(L(6), dtype=np.dtype([('plane', '<u2'), ('side', '<i2'), ('fe', '<i4'), ('ne', '<i2'), ('ti', '<i2'), ('st', 'u1', 4), ('lo', '<i4')]))
        edges = np.frombuffer(L(11), dtype='<u2').reshape(-1, 2)
        surf = np.frombuffer(L(12), dtype='<i4')
        models = np.frombuffer(L(13), dtype=np.dtype([('mins', '<f4', 3), ('maxs', '<f4', 3), ('org', '<f4', 3), ('head', '<i4'), ('ff', '<i4'), ('nf', '<i4')]))
        skip = lambda t: t < 0 or (ti[t]['flags'] & Q2_SKIP) or ti[t]['tex'].lower().startswith((b'trigger', b'clip'))
    else:
        v = struct.unpack_from('<i', b, 0)[0]
        bsp2 = magic == b'BSP2'
        assert v == 29 or bsp2, magic
        ls = [struct.unpack_from('<2i', b, 4 + 8 * i) for i in range(15)]
        L = lambda i: b[ls[i][0]:ls[i][0] + ls[i][1]]
        ents = entities(L(0).decode('latin1', 'replace'))
        planes = np.frombuffer(L(1), dtype=np.dtype([('n', '<f4', 3), ('d', '<f4'), ('t', '<i4')]))
        verts = np.frombuffer(L(3), dtype='<f4').reshape(-1, 3)
        tx = L(2); nt = struct.unpack_from('<i', tx, 0)[0]; names = []
        for i in range(nt):
            o = struct.unpack_from('<i', tx, 4 + 4 * i)[0]
            names.append(tx[o:o + 16].split(b'\0')[0].decode('latin1') if o >= 0 else '')
        ti = np.frombuffer(L(6), dtype=np.dtype([('v', '<f4', 8), ('mip', '<i4'), ('flags', '<i4')]))
        if bsp2:
            fd = np.frombuffer(L(7), dtype=np.dtype([('plane', '<i4'), ('side', '<i4'), ('fe', '<i4'), ('ne', '<i4'), ('ti', '<i4'), ('st', 'u1', 4), ('lo', '<i4')]))
            edges = np.frombuffer(L(12), dtype='<u4').reshape(-1, 2)
        else:
            fd = np.frombuffer(L(7), dtype=np.dtype([('plane', '<u2'), ('side', '<i2'), ('fe', '<i4'), ('ne', '<i2'), ('ti', '<i2'), ('st', 'u1', 4), ('lo', '<i4')]))
            edges = np.frombuffer(L(12), dtype='<u2').reshape(-1, 2)
        surf = np.frombuffer(L(13), dtype='<i4')
        models = np.frombuffer(L(14), dtype=np.dtype([('mins', '<f4', 3), ('maxs', '<f4', 3), ('org', '<f4', 3), ('head', '<i4', 4), ('vl', '<i4'), ('ff', '<i4'), ('nf', '<i4')]))
        def skip(t):
            if t < 0: return True
            m = ti[t]['mip']
            return 0 <= m < len(names) and bool(Q1_SKIP.match(names[m]))
    want = {0}
    for e in ents:
        mdl = e.get('model', '')
        if e.get('classname') in SOLID_MODELS and mdl.startswith('*'):
            try: want.add(int(mdl[1:]))
            except ValueError: pass
    faces = []
    for mi in sorted(want):
        if mi >= len(models): continue
        m = models[mi]
        for i in range(int(m['ff']), int(m['ff'] + m['nf'])):
            f = fd[i]
            if skip(int(f['ti'])): continue
            idx = []
            for k in range(int(f['fe']), int(f['fe'] + f['ne'])):
                s = int(surf[k]); idx.append(edges[s][0] if s >= 0 else edges[-s][1])
            n = planes[int(f['plane'])]['n'] * (-1 if f['side'] else 1)
            faces.append((verts[idx].astype(np.float64), n))
    return faces, ents

def main(out, srcs):
    maps, blobs = {}, []
    def blob(b): blobs.append(bytes(b)); return len(blobs) - 1
    for src in srcs:
        mod, pak = src.split('=', 1)
        for name, b in pak_bsps(pak):
            if SKIP_MAP.match(name): continue
            key = name if name not in maps and not (name == 'start' and mod != 'id1' and mod != 'baseq2') else f'{name}@{mod}'
            faces, ents = load_bsp(b)
            if not faces: print('empty', name); continue
            r = bspmap.raster(faces, ents, maxdim=448)
            if not len(r['fz']): print('no floor', name); continue
            lv = bspmap.levels(r)
            z0, z1 = float(np.floor(r['fz'].min())), float(np.ceil(r['fz'].max()))
            L = []
            for cut in lv:
                top, wall, prop = bspmap.layer(r, cut)
                q = np.where(top > -1e8, np.clip(np.round((top - z0) / max(1, z1 - z0) * 253) + 1, 1, 254), 0).astype(np.uint8)
                d = q.astype(np.int16); d[:, 1:] -= q[:, :-1].astype(np.int16)
                L.append({'z': int(cut), 'floor': blob((d & 255).astype(np.uint8).tobytes()), 'wall': blob(np.packbits(wall.reshape(-1)).tobytes()), 'area': int((q > 0).sum())})
            world = next((e for e in ents if e.get('classname') == 'worldspawn'), {})
            maps[key] = {'file': f'{mod}/maps/{name}.bsp', 'title': world.get('message', '').replace('\n', ' ').strip(), 'cell': r['cell'],
                         'x0': round(float(r['lo'][0]), 1), 'y1': round(float(r['hi'][1]), 1), 'cols': r['W'], 'rows': r['H'], 'z0': z0, 'z1': z1, 'levels': L}
            print(key, r['cell'], r['W'], r['H'], [l['z'] for l in L], maps[key]['title'][:40], flush=True)
    meta = {'version': 'quake-maps-1', 'scale': 1, 'maps': maps}
    parts = [json.dumps(meta, separators=(',', ':'), ensure_ascii=False).encode()] + blobs
    with open(out, 'wb') as fo:
        fo.write(b'GSVPACK1' + struct.pack('<I', len(parts)))
        for p in parts:
            z = zlib.compress(p, 9); fo.write(struct.pack('<II', len(p), len(z))); fo.write(z)
    print('maps', len(maps), 'bytes', os.path.getsize(out))

if __name__ == '__main__': main(sys.argv[1], sys.argv[2:])
