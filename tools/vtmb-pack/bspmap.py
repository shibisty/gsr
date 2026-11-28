# Разбор BSP v17 (VTMB) → слои карты сверху: высота пола под срезом и стены. python3 bspmap.py <bsp> <out.npz|png>
import struct, sys, re, numpy as np
SKIP = 0x4 | 0x2 | 0x80 | 0x100 | 0x200 | 0x8  # SKY, SKY2D, NODRAW, HINT, SKIP, WARP? (8 = warp: вода — оставим?)
SKIP = 0x4 | 0x2 | 0x80 | 0x100 | 0x200
def lumps(b):
    assert b[:4] == b'VBSP', b[:4]
    return [struct.unpack_from('<4i', b, 8 + 16 * i) for i in range(64)]
def L(b, ls, i): o, n = ls[i][0], ls[i][1]; return b[o:o + n]
def entities(b, ls):
    t = L(b, ls, 0).decode('latin1', 'replace'); out = []
    for m in re.finditer(r'\{([^{}]*)\}', t):
        e = {}
        for k, v in re.findall(r'"([^"]*)"\s+"([^"]*)"', m.group(1)): e.setdefault(k, v)
        out.append(e)
    return out
def load(path):
    b = open(path, 'rb').read(); ls = lumps(b)
    planes = np.frombuffer(L(b, ls, 1), dtype=np.dtype([('n', '<f4', 3), ('d', '<f4'), ('t', '<i4')]))
    verts = np.frombuffer(L(b, ls, 3), dtype='<f4').reshape(-1, 3)
    texinfo = np.frombuffer(L(b, ls, 6), dtype=np.dtype([('v', '<f4', 16), ('flags', '<i4'), ('td', '<i4')]))
    fb = L(b, ls, 7); FS = 104; nf = len(fb) // FS
    assert len(fb) % FS == 0, len(fb) % FS
    edges = np.frombuffer(L(b, ls, 12), dtype='<u2').reshape(-1, 2)
    surf = np.frombuffer(L(b, ls, 13), dtype='<i4')
    models = np.frombuffer(L(b, ls, 14), dtype=np.dtype([('mins', '<f4', 3), ('maxs', '<f4', 3), ('org', '<f4', 3), ('head', '<i4'), ('ff', '<i4'), ('nf', '<i4')]))
    dinfo = L(b, ls, 26); dverts = np.frombuffer(L(b, ls, 33), dtype='<f4').reshape(-1, 5)
    faces = []
    m0 = models[0]
    for i in range(m0['ff'], m0['ff'] + m0['nf']):
        o = i * FS
        pn, side = struct.unpack_from('<HB', fb, o + 32); fe, ne, ti, di = struct.unpack_from('<ihhh', fb, o + 36)
        if ti < 0 or texinfo[ti]['flags'] & SKIP: continue
        idx = []
        for k in range(fe, fe + ne):
            s = surf[k]; idx.append(edges[s][0] if s >= 0 else edges[-s][1])
        n = planes[pn]['n'] * (-1 if side else 1)
        if di >= 0 and ne == 4 and (di + 1) * 176 <= len(dinfo):
            faces.extend(displacement(verts[idx], dinfo, di, dverts)); continue
        faces.append((verts[idx], n))
    return faces, entities(b, ls), models

def displacement(corners, dinfo, di, dverts):
    # сетка смещения: углы базовой грани от startPosition, вершина = билинейная точка + vec * dist
    sp = np.array(struct.unpack_from('<3f', dinfo, di * 176)); vs, power = struct.unpack_from('<i', dinfo, di * 176 + 12)[0], struct.unpack_from('<i', dinfo, di * 176 + 20)[0]
    k = int(np.argmin(((corners - sp) ** 2).sum(1))); c = np.roll(corners, -k, axis=0)
    n = (1 << power) + 1
    if vs < 0 or vs + n * n > len(dverts): return [(corners, np.array([0, 0, 1.0]))]
    dv = dverts[vs:vs + n * n]
    t = np.linspace(0, 1, n)
    grid = np.zeros((n, n, 3))
    for r in range(n):
        a = c[0] + (c[1] - c[0]) * t[r]; b2 = c[3] + (c[2] - c[3]) * t[r]
        for q in range(n):
            v = dv[r * n + q]; grid[r, q] = a + (b2 - a) * t[q] + v[:3] * v[3]
    out = []
    for r in range(n - 1):
        for q in range(n - 1):
            for tri in ((grid[r, q], grid[r + 1, q], grid[r + 1, q + 1]), (grid[r, q], grid[r + 1, q + 1], grid[r, q + 1])):
                tv = np.array(tri); nn = np.cross(tv[1] - tv[0], tv[2] - tv[0]); l = np.linalg.norm(nn)
                if l < 1e-6: continue
                nn = nn / l
                if nn[2] < 0: nn = -nn
                out.append((tv, nn))
    return out

def static_props(b, ls):
    # игровой lump 'prps': словарь моделей (128 байт на имя), листья, затем записи (origin, angles, номер модели)
    gl = L(b, ls, 35)
    if len(gl) < 4: return []
    cnt = struct.unpack_from('<i', gl, 0)[0]; base = ls[35][0]; out = []
    for i in range(cnt):
        gid, flags, ver, ofs, ln = struct.unpack_from('<4sHHii', gl, 4 + i * 16)
        if gid != b'prps': continue
        d = b[ofs:ofs + ln]; p = 0
        nd = struct.unpack_from('<i', d, p)[0]; p += 4
        names = [d[p + k * 128:p + k * 128 + 128].split(b'\0')[0].decode('latin1').lower().replace('\\', '/') for k in range(nd)]; p += nd * 128
        nl = struct.unpack_from('<i', d, p)[0]; p += 4 + nl * 2
        np_ = struct.unpack_from('<i', d, p)[0]; p += 4
        if not np_: continue
        sz = (len(d) - p) // np_
        for k in range(np_):
            q = p + k * sz
            org = struct.unpack_from('<3f', d, q); ang = struct.unpack_from('<3f', d, q + 12); mi = struct.unpack_from('<H', d, q + 24)[0]
            if mi < nd: out.append((names[mi], org, ang))
    return out
if __name__ == '__main__':
    f, ents, models = load(sys.argv[1])
    print(len(f), 'faces', len(ents), 'ents', len(models), 'models')
    from collections import Counter
    print(Counter(e.get('classname') for e in ents).most_common(25))

def raster(faces, ents, cell=None, maxdim=512):
    # область: по сущностям (кроме sky_camera) с запасом, чтобы отсечь 3D-небо
    org = []
    for e in ents:
        if e.get('classname') in ('sky_camera', 'worldspawn') or 'origin' not in e: continue
        try: org.append([float(x) for x in e['origin'].split()[:3]])
        except ValueError: pass
    allv = np.concatenate([v for v, n in faces])
    lo, hi = allv.min(0), allv.max(0)
    if org:
        o = np.array(org); elo, ehi = o.min(0) - 1024, o.max(0) + 1024
        lo, hi = np.maximum(lo, elo), np.minimum(hi, ehi)
    span = max(hi[0] - lo[0], hi[1] - lo[1])
    cell = cell or max(16, int(np.ceil(span / maxdim / 8) * 8))
    W, H = int((hi[0] - lo[0]) // cell) + 1, int((hi[1] - lo[1]) // cell) + 1
    fl_c, fl_z, wl = [], [], []
    for v, n in faces:
        if v[:, 0].max() < lo[0] or v[:, 0].min() > hi[0] or v[:, 1].max() < lo[1] or v[:, 1].min() > hi[1] or v[:, 2].max() < lo[2] or v[:, 2].min() > hi[2]: continue
        if n[2] > 0.6:
            for k in range(1, len(v) - 1):
                tri = np.array([v[0], v[k], v[k + 1]])
                x = (tri[:, 0] - lo[0]) / cell; y = (hi[1] - tri[:, 1]) / cell
                c0, c1 = max(0, int(np.floor(x.min()))), min(W - 1, int(np.ceil(x.max())))
                r0, r1 = max(0, int(np.floor(y.min()))), min(H - 1, int(np.ceil(y.max())))
                if c1 < c0 or r1 < r0: continue
                cx, cy = np.meshgrid(np.arange(c0, c1 + 1) + .5, np.arange(r0, r1 + 1) + .5)
                d = (y[1] - y[2]) * (x[0] - x[2]) + (x[2] - x[1]) * (y[0] - y[2])
                if abs(d) < 1e-9: continue
                a = ((y[1] - y[2]) * (cx - x[2]) + (x[2] - x[1]) * (cy - y[2])) / d
                b2 = ((y[2] - y[0]) * (cx - x[2]) + (x[0] - x[2]) * (cy - y[2])) / d
                g = 1 - a - b2; m = (a >= -.01) & (b2 >= -.01) & (g >= -.01)
                if not m.any(): continue
                z = a * tri[0, 2] + b2 * tri[1, 2] + g * tri[2, 2]
                fl_c.append((np.floor(cy[m]).astype(int) * W + np.floor(cx[m]).astype(int))); fl_z.append(z[m])
        elif abs(n[2]) < 0.35:
            zmin, zmax = v[:, 2].min(), v[:, 2].max()
            if zmax - zmin < 24: continue
            x = (v[:, 0] - lo[0]) / cell; y = (hi[1] - v[:, 1]) / cell
            i, j = np.argmin(x + y * 1e-3), np.argmax(x + y * 1e-3)
            if abs(x.max() - x.min()) < abs(y.max() - y.min()): i, j = np.argmin(y), np.argmax(y)
            steps = int(max(abs(x[j] - x[i]), abs(y[j] - y[i])) * 2) + 1
            t = np.linspace(0, 1, steps)
            px = np.clip((x[i] + (x[j] - x[i]) * t).astype(int), 0, W - 1); py = np.clip((y[i] + (y[j] - y[i]) * t).astype(int), 0, H - 1)
            wl.append((np.unique(py * W + px), zmin, zmax))
    fc = np.concatenate(fl_c) if fl_c else np.zeros(0, int); fz = np.concatenate(fl_z) if fl_z else np.zeros(0)
    return dict(lo=lo, hi=hi, cell=cell, W=W, H=H, fc=fc, fz=fz, walls=wl)

def prop_boxes(props, bounds):
    # следы моделей: прямоугольник bbox, повёрнутый по yaw, и высоты
    out = []
    for name, org, ang in props:
        bb = bounds.get(name)
        if not bb: continue
        (x0, y0, z0), (x1, y1, z1) = bb
        if x1 - x0 < 6 or y1 - y0 < 6 or z1 - z0 < 10: continue
        a = np.radians(ang[1]); c, s_ = np.cos(a), np.sin(a)
        pts = np.array([[x0, y0], [x1, y0], [x1, y1], [x0, y1]])
        w = np.stack([org[0] + pts[:, 0] * c - pts[:, 1] * s_, org[1] + pts[:, 0] * s_ + pts[:, 1] * c], 1)
        out.append((w, org[2] + z0, org[2] + z1))
    return out

def prop_cells(r, boxes):
    cell, W, H, lo, hi = r['cell'], r['W'], r['H'], r['lo'], r['hi']; res = []
    for w, zb, zt in boxes:
        x = (w[:, 0] - lo[0]) / cell; y = (hi[1] - w[:, 1]) / cell
        c0, c1 = max(0, int(np.floor(x.min()))), min(W - 1, int(np.floor(x.max())))
        r0, r1 = max(0, int(np.floor(y.min()))), min(H - 1, int(np.floor(y.max())))
        if c1 < c0 or r1 < r0: continue
        cx, cy = np.meshgrid(np.arange(c0, c1 + 1) + .5, np.arange(r0, r1 + 1) + .5)
        inside = np.ones(cx.shape, bool)
        for k in range(4):
            ax, ay, bx, by = x[k], y[k], x[(k + 1) % 4], y[(k + 1) % 4]
            cr = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax)
            inside &= cr >= -0.5 if np.sign(((x[1]-x[0])*(y[2]-y[0])-(y[1]-y[0])*(x[2]-x[0]))) >= 0 else cr <= 0.5
        if not inside.any():
            mx, my = int(min(W - 1, max(0, x.mean()))), int(min(H - 1, max(0, y.mean()))); cells = np.array([my * W + mx])
        else: cells = (np.floor(cy[inside]).astype(int) * W + np.floor(cx[inside]).astype(int))
        res.append((cells, zb, zt))
    return res

def levels(r, maxn=6):
    fz = r['fz']
    if not len(fz): return []
    q = np.round(fz / 32).astype(int); u, cnt = np.unique(q, return_counts=True)
    tot = cnt.sum(); peaks = []
    for k in np.argsort(-cnt):
        if cnt[k] < tot * 0.03: break
        z = u[k] * 32
        if all(abs(z - p) > 120 for p in peaks): peaks.append(z)
        if len(peaks) >= maxn: break
    return sorted(peaks)

def layer(r, cut):
    W, H = r['W'], r['H']; top = np.full(W * H, -1e9)
    m = r['fz'] <= cut + 72
    np.maximum.at(top, r['fc'][m], r['fz'][m])
    wall = np.zeros(W * H, bool)
    for cells, zmin, zmax in r['walls']:
        if zmin <= cut + 72 and zmax >= cut + 40: wall[cells] = True
    prop = np.zeros(W * H, bool)
    for cells, zb, zt in r.get('props', []):
        if cut - 90 <= zb <= cut + 72 and zt > zb + 8: prop[cells] = True
    return top.reshape(H, W), wall.reshape(H, W), prop.reshape(H, W)
