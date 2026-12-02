# Набор карт DOOM 3 (основная игра, Resurrection of Evil, The Lost Mission) из DOOM 3: BFG Edition:
# geometry .bproc (generated/maps/game/<карта>.bproc в base/maps/<карта>.resources) + сущности .map → слои
# «пол под срезом» и стены, как у VTMB (tools/vtmb-pack/bspmap.py), → doom3-maps.gsvpack.
# python3 maps.py <папка base игры (maps/*.resources, strings/english.lang)> <выход.gsvpack> [карта,карта…]
# Названия мест (#str_…) — из strings/english.lang; в наборе — таблица strings только для использованных строк.
import os, sys, re, json, zlib, struct, glob, math
import numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'vtmb-pack'))
import bspmap

HIDE = re.compile(r'^textures/(common|editor|skies)/|^textures/sfx/black$|^textures/flares/|^textures/smf/|/(nodraw|caulk|clip|trigger)$|/(stars?|skies|sky)(/|_)|^textures/decals/|flare|^textures/particles/')

def half(h):
    s = (h >> 15) & 1; e = (h >> 10) & 31; m = h & 1023
    if e == 0: v = m / 1024 * 2 ** -14
    elif e == 31: v = float('inf')
    else: v = (1 + m / 1024) * 2 ** (e - 15)
    return -v if s else v

class R:
    def __init__(s, b): s.b = b; s.p = 0
    def i32(s): v = struct.unpack_from('>i', s.b, s.p)[0]; s.p += 4; return v
    def u32(s): v = struct.unpack_from('>I', s.b, s.p)[0]; s.p += 4; return v
    def boolean(s): v = s.b[s.p]; s.p += 1; return v != 0
    def skip(s, n): s.p += n
    def str(s):
        n = struct.unpack_from('<i', s.b, s.p)[0]
        if n < 0 or n > 4096: raise ValueError('string %d' % n)
        v = s.b[s.p + 4:s.p + 4 + n].decode('latin1'); s.p += 4 + n; return v

def read_model(r, name):
    if r.u32() != 0x42524D6C: raise ValueError('BRM ' + name)
    r.skip(8); ns = r.i32(); surfs = []
    for _ in range(ns):
        r.skip(4); mat = r.str().lower()
        if not r.boolean(): continue
        r.skip(24 + 4 + 4)
        nv = r.i32(); inf = r.i32(); pos = None
        if inf > 0:
            a = np.frombuffer(r.b, dtype=np.uint8, count=nv * 32, offset=r.p).reshape(nv, 32)
            pos = a[:, :12].copy().view('<f4').reshape(nv, 3).astype(np.float64)
            r.p += nv * 32
        sv = r.i32()
        if sv > 0: r.skip(sv * 16)
        ni = r.i32(); idx = None
        if ni > 0: idx = np.frombuffer(r.b, dtype='>u2', count=ni, offset=r.p).astype(np.int64); r.p += ni * 2
        if r.i32() > 0: r.skip(ni * 2)
        m = r.i32()
        if m > 0: r.skip(m * 4)
        d = r.i32()
        if d > 0: r.skip(d * 8)
        se = r.i32()
        if se > 0: r.skip(se * 8)
        if r.boolean(): r.skip(nv * 16)
        r.skip(12)
        if pos is not None and idx is not None: surfs.append((mat, pos, idx))
    r.skip(24 + 12); r.str(); r.skip(9)
    return surfs

def parse_bproc(b):
    r = R(b)
    if r.u32() != 0x50524F01: raise ValueError('not bproc')
    n = r.i32(); r.str(); r.skip(8); models = {}
    for _ in range(n):
        t = r.str().lower()
        if t in ('model', 'shadowmodel'):
            nm = r.str(); s = read_model(r, nm)
            if not nm.lower().startswith('_prelight'): models[nm.lower()] = s
        elif t == 'interareaportals':
            r.skip(4); np_ = r.i32()
            for _ in range(np_): pts = r.i32(); r.skip(8 + pts * 12)
        elif t == 'nodes': r.skip(r.i32() * 24)
        else: raise ValueError('entry ' + t)
    return models

TOK = re.compile(rb'"((?:[^"\\]|\\.)*)"|(//[^\n]*)|(\{)|(\})|(\S+)')
def map_entities(b):
    # верхние блоки { "k" "v" … } — вложенные (браши, патчи) пропускаются
    ents, depth, cur, key = [], 0, None, None
    for m in TOK.finditer(b):
        q, com, op, cl, w = m.groups()
        if com: continue
        if op:
            depth += 1
            if depth == 1: cur, key = {}, None
            continue
        if cl:
            if depth == 1 and cur is not None: ents.append(cur); cur = None
            depth -= 1; continue
        if depth == 1 and q is not None:
            s = q.decode('latin1')
            if key is None: key = s
            else: cur[key.lower()] = s; key = None
    return ents

def ent_matrix(e):
    if 'rotation' in e:
        v = [float(x) for x in e['rotation'].split()[:9]]
        return np.array(v).reshape(3, 3)  # строки — оси, точка = Σ v_k * row_k
    a = math.radians(float(e.get('angle', '0') or 0))
    c, s = math.cos(a), math.sin(a)
    return np.array([[c, s, 0], [-s, c, 0], [0, 0, 1]])

def faces_of(models, ents):
    faces = []
    def add(surfs, M=None, o=None):
        for mat, pos, idx in surfs:
            if HIDE.search(mat): continue
            P = pos if M is None else pos @ M + o
            tri = P[idx.reshape(-1, 3)]
            # треугольники id Tech 4 — по часовой спереди: нормаль = (b−a)×(c−a) со знаком минус
            n = -np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0])
            ln = np.linalg.norm(n, axis=1); ok = ln > 1e-6
            for t, nn, l in zip(tri[ok], n[ok], ln[ok]): faces.append((t, nn / l))
    for k, s in models.items():
        if k.startswith('_area'): add(s)
    for e in ents:
        m = e.get('model', '').lower()
        if e.get('classname') in ('func_static',) and m in models and m == e.get('name', '').lower():
            try: o = np.array([float(x) for x in e.get('origin', '0 0 0').split()[:3]])
            except ValueError: continue
            add(models[m], ent_matrix(e), o)
    return faces

def area_bounds(faces, ents):
    org = []
    for e in ents:
        if e.get('classname') in ('worldspawn',) or 'origin' not in e: continue
        if not e.get('classname', '').startswith(('info_player', 'monster_', 'item_', 'ammo_', 'weapon_', 'info_location', 'func_door', 'char_', 'path_', 'trigger_', 'light')): continue
        try: org.append([float(x) for x in e['origin'].split()[:3]])
        except ValueError: pass
    allv = np.concatenate([v for v, n in faces]); lo, hi = allv.min(0), allv.max(0)
    if len(org) >= 8:
        o = np.array(org); elo, ehi = np.percentile(o, 1, 0) - 768, np.percentile(o, 99, 0) + 768
        lo, hi = np.maximum(lo, elo), np.minimum(hi, ehi)
    return lo, hi

def raster(faces, ents, maxdim=512):
    lo, hi = area_bounds(faces, ents)
    span = max(hi[0] - lo[0], hi[1] - lo[1]); cell = max(16, int(np.ceil(span / maxdim / 8) * 8))
    ents2 = [{'classname': 'x', 'origin': f'{lo[0]+1024} {lo[1]+1024} {lo[2]+1024}'}, {'classname': 'x', 'origin': f'{hi[0]-1024} {hi[1]-1024} {hi[2]-1024}'}]
    return bspmap.raster(faces, ents2, cell=cell)

def sources(root):
    # распакованные папки <карта>/<карта>.bproc или .resources
    out = {}
    for f in sorted(glob.glob(os.path.join(root, 'maps', '*', '*.bproc'))):
        m = os.path.basename(f)[:-6].lower(); mp = f[:-6] + '.map'
        out[m] = (lambda f=f, mp=mp: (open(f, 'rb').read(), open(mp, 'rb').read() if os.path.exists(mp) else b''))
    for f in sorted(glob.glob(os.path.join(root, 'maps', '*.resources'))):
        m = os.path.basename(f)[:-10].lower()
        if m in out: continue
        def rd(f=f, m=m):
            fh = open(f, 'rb'); magic, toff, tlen = struct.unpack('>III', fh.read(12)); fh.seek(toff); t = fh.read(tlen)
            n = struct.unpack_from('>I', t, 0)[0]; p = 4; got = {}
            for _ in range(n):
                l = struct.unpack_from('<I', t, p)[0]; name = t[p+4:p+4+l].decode('latin1').lower(); p += 4 + l
                off, size = struct.unpack_from('>II', t, p); p += 8
                if name.endswith(f'/{m}.bproc') and 'generated/maps/' in name: got['b'] = (off, size)
                elif name.endswith(f'/{m}.map') and name.startswith('maps/'): got['m'] = (off, size)
            def rd2(k):
                if k not in got: return b''
                fh.seek(got[k][0]); return fh.read(got[k][1])
            return rd2('b'), rd2('m')
        out[m] = rd
    return out

def origin(e):
    try: return [round(float(x), 1) for x in e['origin'].split()[:3]]
    except (KeyError, ValueError): return None

def lang(root):
    p = os.path.join(root, 'strings', 'english.lang')
    if not os.path.exists(p): return {}
    t = open(p, 'rb').read().decode('utf-8', 'replace')
    return {k.lower(): v.replace('\\n', '\n') for k, v in re.findall(r'"(#str_\d+)"\s+"((?:[^"\\]|\\.)*)"', t)}

def main(root, out, only=None):
    import pickle
    maps, blobs = {}, []
    strs = lang(root); used = {}
    # кэш по картам (рядом с выходом): сборку можно прерывать и продолжать
    cache = out + '.cache'; os.makedirs(cache, exist_ok=True)
    def blob(b): blobs.append(bytes(b)); return len(blobs) - 1
    for name, rd in sources(root).items():
        if only and name not in only: continue
        if re.match(r'^(d3dm|d3ctf|d3xpdm)', name): continue  # сетевые карты — сейвов нет
        cf = os.path.join(cache, name + '.pkl')
        if os.path.exists(cf):
            info, bl, u = pickle.load(open(cf, 'rb')); base = len(blobs); blobs.extend(bl); used.update(u)
            for L in info['levels']: L['floor'] += base; L['wall'] += base
            maps[name] = info; continue
        b0 = len(blobs); u0 = dict(used)
        try:
            bp, mp = rd()
            if not bp: print('skip', name, 'no bproc'); continue
            models = parse_bproc(bp); ents = map_entities(mp) if mp else []
        except Exception as e:
            print('skip', name, e); continue
        faces = faces_of(models, ents)
        if not faces: continue
        r = raster(faces, ents)
        if not len(r['fz']): print('empty', name); continue
        lv = bspmap.levels(r)
        z0, z1 = float(np.floor(r['fz'].min())), float(np.ceil(r['fz'].max()))
        L = []
        for cut in lv:
            top, wall, prop = bspmap.layer(r, cut)
            q = np.where(top > -1e8, np.clip(np.round((top - z0) / max(1, z1 - z0) * 253) + 1, 1, 254), 0).astype(np.uint8)
            d = q.astype(np.int16); d[:, 1:] -= q[:, :-1].astype(np.int16)
            L.append({'z': int(cut), 'floor': blob((d & 255).astype(np.uint8).tobytes()), 'wall': blob(np.packbits(wall.reshape(-1)).tobytes()), 'area': int((q > 0).sum())})
        changes, marks = [], []
        for e in ents:
            c = e.get('classname', ''); o = origin(e)
            if o is None: continue
            if c == 'target_endlevel' and e.get('nextmap'): changes.append({'map': e['nextmap'].lower().replace('game/', ''), 'landmark': '', 'pos': o})
            elif c == 'info_player_start': marks.append({'kind': 'start', 'pos': o})
            elif c == 'info_location':
                nm = e.get('location') or e.get('name', '')
                if nm.lower().startswith('#str_') and nm.lower() in strs: used[nm.lower()] = strs[nm.lower()]
                marks.append({'kind': 'location', 'pos': o, 'name': nm})
        maps[name] = {'cell': r['cell'], 'x0': round(float(r['lo'][0]), 1), 'y1': round(float(r['hi'][1]), 1), 'cols': r['W'], 'rows': r['H'], 'z0': z0, 'z1': z1,
                      'levels': L, 'changes': changes, 'marks': marks}
        print(name, r['cell'], r['W'], r['H'], [l['z'] for l in L], len(changes), len(marks), flush=True)
        info = json.loads(json.dumps(maps[name]))
        for L2 in info['levels']: L2['floor'] -= b0; L2['wall'] -= b0
        pickle.dump((info, blobs[b0:], {k: v for k, v in used.items() if k not in u0}), open(cf, 'wb'))
    meta = {'version': 'doom3-maps-1', 'maps': maps, 'strings': used}
    parts = [json.dumps(meta, separators=(',', ':')).encode()] + blobs
    with open(out, 'wb') as f:
        f.write(b'GSVPACK1' + struct.pack('<I', len(parts)))
        for p in parts:
            z = zlib.compress(p, 9); f.write(struct.pack('<II', len(p), len(z))); f.write(z)
    print('maps', len(maps), 'blobs', len(blobs), 'bytes', os.path.getsize(out))

if __name__ == '__main__': main(sys.argv[1], sys.argv[2], set(sys.argv[3].split(',')) if len(sys.argv) > 3 else None)
