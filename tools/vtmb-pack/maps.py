# Набор карт VTMB: слои «пол под срезом» и стены по BSP (Unofficial_Patch/maps, иначе Vampire/maps) → vtmb-maps.gsvpack.
# python3 maps.py <папка игры> <выход.gsvpack>
import os, sys, json, zlib, struct, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bspmap import load, layer, levels as find_levels, static_props, prop_boxes, prop_cells, lumps
import bspmap

def area_bounds(faces, ents):
    org = []
    for e in ents:
        if e.get('classname') in ('sky_camera', 'worldspawn') or 'origin' not in e: continue
        try: org.append([float(x) for x in e['origin'].split()[:3]])
        except ValueError: pass
    allv = np.concatenate([v for v, n in faces]); lo, hi = allv.min(0), allv.max(0)
    if len(org) >= 8:
        o = np.array(org); elo, ehi = np.percentile(o, 2, 0) - 768, np.percentile(o, 98, 0) + 768
        lo, hi = np.maximum(lo, elo), np.minimum(hi, ehi)
    return lo, hi

def raster(faces, ents, maxdim=448):
    lo, hi = area_bounds(faces, ents)
    # переиспользуем растеризацию bspmap с заданной областью
    bspmap_lo_hi = (lo, hi)
    span = max(hi[0] - lo[0], hi[1] - lo[1]); cell = max(16, int(np.ceil(span / maxdim / 8) * 8))
    ents2 = [{'classname': 'x', 'origin': f'{lo[0]+1024} {lo[1]+1024} {lo[2]+1024}'}, {'classname': 'x', 'origin': f'{hi[0]-1024} {hi[1]-1024} {hi[2]-1024}'}]
    return bspmap.raster(faces, ents2, cell=cell)

def vpk_index(root):
    import glob
    idx = {}
    for f in sorted(glob.glob(os.path.join(root, 'Vampire', 'pack*.vpk'))):
        try:
            fh = open(f, 'rb'); fh.seek(-9, 2); n, off = struct.unpack('<II', fh.read(8)); fh.seek(off); d = fh.read(); p = 0
            for i in range(n):
                l = struct.unpack_from('<I', d, p)[0]; nm = d[p+4:p+4+l].rstrip(b'\0').decode('latin1').lower().replace('\\', '/'); o, s_ = struct.unpack_from('<II', d, p+4+l); p += 12 + l
                idx[nm] = (f, o, s_)
        except Exception as e: print('vpk', f, e)
    return idx

BOUNDS = {}
def mdl_bounds(root, idx, name):
    # VTMB MDL v2531: hull min @180, max @192 (3 float); свободные файлы Unofficial_Patch важнее архивов
    if name in BOUNDS: return BOUNDS[name]
    h = None
    loose = os.path.join(root, 'Unofficial_Patch', name)
    if os.path.isfile(loose): h = open(loose, 'rb').read(204)
    elif name in idx:
        f, o, s_ = idx[name]; fh = open(f, 'rb'); fh.seek(o); h = fh.read(204)
    bb = None
    if h and len(h) >= 204 and h[:4] == b'IDST':
        a = struct.unpack_from('<3f', h, 180); c = struct.unpack_from('<3f', h, 192)
        if all(abs(v) < 1e5 for v in a + c) and all(c[k] >= a[k] for k in range(3)): bb = (a, c)
    BOUNDS[name] = bb
    return bb

def main(root, out):
    idx = vpk_index(root)
    md = os.path.join(root, 'Unofficial_Patch', 'maps'); vd = os.path.join(root, 'Vampire', 'maps')
    names = {}
    for d in (vd, md):
        if os.path.isdir(d):
            for f in os.listdir(d):
                if f.lower().endswith('.bsp'): names[f[:-4].lower()] = os.path.join(d, f)
    maps, blobs = {}, []
    def blob(b):
        blobs.append(bytes(b)); return len(blobs) - 1
    for name in sorted(names):
        try:
            faces, ents, models = load(names[name])
        except Exception as e:
            print('skip', name, e); continue
        if not faces: continue
        r = raster(faces, ents)
        props = static_props(open(names[name], 'rb').read(), lumps(open(names[name], 'rb').read()))
        for e in ents:
            if e.get('classname', '').startswith(('prop_physics', 'prop_dynamic')) and e.get('model', '').endswith('.mdl') and 'origin' in e:
                try: props.append((e['model'].lower().replace('\\', '/'), tuple(float(v) for v in e['origin'].split()[:3]), tuple(float(v) for v in e.get('angles', '0 0 0').split()[:3])))
                except ValueError: pass
        bounds = {m: mdl_bounds(root, idx, m) for m in set(p[0] for p in props)}
        r['props'] = prop_cells(r, prop_boxes(props, bounds))
        if not len(r['fz']): print('empty', name); continue
        lv = find_levels(r)
        z0, z1 = float(np.floor(r['fz'].min())), float(np.ceil(r['fz'].max()))
        L = []
        for cut in lv:
            top, wall, prop = layer(r, cut)
            q = np.where(top > -1e8, np.clip(np.round((top - z0) / max(1, z1 - z0) * 253) + 1, 1, 254), 0).astype(np.uint8)
            # разности по строке: сжимаются лучше
            d = q.astype(np.int16); d[:, 1:] -= q[:, :-1].astype(np.int16)
            L.append({'z': int(cut), 'floor': blob((d & 255).astype(np.uint8).tobytes()), 'wall': blob(np.packbits(wall.reshape(-1)).tobytes()), 'prop': blob(np.packbits(prop.reshape(-1)).tobytes()),
                      'area': int((q > 0).sum())})
        def mbox(mi, e):
            m = models[mi]
            try: o = np.array([float(v) for v in e.get('origin', '0 0 0').split()[:3]])
            except ValueError: o = np.zeros(3)
            return [round(float(x), 1) for x in (m['mins'] + m['maxs']) / 2 + o]
        changes, marks = [], []
        lm = {e.get('targetname'): e.get('origin') for e in ents if e.get('classname') == 'info_landmark'}
        for e in ents:
            c = e.get('classname', '')
            if c == 'trigger_changelevel' and e.get('map') and e.get('model', '').startswith('*'):
                try: changes.append({'map': e['map'].lower(), 'landmark': e.get('landmark', ''), 'pos': mbox(int(e['model'][1:]), e)})
                except (ValueError, IndexError): pass
            elif c == 'info_player_start' and 'origin' in e:
                marks.append({'kind': 'start', 'pos': [float(x) for x in e['origin'].split()[:3]]})
        maps[name] = {'cell': r['cell'], 'x0': round(float(r['lo'][0]), 1), 'y1': round(float(r['hi'][1]), 1), 'cols': r['W'], 'rows': r['H'], 'z0': z0, 'z1': z1,
                      'levels': L, 'changes': changes, 'marks': marks}
        print(name, r['cell'], r['W'], r['H'], [l['z'] for l in L], len(changes), 'props', len(r['props']), flush=True)
    meta = {'version': 'vtmb-maps-2', 'maps': maps}
    parts = [json.dumps(meta, separators=(',', ':')).encode()] + blobs
    with open(out, 'wb') as f:
        f.write(b'GSVPACK1' + struct.pack('<I', len(parts)))
        for p in parts:
            z = zlib.compress(p, 9); f.write(struct.pack('<II', len(p), len(z))); f.write(z)
    print('maps', len(maps), 'blobs', len(blobs), 'bytes', os.path.getsize(out))

if __name__ == '__main__': main(sys.argv[1], sys.argv[2])
