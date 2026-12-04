# Карты Doom для gsr: из WAD — вершины, линии, стороны → секторы, секторы, вещи (THINGS) каждой карты
# → doom-maps.gsvpack (версия doom-maps-1). Нужны вкладке «Карта» (векторный план, как автокарта) и разбору сейвов:
# мир в сейве (P_ArchiveWorld) — это секторы и линии карты по порядку, а объекты Doom Legacy ссылаются на вещи карты.
#   python3 maps.py <выход.gsvpack> <набор>=<WAD> [<набор>=<WAD> …]   (набор: doom, doom2, tnt, plutonia, nerve, master)
# Ключ карты: «<набор>/<карта>» (doom/E1M1, doom2/MAP01, master/ATTACK:MAP01). Блоки на карту (int16, little-endian):
#   v — вершины (x, y); l — линии (v1, v2, flags, special, tag, перед — сектор, зад — сектор или −1);
#   s — секторы (floor, ceiling, light, special, tag); t — вещи (x, y, angle, type, options).
import os, sys, json, zlib, struct, re

def wad(path):
    b = open(path, 'rb').read(); n, o = struct.unpack_from('<ii', b, 4)
    return b, [(b[o + 16 * i + 8:o + 16 * i + 16].split(b'\0')[0].decode('latin1').upper(), *struct.unpack_from('<ii', b, o + 16 * i)) for i in range(n)]

MAPRE = re.compile(r'^(E\dM\d|MAP\d\d)$')
def maps(path):
    b, L = wad(path)
    for i, (nm, fo, fl) in enumerate(L):
        if not MAPRE.match(nm): continue
        lump = {L[j][0]: b[L[j][1]:L[j][1] + L[j][2]] for j in range(i + 1, min(i + 11, len(L)))}
        if 'LINEDEFS' not in lump: continue
        yield nm, lump

def build(nm, lump):
    v = lump['VERTEXES']
    sd = lump['SIDEDEFS']; nsd = len(sd) // 30
    side_sec = [struct.unpack_from('<h', sd, 30 * i + 28)[0] for i in range(nsd)]
    ld = lump['LINEDEFS']; out = bytearray(); world = 0
    sec = lump['SECTORS']; ns = len(sec) // 26
    for i in range(len(ld) // 14):
        v1, v2, fl, sp, tag, s0, s1 = struct.unpack_from('<hhhhhhh', ld, 14 * i)
        f = side_sec[s0] if 0 <= s0 < nsd else -1; k = side_sec[s1] if 0 <= s1 < nsd else -1
        out += struct.pack('<7h', v1, v2, fl, sp, tag, f, k)
        world += 6 + 10 * ((s0 != -1) + (s1 != -1))
    world += 14 * ns
    secs = bytearray()
    for i in range(ns):
        fh, ch = struct.unpack_from('<hh', sec, 26 * i); light, sp, tag = struct.unpack_from('<hhh', sec, 26 * i + 20)
        secs += struct.pack('<5h', fh, ch, light, sp, tag)
    return {'v': v, 'l': bytes(out), 's': bytes(secs), 't': lump['THINGS']}, world

def main(out, srcs):
    meta, blobs = {}, []
    def blob(x): blobs.append(bytes(x)); return len(blobs) - 1
    for src in srcs:
        kit, path = src.split('=', 1)
        for nm, lump in maps(path):
            key = f'{kit}/{nm}' if kit != 'master' else f'master/{os.path.splitext(os.path.basename(path))[0].upper()}:{nm}'
            d, world = build(nm, lump)
            meta[key] = {'map': nm, 'world': world, 'nv': len(d['v']) // 4, 'nl': len(d['l']) // 14, 'ns': len(d['s']) // 10, 'nt': len(d['t']) // 10,
                         'v': blob(d['v']), 'l': blob(d['l']), 's': blob(d['s']), 't': blob(d['t'])}
            print(key, meta[key]['nl'], meta[key]['ns'], meta[key]['nt'], 'world', world, flush=True)
    parts = [json.dumps({'version': 'doom-maps-1', 'maps': meta}, separators=(',', ':')).encode()] + blobs
    with open(out, 'wb') as fo:
        fo.write(b'GSVPACK1' + struct.pack('<I', len(parts)))
        for p in parts:
            z = zlib.compress(p, 9); fo.write(struct.pack('<II', len(p), len(z))); fo.write(z)
    print('maps', len(meta), 'bytes', os.path.getsize(out))

if __name__ == '__main__': main(sys.argv[1], sys.argv[2:])
