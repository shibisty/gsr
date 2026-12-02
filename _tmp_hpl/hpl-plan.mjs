var __defProp = Object.defineProperty;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __esm = (fn, res, err) => function __init() {
  if (err) throw err[0];
  try {
    return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
  } catch (e) {
    throw err = [e], e;
  }
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// packages/core/src/i18n.ts
function registerTexts(e) {
  const t = e.i18n?.en;
  if (!t) return;
  Object.assign(EN.groups, t.groups);
  Object.assign(EN.presets, t.presets);
  Object.assign(EN.exporters, t.exporters);
}
function tr(key, params = {}) {
  const m = MSG[key];
  const s = m ? m[locale] : key;
  return s.replace(/\{(\w+)\}/g, (_, k) => params[k] !== void 0 ? String(params[k]) : `{${k}}`);
}
var EN, locale, MSG;
var init_i18n = __esm({
  "packages/core/src/i18n.ts"() {
    "use strict";
    EN = { groups: {}, presets: {}, exporters: {} };
    locale = "ru";
    MSG = {
      "session.readingArchive": { ru: "\u0427\u0442\u0435\u043D\u0438\u0435 \u0430\u0440\u0445\u0438\u0432\u0430 {name}\u2026", en: "Reading archive {name}\u2026" },
      "session.archiveError": { ru: "\u041E\u0448\u0438\u0431\u043A\u0430 \u0430\u0440\u0445\u0438\u0432\u0430: {error}", en: "Archive error: {error}" },
      "session.archives": { ru: "\u0410\u0440\u0445\u0438\u0432\u043E\u0432: {n}", en: "Archives: {n}" },
      "session.archivesSkipped": { ru: "\u0410\u0440\u0445\u0438\u0432\u043E\u0432: {n}; \u043F\u0440\u043E\u043F\u0443\u0449\u0435\u043D\u043E \u0444\u0430\u0439\u043B\u043E\u0432: {k} ({list})", en: "Archives: {n}; files skipped: {k} ({list})" },
      "session.indexing": { ru: "\u0418\u043D\u0434\u0435\u043A\u0441\u0430\u0446\u0438\u044F \u043F\u0430\u043F\u043A\u0438: \u0444\u0430\u0439\u043B\u043E\u0432 {n}", en: "Indexing folder: {n} files" },
      "session.folderTextures": { ru: "\u0418\u043D\u0434\u0435\u043A\u0441\u0430\u0446\u0438\u044F \u0442\u0435\u043A\u0441\u0442\u0443\u0440 \u043F\u0430\u043F\u043A\u0438\u2026", en: "Indexing folder textures\u2026" },
      "session.findArchives": { ru: "\u041F\u043E\u0438\u0441\u043A \u0430\u0440\u0445\u0438\u0432\u043E\u0432 \u0432 \u043F\u0430\u043F\u043A\u0435\u2026", en: "Looking for archives in the folder\u2026" },
      "session.loadingName": { ru: "\u0417\u0430\u0433\u0440\u0443\u0437\u043A\u0430 {name}\u2026", en: "Loading {name}\u2026" },
      "session.companions": { ru: "\u0417\u0430\u043F\u043E\u043C\u043D\u0435\u043D\u043E: {list} \u2014 \u0442\u0435\u043F\u0435\u0440\u044C \u0432\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u0441\u0430\u043C\u0438 \u0430\u0440\u0445\u0438\u0432\u044B", en: "Remembered: {list} \u2014 now choose the archives themselves" },
      "session.folder": { ru: "\u041F\u0430\u043F\u043A\u0430 \xAB{name}\xBB: \u0444\u0430\u0439\u043B\u043E\u0432 {n}", en: 'Folder "{name}": {n} files' },
      "session.dict": { ru: "{id} {name}: \u0442\u0435\u043A\u0441\u0442\u0443\u0440 {n}", en: "{id} {name}: {n} textures" },
      "session.dictErrors": { ru: ", \u043E\u0448\u0438\u0431\u043E\u043A {n} ({first})", en: ", {n} errors ({first})" },
      "session.dictError": { ru: "\u041E\u0448\u0438\u0431\u043A\u0430 {id}: {error}", en: "{id} error: {error}" },
      "session.noModel": { ru: "\u041D\u0435\u0442 \u0444\u0430\u0439\u043B\u0430 \u043C\u043E\u0434\u0435\u043B\u0438, \u043F\u043E\u0434\u0445\u043E\u0434\u044F\u0449\u0435\u0433\u043E \u043F\u043E\u0434 \u0432\u044B\u0431\u0440\u0430\u043D\u043D\u044B\u0439 \u0444\u043E\u0440\u043C\u0430\u0442", en: "No model file matches the selected format" },
      "session.loading": { ru: "\u0417\u0430\u0433\u0440\u0443\u0437\u043A\u0430\u2026", en: "Loading\u2026" },
      "session.loaded": { ru: "\u0417\u0430\u0433\u0440\u0443\u0436\u0435\u043D\u043E: {name}", en: "Loaded: {name}" },
      "session.error": { ru: "\u041E\u0448\u0438\u0431\u043A\u0430: {error}", en: "Error: {error}" },
      "session.noMotionModel": { ru: "\u0421\u043D\u0430\u0447\u0430\u043B\u0430 \u0437\u0430\u0433\u0440\u0443\u0437\u0438\u0442\u0435 \u043C\u043E\u0434\u0435\u043B\u044C, \u043F\u043E\u0434\u0434\u0435\u0440\u0436\u0438\u0432\u0430\u044E\u0449\u0443\u044E \u0432\u043D\u0435\u0448\u043D\u0438\u0435 \u0430\u043D\u0438\u043C\u0430\u0446\u0438\u0438", en: "Load a model that supports external animations first" },
      "session.motionsAdded": { ru: "\u0414\u043E\u0431\u0430\u0432\u043B\u0435\u043D\u043E \u0430\u043D\u0438\u043C\u0430\u0446\u0438\u0439: {n} ({name})", en: "Animations added: {n} ({name})" },
      "session.motionError": { ru: "\u041E\u0448\u0438\u0431\u043A\u0430 \u0430\u043D\u0438\u043C\u0430\u0446\u0438\u0438: {error}", en: "Animation error: {error}" },
      "tex.noFile": { ru: "\u043D\u0435\u0442 \u0444\u0430\u0439\u043B\u0430", en: "no file" },
      "tex.error": { ru: "\u043E\u0448\u0438\u0431\u043A\u0430: {error}", en: "error: {error}" },
      "tex.normalNoFile": { ru: "N \u043D\u0435\u0442 \u0444\u0430\u0439\u043B\u0430", en: "N no file" },
      "tex.pbrFactors": { ru: " (\u043C\u043D\u043E\u0436\u0438\u0442\u0435\u043B\u0438)", en: " (factors)" },
      "scene.model": { ru: "\u041C\u043E\u0434\u0435\u043B\u044C", en: "Model" },
      "scene.geometry": { ru: "\u0413\u0435\u043E\u043C\u0435\u0442\u0440\u0438\u044F \u0443\u0440\u043E\u0432\u043D\u044F", en: "Level geometry" },
      "scene.objects": { ru: "\u041E\u0431\u044A\u0435\u043A\u0442\u044B", en: "Objects" },
      "scene.otherObjects": { ru: "\u043E\u0431\u044A\u0435\u043A\u0442\u044B", en: "objects" },
      "scene.mesh": { ru: "\u043C\u0435\u0448 {i}", en: "mesh {i}" },
      "scene.meshes": { ru: "{n} \u043C\u0435\u0448.", en: "{n} meshes" },
      "scene.tris": { ru: "{n} \u0442\u0440.", en: "{n} tris" }
    };
  }
});

// packages/core/src/scene.ts
function visibleIndices(model, mesh) {
  const src = model.meshes[mesh].indices, hidden = model.instances?.placements.filter((p) => p.hidden && p.ranges?.some((r) => r.mesh === mesh));
  if (!hidden?.length) return Uint32Array.from(src);
  const mask = new Uint8Array(src.length);
  for (const p of hidden) for (const r of p.ranges) if (r.mesh === mesh) mask.fill(1, r.iStart, r.iStart + r.iCount);
  const out2 = [];
  for (let i = 0; i + 2 < src.length; i += 3) if (!mask[i]) out2.push(src[i], src[i + 1], src[i + 2]);
  return Uint32Array.from(out2);
}
var init_scene = __esm({
  "packages/core/src/scene.ts"() {
    "use strict";
  }
});

// packages/core/src/writers/dds.ts
function encodeDdsRgba(img, mips = true) {
  const levels = [{ w: img.width, h: img.height, px: img.rgba }];
  while (mips) {
    const { w, h, px } = levels[levels.length - 1];
    if (w === 1 && h === 1) break;
    const nw = Math.max(1, w >> 1), nh = Math.max(1, h >> 1), out2 = new Uint8Array(nw * nh * 4);
    for (let y = 0; y < nh; y++) for (let x = 0; x < nw; x++) for (let c = 0; c < 4; c++) {
      let s = 0, n = 0;
      for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
        const sx = Math.min(w - 1, x * 2 + dx), sy = Math.min(h - 1, y * 2 + dy);
        s += px[(sy * w + sx) * 4 + c];
        n++;
      }
      out2[(y * nw + x) * 4 + c] = Math.round(s / n);
    }
    levels.push({ w: nw, h: nh, px: out2 });
  }
  const size = levels.reduce((a, l) => a + l.w * l.h * 4, 0), u = new Uint8Array(128 + size), dv = new DataView(u.buffer);
  dv.setUint32(0, 542327876, true);
  dv.setUint32(4, 124, true);
  dv.setUint32(8, 1 | 2 | 4 | 4096 | 8 | (levels.length > 1 ? 131072 : 0), true);
  dv.setUint32(12, img.height, true);
  dv.setUint32(16, img.width, true);
  dv.setUint32(20, img.width * 4, true);
  dv.setUint32(28, levels.length, true);
  dv.setUint32(76, 32, true);
  dv.setUint32(80, 65, true);
  dv.setUint32(88, 32, true);
  dv.setUint32(92, 16711680, true);
  dv.setUint32(96, 65280, true);
  dv.setUint32(100, 255, true);
  dv.setUint32(104, 4278190080, true);
  dv.setUint32(108, 4096 | (levels.length > 1 ? 4194312 : 0), true);
  let p = 128;
  for (const l of levels) for (let i = 0; i < l.w * l.h; i++) {
    u[p++] = l.px[i * 4 + 2];
    u[p++] = l.px[i * 4 + 1];
    u[p++] = l.px[i * 4];
    u[p++] = l.px[i * 4 + 3];
  }
  return u;
}
var init_dds = __esm({
  "packages/core/src/writers/dds.ts"() {
    "use strict";
  }
});

// packages/core/src/writers/obj.ts
var obj_exports = {};
__export(obj_exports, {
  exportObj: () => exportObj
});
async function exportObj(model, v, ctx) {
  const name = clean(String(v.name || ctx.baseName)), scale = +(v.scale ?? 1) || 1, files2 = /* @__PURE__ */ new Map(), enc = new TextEncoder();
  const sk = model.skeleton;
  if (sk) sk.pose(null, 0, false);
  const lines = [`# gmv: ${ctx.preset.title}`, `mtllib ${name}.mtl`], mtl = [], texOf2 = /* @__PURE__ */ new Map();
  let base = 1, tris = 0, meshes = 0, copied = 0, encoded = 0;
  for (let i = 0; i < model.meshes.length; i++) {
    if (ctx.hidden.has(i)) continue;
    const m = model.meshes[i], idx = visibleIndices(model, i);
    if (idx.length < 3) continue;
    const key = m.texture || `mesh_${i}`;
    let mat = texOf2.get(key);
    if (!mat) {
      mat = `${clean(key.split(/[\\/]/).pop() ?? key)}_${texOf2.size}`;
      texOf2.set(key, mat);
      mtl.push(`newmtl ${mat}`, "Kd 1 1 1");
      const t = await ctx.texture(i).catch(() => null);
      const file = `textures/${mat}.dds`;
      if (t?.dds && t.dds.length > 128) {
        files2.set(file, t.dds);
        copied++;
        mtl.push(`map_Kd ${file}`);
      } else if (t?.image?.rgba) {
        files2.set(file, encodeDdsRgba({ width: t.image.width, height: t.image.height, rgba: t.image.rgba }));
        encoded++;
        mtl.push(`map_Kd ${file}`);
      }
      mtl.push("");
    }
    lines.push(`o ${clean(m.name || "mesh")}_${i}`, `usemtl ${mat}`);
    const n = m.vertexCount;
    for (let k = 0; k < n; k++) {
      let x = m.pos[k * 3], y = m.pos[k * 3 + 1], z = m.pos[k * 3 + 2], a = m.nor[k * 3], b = m.nor[k * 3 + 1], c = m.nor[k * 3 + 2];
      if (sk && m.skinned) {
        let px = 0, py = 0, pz = 0, na = 0, nb = 0, nc = 0, ws = 0;
        for (let j = 0; j < 4; j++) {
          const w = m.weight[k * 4 + j];
          if (!w) continue;
          const M = sk.skinV[m.bone[k * 4 + j]];
          ws += w;
          px += w * (x * M[0] + y * M[4] + z * M[8] + M[12]);
          py += w * (x * M[1] + y * M[5] + z * M[9] + M[13]);
          pz += w * (x * M[2] + y * M[6] + z * M[10] + M[14]);
          na += w * (a * M[0] + b * M[4] + c * M[8]);
          nb += w * (a * M[1] + b * M[5] + c * M[9]);
          nc += w * (a * M[2] + b * M[6] + c * M[10]);
        }
        if (ws) {
          x = px;
          y = py;
          z = pz;
          a = na;
          b = nb;
          c = nc;
        }
      }
      if (model.defaultZUp) {
        [y, z] = [z, -y];
        [b, c] = [c, -b];
      }
      if (model.flipZ) {
        z = -z;
        c = -c;
      }
      lines.push(`v ${(x * scale).toFixed(5)} ${(y * scale).toFixed(5)} ${(z * scale).toFixed(5)}`);
      lines.push(`vt ${m.uv[k * 2].toFixed(5)} ${(1 - m.uv[k * 2 + 1]).toFixed(5)}`);
      const l = Math.hypot(a, b, c) || 1;
      lines.push(`vn ${(a / l).toFixed(4)} ${(b / l).toFixed(4)} ${(c / l).toFixed(4)}`);
    }
    for (let t = 0; t + 2 < idx.length; t += 3) {
      const p = [idx[t], model.flipZ ? idx[t + 2] : idx[t + 1], model.flipZ ? idx[t + 1] : idx[t + 2]].map((q) => q + base);
      lines.push(`f ${p.map((q) => `${q}/${q}/${q}`).join(" ")}`);
    }
    base += n;
    tris += idx.length / 3;
    meshes++;
  }
  files2.set(`${name}.obj`, enc.encode(lines.join("\n") + "\n"));
  files2.set(`${name}.mtl`, enc.encode(mtl.join("\n")));
  return {
    files: files2,
    name: `${name}_obj`,
    report: [
      `OBJ: ${meshes} \u043C\u0435\u0448\u0435\u0439, ${tris} \u0442\u0440\u0435\u0443\u0433\u043E\u043B\u044C\u043D\u0438\u043A\u043E\u0432, ${texOf2.size} \u043C\u0430\u0442\u0435\u0440\u0438\u0430\u043B\u043E\u0432`,
      `\u0422\u0435\u043A\u0441\u0442\u0443\u0440\u044B: ${copied} DDS \u0441\u043A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u043D\u043E, ${encoded} \u043F\u0435\u0440\u0435\u043A\u043E\u0434\u0438\u0440\u043E\u0432\u0430\u043D\u043E \u0432 DDS \u0431\u0435\u0437 \u0441\u0436\u0430\u0442\u0438\u044F`,
      ...sk ? ["\u0421\u043A\u0435\u043B\u0435\u0442\u043D\u0430\u044F \u043C\u043E\u0434\u0435\u043B\u044C \u0432\u044B\u0433\u0440\u0443\u0436\u0435\u043D\u0430 \u0432 bind-\u043F\u043E\u0437\u0435 (\u043A\u043E\u0441\u0442\u0438 \u0438 \u0430\u043D\u0438\u043C\u0430\u0446\u0438\u0438 OBJ \u043D\u0435 \u0445\u0440\u0430\u043D\u0438\u0442)."] : [],
      ...model.flipZ ? ["\u041A\u043E\u043E\u0440\u0434\u0438\u043D\u0430\u0442\u044B \u043F\u0435\u0440\u0435\u0432\u0435\u0434\u0435\u043D\u044B \u0432 \u043F\u0440\u0430\u0432\u043E\u0441\u0442\u043E\u0440\u043E\u043D\u043D\u044E\u044E \u0441\u0438\u0441\u0442\u0435\u043C\u0443 (Z \u043E\u0442\u0440\u0430\u0436\u0451\u043D, \u043E\u0431\u0445\u043E\u0434 \u0433\u0440\u0430\u043D\u0435\u0439 \u0440\u0430\u0437\u0432\u0451\u0440\u043D\u0443\u0442)."] : []
    ]
  };
}
var clean;
var init_obj = __esm({
  "packages/core/src/writers/obj.ts"() {
    "use strict";
    init_scene();
    init_dds();
    clean = (s) => s.toLowerCase().replace(/\.[a-z0-9]+$/, "").replace(/[^a-z0-9_]+/g, "_").replace(/^_+|_+$/g, "") || "tex";
  }
});

// packages/core/dist/plugin.js
var defineEngine2;
var init_plugin = __esm({
  "packages/core/dist/plugin.js"() {
    "use strict";
    defineEngine2 = (e) => e;
  }
});

// packages/core/dist/geometry.js
function computeNormals(pos, idx) {
  const nor = new Float32Array(pos.length);
  accumulateNormals(pos, idx, nor);
  normalize3(nor);
  return nor;
}
function accumulateNormals(pos, idx, nor) {
  for (let t = 0; t + 2 < idx.length; t += 3) {
    const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3;
    const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2];
    const vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    for (const o of [a, b, c]) {
      nor[o] += x;
      nor[o + 1] += y;
      nor[o + 2] += z;
    }
  }
}
function normalize3(a) {
  for (let k = 0; k < a.length; k += 3) {
    const l = Math.hypot(a[k], a[k + 1], a[k + 2]) || 1;
    a[k] /= l;
    a[k + 1] /= l;
    a[k + 2] /= l;
  }
}
function makeIndices(vertexCount, list) {
  return vertexCount > 65535 ? Uint32Array.from(list) : Uint16Array.from(list);
}
function emptyBounds() {
  return { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
}
function boundsOf(meshes) {
  const b = emptyBounds();
  for (const m of meshes) extendBounds(b, m.pos);
  return b;
}
function extendBounds(b, pos) {
  for (let i = 0; i < pos.length; i++) {
    const k = i % 3, v = pos[i];
    if (v < b.min[k]) b.min[k] = v;
    if (v > b.max[k]) b.max[k] = v;
  }
}
function skinnedBounds(sk, meshes) {
  sk.pose(null, 0, false);
  const { min, max } = emptyBounds();
  for (const m of meshes)
    for (let v = 0; v < m.vertexCount; v++) {
      const x = m.pos[v * 3], y = m.pos[v * 3 + 1], z = m.pos[v * 3 + 2], o = [0, 0, 0];
      for (let k = 0; k < 4; k++) {
        const w = m.weight[v * 4 + k];
        if (!w) continue;
        const M = sk.skinV[m.bone[v * 4 + k]];
        o[0] += w * (M[0] * x + M[4] * y + M[8] * z + M[12]);
        o[1] += w * (M[1] * x + M[5] * y + M[9] * z + M[13]);
        o[2] += w * (M[2] * x + M[6] * y + M[10] * z + M[14]);
      }
      for (let k = 0; k < 3; k++) {
        if (o[k] < min[k]) min[k] = o[k];
        if (o[k] > max[k]) max[k] = o[k];
      }
    }
  return { min, max };
}
var sumTris, sumVerts;
var init_geometry = __esm({
  "packages/core/dist/geometry.js"() {
    "use strict";
    sumTris = (meshes) => meshes.reduce((a, m) => a + m.indices.length / 3, 0);
    sumVerts = (meshes) => meshes.reduce((a, m) => a + m.vertexCount, 0);
  }
});

// packages/core/dist/math.js
function identity() {
  const m = new Float64Array(16);
  m[0] = m[5] = m[10] = m[15] = 1;
  return m;
}
function mulCol(a, b) {
  const o = new Float64Array(16);
  mulColInto(a, b, o);
  return o;
}
function mulColInto(a, b, o) {
  for (let c = 0; c < 4; c++)
    for (let r = 0; r < 4; r++) {
      let s = 0;
      for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k];
      o[c * 4 + r] = s;
    }
}
function transpose(a) {
  const o = new Float64Array(16);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) o[c * 4 + r] = a[r * 4 + c];
  return o;
}
function compose(t, q, s, o) {
  const w = q[0], x = q[1], y = q[2], z = q[3];
  const xx = x * x, yy = y * y, zz = z * z, xy = x * y, xz = x * z, yz = y * z, wx = w * x, wy = w * y, wz = w * z;
  const R = [1 - 2 * (yy + zz), 2 * (xy - wz), 2 * (xz + wy), 2 * (xy + wz), 1 - 2 * (xx + zz), 2 * (yz - wx), 2 * (xz - wy), 2 * (yz + wx), 1 - 2 * (xx + yy)];
  for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) o[c * 4 + r] = R[r * 3 + c] * s[c];
  o[3] = o[7] = o[11] = 0;
  o[12] = t[0];
  o[13] = t[1];
  o[14] = t[2];
  o[15] = 1;
}
function matToTRS(M) {
  const sx0 = Math.hypot(M[0], M[1], M[2]), sy = Math.hypot(M[4], M[5], M[6]), sz = Math.hypot(M[8], M[9], M[10]);
  const det = M[0] * (M[5] * M[10] - M[9] * M[6]) - M[4] * (M[1] * M[10] - M[9] * M[2]) + M[8] * (M[1] * M[6] - M[5] * M[2]);
  const sx = det < 0 ? -sx0 : sx0, s = [sx || 1, sy || 1, sz || 1];
  const r = (row, col) => M[col * 4 + row] / s[col];
  const r00 = r(0, 0), r01 = r(0, 1), r02 = r(0, 2), r10 = r(1, 0), r11 = r(1, 1), r12 = r(1, 2), r20 = r(2, 0), r21 = r(2, 1), r22 = r(2, 2);
  const tr2 = r00 + r11 + r22;
  let w, x, y, z;
  if (tr2 > 0) {
    const k = Math.sqrt(tr2 + 1) * 2;
    w = k / 4;
    x = (r21 - r12) / k;
    y = (r02 - r20) / k;
    z = (r10 - r01) / k;
  } else if (r00 > r11 && r00 > r22) {
    const k = Math.sqrt(1 + r00 - r11 - r22) * 2;
    w = (r21 - r12) / k;
    x = k / 4;
    y = (r01 + r10) / k;
    z = (r02 + r20) / k;
  } else if (r11 > r22) {
    const k = Math.sqrt(1 + r11 - r00 - r22) * 2;
    w = (r02 - r20) / k;
    x = (r01 + r10) / k;
    y = k / 4;
    z = (r12 + r21) / k;
  } else {
    const k = Math.sqrt(1 + r22 - r00 - r11) * 2;
    w = (r10 - r01) / k;
    x = (r02 + r20) / k;
    y = (r12 + r21) / k;
    z = k / 4;
  }
  return { t: [M[12], M[13], M[14]], q: [w, x, y, z], s };
}
function keySegment(keys, t) {
  const last = keys.length - 1;
  if (last <= 0 || t <= keys[0][0]) return [0, 0, 0];
  if (t >= keys[last][0]) return [last, last, 0];
  let lo = 0, hi = last;
  while (hi - lo > 1) {
    const mid = lo + hi >> 1;
    if (keys[mid][0] <= t) lo = mid;
    else hi = mid;
  }
  return [lo, hi, (t - keys[lo][0]) / (keys[hi][0] - keys[lo][0] || 1)];
}
function sampleVec(keys, t) {
  const [i, j, a] = keySegment(keys, t), A = keys[i][1], B = keys[j][1];
  return [A[0] + (B[0] - A[0]) * a, A[1] + (B[1] - A[1]) * a, A[2] + (B[2] - A[2]) * a];
}
function sampleQuat(keys, t) {
  const [i, j, a] = keySegment(keys, t), A = Array.from(keys[i][1]);
  let B = Array.from(keys[j][1]);
  if (A[0] * B[0] + A[1] * B[1] + A[2] * B[2] + A[3] * B[3] < 0) B = B.map((v) => -v);
  const q = A.map((v, k) => v + (B[k] - v) * a), l = Math.hypot(...q) || 1;
  return q.map((v) => v / l);
}
var init_math = __esm({
  "packages/core/dist/math.js"() {
    "use strict";
  }
});

// packages/collada/dist/collada.js
function closeOf(xml, name, from) {
  const open = new RegExp(`<${name}[\\s>/]|</${name}>`, "g");
  open.lastIndex = from;
  let depth = 0, m;
  while (m = open.exec(xml)) {
    if (m[0].startsWith("</")) {
      if (--depth === 0) return m.index;
    } else {
      const end = xml.indexOf(">", m.index);
      if (xml[end - 1] !== "/") depth++;
      else if (depth === 0) return end;
    }
  }
  return xml.length;
}
function elements(xml, name, a = 0, b = xml.length) {
  const out2 = [], re = new RegExp(`<${name}[\\s>/]`, "g");
  re.lastIndex = a;
  let m;
  while ((m = re.exec(xml)) && m.index < b) {
    const tagEnd = xml.indexOf(">", m.index), tag = xml.slice(m.index, tagEnd + 1);
    if (tag.endsWith("/>")) {
      out2.push({ tag, body: "", start: m.index });
      continue;
    }
    const close = closeOf(xml, name, m.index);
    out2.push({ tag, body: xml.slice(tagEnd + 1, close), start: m.index });
    re.lastIndex = close + name.length + 3;
  }
  return out2;
}
function readGeometry(body) {
  const sources = /* @__PURE__ */ new Map(), vertices = /* @__PURE__ */ new Map(), prims = [];
  const mesh = first(body, "mesh");
  if (!mesh) return { sources, vertices, prims };
  for (const s of elements(mesh.body, "source")) {
    const fa = first(s.body, "float_array"), acc = first(s.body, "accessor");
    if (!fa) continue;
    sources.set(attr(s.tag, "id") ?? "", { data: nums(fa.body), stride: +(acc ? attr(acc.tag, "stride") ?? "1" : "1") });
  }
  for (const v of elements(mesh.body, "vertices")) {
    const pos = elements(v.body, "input").find((i) => attr(i.tag, "semantic") === "POSITION");
    if (pos) vertices.set(attr(v.tag, "id") ?? "", (attr(pos.tag, "source") ?? "").replace(/^#/, ""));
  }
  for (const kind of ["triangles", "polylist", "polygons"]) {
    for (const t of elements(mesh.body, kind)) {
      const inputs = elements(t.body, "input").map((i) => ({
        semantic: attr(i.tag, "semantic") ?? "",
        source: (attr(i.tag, "source") ?? "").replace(/^#/, ""),
        offset: +(attr(i.tag, "offset") ?? attr(i.tag, "idx") ?? 0),
        set: +(attr(i.tag, "set") ?? 0)
      }));
      const vc = kind === "polylist" ? first(t.body, "vcount") : void 0;
      const ps = elements(t.body, "p");
      const p = [], vcount = kind === "triangles" ? null : [];
      const stride = Math.max(...inputs.map((i) => i.offset)) + 1;
      for (const x of ps) {
        const a = nums(x.body);
        for (const v of a) p.push(v);
        if (kind === "polygons") vcount.push(a.length / stride);
      }
      if (vc) for (const v of nums(vc.body)) vcount.push(v);
      prims.push({ material: (attr(t.tag, "material") ?? "").replace(/^#/, ""), inputs, count: +(attr(t.tag, "count") ?? 0), vcount, p });
    }
  }
  return { sources, vertices, prims };
}
function nodeMatrix(body) {
  const own = body.slice(0, (() => {
    const i = body.search(/<node[\s>]/);
    return i < 0 ? body.length : i;
  })());
  let m = identity();
  const re = /<(matrix|translate|rotate|scale)[^>]*>([^<]*)<\/\1>/g;
  let x;
  while (x = re.exec(own)) {
    const v = nums(x[2]);
    let t = identity();
    if (x[1] === "matrix") t = transpose(v);
    else if (x[1] === "translate") {
      t[12] = v[0];
      t[13] = v[1];
      t[14] = v[2];
    } else if (x[1] === "scale") {
      t[0] = v[0];
      t[5] = v[1];
      t[10] = v[2];
    } else {
      const [ax, ay, az, deg] = v, l = Math.hypot(ax, ay, az) || 1, a = deg * Math.PI / 180;
      const u = [ax / l, ay / l, az / l], c = Math.cos(a), s = Math.sin(a), C = 1 - c;
      const R = [
        c + u[0] * u[0] * C,
        u[0] * u[1] * C - u[2] * s,
        u[0] * u[2] * C + u[1] * s,
        u[1] * u[0] * C + u[2] * s,
        c + u[1] * u[1] * C,
        u[1] * u[2] * C - u[0] * s,
        u[2] * u[0] * C - u[1] * s,
        u[2] * u[1] * C + u[0] * s,
        c + u[2] * u[2] * C
      ];
      for (let r = 0; r < 3; r++) for (let c2 = 0; c2 < 3; c2++) t[c2 * 4 + r] = R[r * 3 + c2];
    }
    m = mulCol(m, t);
  }
  return m;
}
function parseCollada(xml, opt = {}) {
  const upAxis = /<up_axis>\s*(\w+)\s*<\/up_axis>/.exec(xml)?.[1] ?? "Y_UP";
  const images = /* @__PURE__ */ new Map();
  const libImg = library(xml, "images");
  if (libImg) for (const im of elements(libImg.body, "image")) {
    const init = /<init_from>\s*([^<]*?)\s*<\/init_from>/.exec(im.body)?.[1] ?? attr(im.tag, "source") ?? "";
    images.set(attr(im.tag, "id") ?? "", decodeURIComponent(init.replace(/^file:\/+/, "")));
  }
  const effectTex = /* @__PURE__ */ new Map();
  const libFx = first(xml, "library_effects");
  if (libFx) for (const fx of elements(libFx.body, "effect")) {
    const diffuse = first(fx.body, "diffuse") ?? first(fx.body, "emission");
    const tex = diffuse ? /<texture\s[^>]*texture="([^"]*)"/.exec(diffuse.body)?.[1] : void 0;
    if (!tex) continue;
    let img = tex;
    const samp = new RegExp(`<newparam sid="${tex}">[\\s\\S]*?<source>([^<]*)</source>`).exec(fx.body)?.[1];
    if (samp) img = new RegExp(`<newparam sid="${samp}">[\\s\\S]*?<init_from>([^<]*)</init_from>`).exec(fx.body)?.[1] ?? img;
    effectTex.set(attr(fx.tag, "id") ?? "", images.get(img) ?? img);
  }
  const tex13 = /* @__PURE__ */ new Map();
  const libTex = elements(xml, "library").find((l) => attr(l.tag, "type") === "TEXTURE");
  if (libTex) for (const t of elements(libTex.body, "texture")) {
    const src = /<input[^>]*semantic="IMAGE"[^>]*source="#([^"]*)"/.exec(t.body)?.[1];
    if (src) tex13.set(attr(t.tag, "id") ?? "", images.get(src) ?? src);
  }
  const materials = /* @__PURE__ */ new Map();
  const libMat = library(xml, "materials");
  if (libMat) for (const m of elements(libMat.body, "material")) {
    const fx = /<instance_effect url="#([^"]*)"/.exec(m.body)?.[1] ?? "";
    const t13 = /<input[^>]*semantic="TEXTURE"[^>]*source="#([^"]*)"/.exec(m.body)?.[1];
    materials.set(attr(m.tag, "id") ?? "", { name: attr(m.tag, "name") ?? attr(m.tag, "id") ?? "", texture: effectTex.get(fx) ?? (t13 ? tex13.get(t13) ?? "" : "") });
  }
  const geomAt = /* @__PURE__ */ new Map();
  const libGeo = library(xml, "geometries");
  if (libGeo) for (const g of elements(libGeo.body, "geometry")) geomAt.set(attr(g.tag, "id") ?? "", g);
  const controllers = /* @__PURE__ */ new Map();
  const libCtl = first(xml, "library_controllers");
  if (libCtl) for (const c of elements(libCtl.body, "controller")) {
    const skin = first(c.body, "skin");
    if (!skin) continue;
    const bsm = /<bind_shape_matrix>([^<]*)<\/bind_shape_matrix>/.exec(skin.body)?.[1];
    controllers.set(attr(c.tag, "id") ?? "", { geometry: (attr(skin.tag, "source") ?? "").replace(/^#/, ""), bindShape: bsm ? transpose(nums(bsm)) : identity() });
  }
  const meshes = [], nodeNames = [], nodes = [];
  const want = opt.nodes ? new Set([...opt.nodes].map((s) => s.toLowerCase())) : null;
  const walk2 = (body, parent, pi) => {
    for (const n of elements(body, "node")) {
      const name = attr(n.tag, "name") ?? attr(n.tag, "id") ?? "", world = mulCol(parent, nodeMatrix(n.body));
      const skipped = !!opt.skip?.(name), me = nodes.length;
      nodes.push({ name, world, parent: pi, skipped });
      if (skipped) continue;
      const take = !want || want.has(name.toLowerCase());
      const own = n.body.slice(0, (() => {
        const i = n.body.search(/<node[\s>]/);
        return i < 0 ? n.body.length : i;
      })());
      const inst = [
        ...elements(own, "instance_geometry").map((ig) => ({ ig, id: (attr(ig.tag, "url") ?? "").replace(/^#/, ""), world })),
        // Collada 1.3: <instance url="#geometry"/>
        ...elements(own, "instance").map((ig) => ({ ig, id: (attr(ig.tag, "url") ?? "").replace(/^#/, ""), world })),
        ...elements(own, "instance_controller").flatMap((ig) => {
          const c = controllers.get((attr(ig.tag, "url") ?? "").replace(/^#/, ""));
          return c ? [{ ig, id: c.geometry, world: c.bindShape }] : [];
        })
      ];
      for (const { ig, id, world: world2 } of inst) {
        nodeNames.push(name);
        if (!take) continue;
        const g = geomAt.get(id);
        if (!g) continue;
        const bind = /* @__PURE__ */ new Map();
        for (const im of elements(ig.body, "instance_material")) bind.set(attr(im.tag, "symbol") ?? "", (attr(im.tag, "target") ?? "").replace(/^#/, ""));
        const geometryName = attr(g.tag, "name") ?? attr(g.tag, "id") ?? "";
        for (const bm of buildMeshes(readGeometry(g.body), name, world2, (sym) => materials.get(bind.get(sym) ?? sym) ?? { name: sym, texture: "" })) meshes.push({ ...bm, geometryName });
      }
      walk2(n.body, world, me);
    }
  };
  const vs = first(xml, "library_visual_scenes");
  if (vs) for (const scene of elements(vs.body, "visual_scene")) walk2(scene.body, identity(), -1);
  else {
    const sc = first(xml, "scene");
    if (sc) walk2(sc.body, identity(), -1);
  }
  return { upAxis, meshes, nodeNames, nodes };
}
function buildMeshes(geo, nodeName, world, mat) {
  const out2 = [];
  const nm = mulCol(world, identity());
  for (const pr of geo.prims) {
    const vin = pr.inputs.find((i) => i.semantic === "VERTEX"), nin = pr.inputs.find((i) => i.semantic === "NORMAL");
    const tin = pr.inputs.filter((i) => i.semantic === "TEXCOORD").sort((a, b) => a.set - b.set)[0];
    if (!vin) continue;
    const posSrc = geo.sources.get(geo.vertices.get(vin.source) ?? vin.source), norSrc = nin && geo.sources.get(nin.source), uvSrc = tin && geo.sources.get(tin.source);
    if (!posSrc) continue;
    const stride = Math.max(...pr.inputs.map((i) => i.offset)) + 1;
    const corners = [];
    if (!pr.vcount) for (let i = 0; i < pr.p.length / stride; i++) corners.push(i);
    else {
      let c = 0;
      for (const n2 of pr.vcount) {
        for (let k = 1; k + 1 < n2; k++) corners.push(c, c + k, c + k + 1);
        c += n2;
      }
    }
    const map = /* @__PURE__ */ new Map(), pos = [], nor = [], uv = [], idx = [];
    for (const c of corners) {
      const base = c * stride, pi = pr.p[base + vin.offset], ni = nin ? pr.p[base + nin.offset] : -1, ti = tin ? pr.p[base + tin.offset] : -1;
      const key = `${pi}/${ni}/${ti}`;
      let v = map.get(key);
      if (v === void 0) {
        v = map.size;
        map.set(key, v);
        const s = posSrc.stride, x = posSrc.data[pi * s], y = posSrc.data[pi * s + 1], z = posSrc.data[pi * s + 2];
        pos.push(world[0] * x + world[4] * y + world[8] * z + world[12], world[1] * x + world[5] * y + world[9] * z + world[13], world[2] * x + world[6] * y + world[10] * z + world[14]);
        if (norSrc && ni >= 0) {
          const t = norSrc.stride, a = norSrc.data[ni * t], b = norSrc.data[ni * t + 1], d = norSrc.data[ni * t + 2];
          nor.push(nm[0] * a + nm[4] * b + nm[8] * d, nm[1] * a + nm[5] * b + nm[9] * d, nm[2] * a + nm[6] * b + nm[10] * d);
        }
        if (uvSrc && ti >= 0) uv.push(uvSrc.data[ti * uvSrc.stride], 1 - uvSrc.data[ti * uvSrc.stride + 1]);
        else uv.push(0, 0);
      }
      idx.push(v);
    }
    const n = map.size;
    if (!n) continue;
    const P = Float32Array.from(pos);
    let N;
    if (nor.length === n * 3) {
      N = Float32Array.from(nor);
      for (let i = 0; i < n; i++) {
        const l = Math.hypot(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]) || 1;
        N[i * 3] /= l;
        N[i * 3 + 1] /= l;
        N[i * 3 + 2] /= l;
      }
    } else N = computeNormals(P, idx);
    const m = mat(pr.material), weight = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) weight[i * 4] = 1;
    out2.push({
      name: nodeName,
      nodeName,
      world,
      texture: m.texture,
      material: m.name,
      shader: "",
      vertexCount: n,
      pos: P,
      nor: N,
      uv: Float32Array.from(uv),
      bone: new Float32Array(n * 4),
      weight,
      indices: makeIndices(n, idx),
      skinned: false
    });
  }
  return out2;
}
var attr, nums, first, library;
var init_collada = __esm({
  "packages/collada/dist/collada.js"() {
    "use strict";
    init_geometry();
    init_math();
    attr = (tag, name) => {
      const m = new RegExp(`\\s${name}\\s*=\\s*"([^"]*)"`).exec(tag);
      return m ? m[1] : void 0;
    };
    nums = (s) => {
      const out2 = [];
      for (const t of s.trim().split(/\s+/)) if (t) out2.push(+t);
      return out2;
    };
    first = (xml, name) => elements(xml, name)[0];
    library = (xml, name) => first(xml, `library_${name}`) ?? elements(xml, "library").find((l) => (attr(l.tag, "type") ?? "").toLowerCase() === name.replace(/s$/, "").replace(/ie$/, "y"));
  }
});

// packages/collada/dist/index.js
var init_dist = __esm({
  "packages/collada/dist/index.js"() {
    "use strict";
    init_collada();
  }
});

// packages/core/dist/levelbuilder.js
var LevelBuilder;
var init_levelbuilder = __esm({
  "packages/core/dist/levelbuilder.js"() {
    "use strict";
    LevelBuilder = class {
      groups = /* @__PURE__ */ new Map();
      scene = { meshes: [], protos: [], placements: [] };
      protoParts = [];
      tris = 0;
      /** Lightmap coordinates for instance parts without uv2, in meshes where other parts have them. */
      missingUV2 = [0, 0];
      group(key, name, p, hidden) {
        let g = this.groups.get(key);
        if (!g) {
          g = { index: this.groups.size, key, name, proto: p, hidden, nV: 0, nI: 0, items: [] };
          this.groups.set(key, g);
        }
        return g;
      }
      /** Prototype: model parts; kind is the group key prefix (grass separate from static geometry so it can be hidden). */
      proto(name, parts, kind, label, hidden = false) {
        const gs = parts.map((p) => this.group(`${kind}|${p.texture}|${p.material ?? ""}|${p.color?.join(",") ?? ""}${p.defaultHidden ? "|h" : ""}${p.alphaTest ? "|a" : ""}`, label(p), p, hidden || !!p.defaultHidden));
        this.protoParts.push(gs.map((g) => g.index));
        this.scene.protos.push({ name, parts: parts.map((p, i) => ({ mesh: gs[i].index, pos: p.pos, nor: p.nor, uv: p.uv, indices: Uint32Array.from(p.indices) })) });
        this.groupsByIndex = null;
        return this.scene.protos.length - 1;
      }
      groupsByIndex = null;
      place(pi, parts, M, name, layer) {
        const byIndex = this.groupsByIndex ??= [...this.groups.values()];
        const det = M[0] * (M[5] * M[10] - M[6] * M[9]) - M[1] * (M[4] * M[10] - M[6] * M[8]) + M[2] * (M[4] * M[9] - M[5] * M[8]);
        const ranges = [];
        this.protoParts[pi].forEach((gi, partIndex) => {
          const g = byIndex[gi], p = parts[partIndex];
          ranges.push({ mesh: gi, part: partIndex, vStart: g.nV, vCount: p.vertexCount, iStart: g.nI, iCount: p.indices.length });
          g.items.push({ p, M, flip: det < 0 });
          g.nV += p.vertexCount;
          g.nI += p.indices.length;
          this.tris += p.indices.length / 3;
        });
        this.scene.placements.push({ proto: pi, name, pose: Array.from(M), group: layer, ranges });
      }
      build() {
        const meshes = [];
        for (const g of this.groups.values()) {
          const pos = new Float32Array(g.nV * 3), nor = new Float32Array(g.nV * 3), uv = new Float32Array(g.nV * 2);
          const uv2 = g.items.some((it) => it.p.uv2) ? new Float32Array(g.nV * 2) : null;
          const indices = g.nV > 65535 ? new Uint32Array(g.nI) : new Uint16Array(g.nI);
          let v0 = 0, i0 = 0;
          for (const { p, M, flip } of g.items) {
            const n = p.vertexCount;
            for (let i = 0; i < n; i++) {
              const x = p.pos[i * 3], y = p.pos[i * 3 + 1], z = p.pos[i * 3 + 2], o = (v0 + i) * 3;
              pos[o] = x * M[0] + y * M[4] + z * M[8] + M[12];
              pos[o + 1] = x * M[1] + y * M[5] + z * M[9] + M[13];
              pos[o + 2] = x * M[2] + y * M[6] + z * M[10] + M[14];
              const nx = p.nor[i * 3], ny = p.nor[i * 3 + 1], nz = p.nor[i * 3 + 2];
              const ax = nx * M[0] + ny * M[4] + nz * M[8], ay = nx * M[1] + ny * M[5] + nz * M[9], az = nx * M[2] + ny * M[6] + nz * M[10], l = Math.hypot(ax, ay, az) || 1;
              nor[o] = ax / l;
              nor[o + 1] = ay / l;
              nor[o + 2] = az / l;
              uv[(v0 + i) * 2] = p.uv[i * 2];
              uv[(v0 + i) * 2 + 1] = p.uv[i * 2 + 1];
            }
            if (uv2) {
              if (p.uv2) uv2.set(p.uv2.subarray(0, n * 2), v0 * 2);
              else for (let i = 0; i < n; i++) {
                uv2[(v0 + i) * 2] = this.missingUV2[0];
                uv2[(v0 + i) * 2 + 1] = this.missingUV2[1];
              }
            }
            const idx = p.indices;
            for (let i = 0; i + 2 < idx.length; i += 3) {
              indices[i0 + i] = v0 + idx[i];
              indices[i0 + i + 1] = v0 + idx[flip ? i + 2 : i + 1];
              indices[i0 + i + 2] = v0 + idx[flip ? i + 1 : i + 2];
            }
            v0 += n;
            i0 += idx.length;
          }
          g.items = [];
          const P = g.proto;
          meshes.push({
            name: g.name,
            texture: P.texture,
            material: P.material,
            normalMap: P.normalMap,
            surface: P.surface,
            color: P.color,
            alphaTest: P.alphaTest,
            ...P.image ? { image: P.image } : {},
            ...P.screenFx ? { screenFx: P.screenFx } : {},
            vertexCount: g.nV,
            pos,
            nor,
            uv,
            bone: new Float32Array(0),
            weight: new Float32Array(0),
            indices,
            skinned: false,
            ...g.hidden ? { defaultHidden: true } : {},
            ...uv2 ? { uv2 } : {}
          });
        }
        this.scene.meshes = meshes.map((_, i) => i);
        return meshes;
      }
    };
  }
});

// packages/core/dist/binary.js
var baseName2, decoder2, decodeText2;
var init_binary = __esm({
  "packages/core/dist/binary.js"() {
    "use strict";
    baseName2 = (p) => p.replace(/\\/g, "/").split("/").pop() ?? p;
    decoder2 = new TextDecoder();
    decodeText2 = (data) => decoder2.decode(data);
  }
});

// packages/hpl2/dist/xml.js
function attrsOf(tag) {
  const out2 = {};
  ATTR.lastIndex = 0;
  let m;
  while (m = ATTR.exec(tag)) out2[m[1]] = m[2];
  return out2;
}
function xmlAll(xml, name) {
  const out2 = [], re = new RegExp(`<${name}(?=[\\s/>])`, "gi");
  let m;
  while (m = re.exec(xml)) {
    const end = xml.indexOf(">", m.index);
    if (end < 0) break;
    const tag = xml.slice(m.index, end + 1), attrs = attrsOf(tag.slice(name.length + 1));
    if (tag.endsWith("/>")) {
      out2.push({ tag: name, attrs, body: "" });
      re.lastIndex = end;
      continue;
    }
    const close = new RegExp(`</${name}\\s*>`, "gi");
    close.lastIndex = end;
    const c = close.exec(xml), stop = c ? c.index : xml.length;
    out2.push({ tag: name, attrs, body: xml.slice(end + 1, stop) });
    re.lastIndex = c ? c.index + c[0].length : xml.length;
  }
  return out2;
}
function at(e, name) {
  if (!e) return void 0;
  if (name in e.attrs) return e.attrs[name];
  const l = name.toLowerCase();
  for (const k in e.attrs) if (k.toLowerCase() === l) return e.attrs[k];
  return void 0;
}
var ATTR, xmlFirst, vec, nums2;
var init_xml = __esm({
  "packages/hpl2/dist/xml.js"() {
    "use strict";
    ATTR = /([\w:.-]+)\s*=\s*"([^"]*)"/g;
    xmlFirst = (xml, name) => xmlAll(xml, name)[0];
    vec = (s, def) => {
      if (!s) return def;
      const v = s.trim().split(/\s+/).map(Number);
      return def.map((d, i) => Number.isFinite(v[i]) ? v[i] : d);
    };
    nums2 = (s) => s ? s.trim().split(/\s+/).filter(Boolean).map(Number) : [];
  }
});

// packages/hpl2/dist/mat.js
function matDiffuse(xml) {
  const m = /<\s*Diffuse\b[^>]*?\bFile\s*=\s*"([^"]*)"/i.exec(xml);
  return m ? m[1] : "";
}
function parseMat(xml, matPath = "") {
  const dir = matPath.replace(/\\/g, "/").replace(/[^/]*$/, "");
  const main = xmlFirst(xml, "Main"), units = xmlFirst(xml, "TextureUnits")?.body ?? "";
  const file = (tag) => {
    const f = (at(xmlFirst(units, tag), "File") ?? "").replace(/\\/g, "/");
    return f && !f.includes("/") ? dir + f : f;
  };
  const type = (at(main, "Type") ?? "").toLowerCase(), blend = (at(main, "BlendMode") ?? "").toLowerCase();
  return {
    type,
    blend,
    diffuse: file("Diffuse"),
    normal: file("NMap"),
    specular: file("Specular"),
    // HPL1 types Modulative / ModulativeX2 / Additive; HPL2 decal or translucent with BlendMode Add / Mul / MulX2
    hide: /^(modulative|modulativex2|additive)$/.test(type) || (type === "decal" || type === "translucent") && /^(add|mul|mulx2)$/.test(blend),
    alpha: type === "decal" || type === "translucent" || type === "alpha" || (at(main, "UseAlpha") ?? "").toLowerCase() === "true"
  };
}
var init_mat = __esm({
  "packages/hpl2/dist/mat.js"() {
    "use strict";
    init_xml();
  }
});

// packages/hpl2/dist/msh.js
function header(r) {
  if (r.u8.length < 8 || r.i32() !== MSH_MAGIC) throw new Error("MSH: \u043D\u0435\u0432\u0435\u0440\u043D\u0430\u044F \u0441\u0438\u0433\u043D\u0430\u0442\u0443\u0440\u0430");
  const v = r.i32();
  if (v !== 7) throw new Error(`MSH: \u0432\u0435\u0440\u0441\u0438\u044F ${v} \u043D\u0435 \u043F\u043E\u0434\u0434\u0435\u0440\u0436\u0430\u043D\u0430 (\u043D\u0443\u0436\u043D\u0430 7)`);
}
function animation(r) {
  const name = r.str(), length = r.f32(), nt = r.count(1 << 16), tracks = [];
  for (let t = 0; t < nt; t++) {
    const tn = r.str(), flags = r.i16(), nk = r.count(1 << 20), keys = [];
    for (let k = 0; k < nk; k++) {
      const time = r.f32(), tr2 = [r.f32(), r.f32(), r.f32()], q = [r.f32(), r.f32(), r.f32(), r.f32()];
      keys.push({ time, t: tr2, q });
    }
    tracks.push({ name: tn, flags, keys });
  }
  return { name, length, tracks };
}
function readMsh(u8) {
  const r = new Reader(u8);
  header(r);
  const nSub = r.count(1 << 16);
  r.count(1 << 16);
  const hasSkeleton = r.bool();
  const bones = [];
  const bone = (parent) => {
    const name = r.str();
    r.str();
    const m = r.f32s(16), nc = r.count(1 << 16), me = bones.length;
    bones.push({ name, parent, m });
    for (let i = 0; i < nc; i++) bone(me);
  };
  if (hasSkeleton) {
    const n = r.count(1 << 16);
    for (let i = 0; i < n; i++) bone(-1);
  }
  const nodes = [];
  const node = (parent) => {
    const name = r.str(), m = r.f32s(16), flags = r.i32(), nc = r.count(1 << 16), me = nodes.length;
    nodes.push({ name, parent, m, flags });
    for (let i = 0; i < nc; i++) node(me);
  };
  {
    const n = r.count(1 << 16);
    for (let i = 0; i < n; i++) node(-1);
  }
  const submeshes = [];
  for (let s = 0; s < nSub; s++) {
    const name = r.str(), material = r.str(), m = r.f32s(16), scale = Array.from(r.f32s(3)), collide = r.bool();
    const nc = r.count(1 << 16);
    for (let i = 0; i < nc; i++) {
      r.i16();
      r.f32s(16);
      r.f32s(3);
      r.bool();
    }
    const np = r.count();
    const pairs = { vtx: new Int32Array(np), bone: new Int32Array(np), weight: new Float32Array(np) };
    for (let i = 0; i < np; i++) {
      pairs.vtx[i] = r.i32();
      pairs.bone[i] = r.i32();
      pairs.weight[i] = r.f32();
    }
    const vertexCount = r.count(), nTypes = r.count(64), arrays = [];
    for (let i = 0; i < nTypes; i++) {
      const type = r.i16(), format = r.i16();
      r.i32();
      const elements2 = r.count(16), n = vertexCount * elements2;
      let data;
      if (format === 0) data = r.f32s(n);
      else if (format === 1) data = r.i32s(n);
      else if (format === 2) {
        r.need(n);
        data = u8.slice(r.o, r.o + n);
        r.o += n;
      } else throw new Error(`MSH: \u043D\u0435\u0438\u0437\u0432\u0435\u0441\u0442\u043D\u044B\u0439 \u0444\u043E\u0440\u043C\u0430\u0442 \u0432\u0435\u0440\u0448\u0438\u043D ${format}`);
      arrays.push({ type, format, elements: elements2, data });
    }
    const indices = r.i32s(r.count());
    submeshes.push({ name, material, m, scale, collide, pairs, vertexCount, arrays, indices });
  }
  const animations = [];
  if (r.o < u8.length) {
    const n = r.count(1 << 12);
    for (let i = 0; i < n; i++) animations.push(animation(r));
  }
  return { bones, nodes, submeshes, animations };
}
function readAnm(u8) {
  const r = new Reader(u8);
  header(r);
  return animation(r);
}
var MSH_MAGIC, EL, Reader, isMsh;
var init_msh = __esm({
  "packages/hpl2/dist/msh.js"() {
    "use strict";
    MSH_MAGIC = 1979925865;
    EL = { Normal: 0, Position: 1, Texture0: 5 };
    Reader = class {
      constructor(u8) {
        this.u8 = u8;
        this.dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
      }
      u8;
      o = 0;
      dv;
      need(n) {
        if (this.o + n > this.u8.length) throw new Error("MSH: \u0444\u0430\u0439\u043B \u043E\u0431\u0440\u0435\u0437\u0430\u043D");
      }
      i32() {
        this.need(4);
        const v = this.dv.getInt32(this.o, true);
        this.o += 4;
        return v;
      }
      i16() {
        this.need(2);
        const v = this.dv.getInt16(this.o, true);
        this.o += 2;
        return v;
      }
      f32() {
        this.need(4);
        const v = this.dv.getFloat32(this.o, true);
        this.o += 4;
        return v;
      }
      bool() {
        this.need(1);
        return this.u8[this.o++] !== 0;
      }
      str() {
        let e = this.o;
        while (e < this.u8.length && this.u8[e] !== 0) e++;
        let s = "";
        for (let i = this.o; i < e; i++) s += String.fromCharCode(this.u8[i]);
        this.o = Math.min(e + 1, this.u8.length);
        return s;
      }
      f32s(n) {
        this.need(n * 4);
        const out2 = new Float32Array(n);
        for (let i = 0; i < n; i++) out2[i] = this.dv.getFloat32(this.o + i * 4, true);
        this.o += n * 4;
        return out2;
      }
      i32s(n) {
        this.need(n * 4);
        const out2 = new Int32Array(n);
        for (let i = 0; i < n; i++) out2[i] = this.dv.getInt32(this.o + i * 4, true);
        this.o += n * 4;
        return out2;
      }
      count(max = 1 << 26) {
        const n = this.i32();
        if (n < 0 || n > max) throw new Error(`MSH: \u043D\u0435\u0432\u0435\u0440\u043D\u043E\u0435 \u0447\u0438\u0441\u043B\u043E \u044D\u043B\u0435\u043C\u0435\u043D\u0442\u043E\u0432 (${n})`);
        return n;
      }
    };
    isMsh = (h) => h.length >= 8 && h[0] === 105 && h[1] === 69 && h[2] === 3 && h[3] === 118;
  }
});

// packages/hpl2/dist/i18n.js
var EN4;
var init_i18n2 = __esm({
  "packages/hpl2/dist/i18n.js"() {
    "use strict";
    EN4 = {
      "presets": {
        "amnesia": {
          "hint": '.msh models (skeleton, .anm animations from the animations folder), .map levels (maps/\u2026), .ent entities; .dae via assimp. Open "Game folder\u2026" (the Amnesia folder) \u2014 meshes, .mat materials and textures are found by their paths.'
        },
        "amfp": {
          "hint": 'Same as TDD: .msh / .anm, .map levels, .ent, .mat. "Game folder\u2026" is the game folder.'
        }
      }
    };
  }
});

// packages/hpl2/dist/files.js
function findEntry(archives, path) {
  const p = normPath2(path);
  for (const a of archives) {
    const e = a.lookup(p);
    if (e) return [a, e];
  }
  const b = fileBase(p);
  for (const a of archives) {
    const e = a.byBase?.get(b);
    if (e) return [a, e];
  }
  for (const a of archives) {
    const e = a.entries.find((x) => x.path === p || x.path.endsWith("/" + p) || x.path.endsWith("/" + b));
    if (e) return [a, e];
  }
  return null;
}
var normPath2, fileBase, setExt, GameFiles;
var init_files = __esm({
  "packages/hpl2/dist/files.js"() {
    "use strict";
    init_mat();
    normPath2 = (p) => p.replace(/\\/g, "/").replace(/^\.\//, "").toLowerCase();
    fileBase = (p) => normPath2(p).split("/").pop() ?? "";
    setExt = (p, ext) => p.replace(/\.[^./]*$/, "") + "." + ext;
    GameFiles = class {
      constructor(ctx) {
        this.ctx = ctx;
      }
      ctx;
      cache = /* @__PURE__ */ new Map();
      mats = /* @__PURE__ */ new Map();
      read(path) {
        const key = normPath2(path);
        let p = this.cache.get(key);
        if (!p) {
          p = (async () => {
            const hit = findEntry(this.ctx.archives, key);
            if (hit) return { path: hit[1].path, u8: await hit[0].read(hit[1]) };
            const u8 = await this.ctx.readPath(key);
            if (u8) return { path: key, u8 };
            const sib = await this.ctx.sibling(fileBase(key));
            return sib ? { path: key, u8: new Uint8Array(sib) } : null;
          })();
          this.cache.set(key, p);
        }
        return p;
      }
      async text(path) {
        const f = await this.read(path);
        return f ? { path: f.path, text: new TextDecoder().decode(f.u8) } : null;
      }
      mat(path) {
        const key = normPath2(path.endsWith(".mat") ? path : setExt(path, "mat"));
        let p = this.mats.get(key);
        if (!p) {
          p = this.text(key).then((t) => t ? parseMat(t.text, t.path) : null);
          this.mats.set(key, p);
        }
        return p;
      }
    };
  }
});

// packages/core/dist/skeleton.js
function qmul(q, r) {
  return [
    q[0] * r[0] - q[1] * r[1] - q[2] * r[2] - q[3] * r[3],
    q[0] * r[1] + q[1] * r[0] + q[2] * r[3] - q[3] * r[2],
    q[0] * r[2] - q[1] * r[3] + q[2] * r[0] + q[3] * r[1],
    q[0] * r[3] + q[1] * r[2] - q[2] * r[1] + q[3] * r[0]
  ];
}
function gridSample(c, g) {
  const cx = Math.max(0, Math.min(g.cols - 1, g.x)), cy = Math.max(0, Math.min(g.rows - 1, g.y));
  const x0 = Math.floor(cx), y0 = Math.floor(cy), x1 = Math.min(g.cols - 1, x0 + 1), y1 = Math.min(g.rows - 1, y0 + 1), fx = cx - x0, fy = cy - y0;
  const taps = [[y0 * g.cols + x0, (1 - fx) * (1 - fy)], [y0 * g.cols + x1, fx * (1 - fy)], [y1 * g.cols + x0, (1 - fx) * fy], [y1 * g.cols + x1, fx * fy]];
  let t = null, q = null;
  if (c.pos) {
    t = [0, 0, 0];
    for (const [f, w] of taps) {
      if (!w) continue;
      const v = sampleVec(c.pos, f);
      for (let k = 0; k < 3; k++) t[k] += w * v[k];
    }
  }
  if (c.rot) {
    q = [0, 0, 0, 0];
    let ref = null;
    for (const [f, w] of taps) {
      if (!w) continue;
      const v = sampleQuat(c.rot, f);
      if (!ref) ref = v;
      const sgn = ref[0] * v[0] + ref[1] * v[1] + ref[2] * v[2] + ref[3] * v[3] < 0 ? -w : w;
      for (let k = 0; k < 4; k++) q[k] += sgn * v[k];
    }
    const n = Math.hypot(q[0], q[1], q[2], q[3]) || 1;
    q = q.map((v) => v / n);
  }
  return { t, q };
}
var NodeSkeleton;
var init_skeleton = __esm({
  "packages/core/dist/skeleton.js"() {
    "use strict";
    init_math();
    NodeSkeleton = class {
      n;
      nodes;
      parent;
      world;
      skin;
      worldV;
      skinV;
      rest;
      w64;
      tmp = new Float64Array(16);
      tmp2 = new Float64Array(16);
      constructor(nodes) {
        const n = this.n = nodes.length;
        this.nodes = nodes;
        this.parent = nodes.map((x) => x.helper ? -1 : x.parent);
        this.rest = nodes.map((nd) => matToTRS(nd.local));
        this.world = new Float32Array(16 * n);
        this.skin = new Float32Array(16 * n);
        const view = (a) => Array.from({ length: n }, (_, i) => a.subarray(16 * i, 16 * i + 16));
        this.worldV = view(this.world);
        this.skinV = view(this.skin);
        this.w64 = Array.from({ length: n }, () => new Float64Array(16));
      }
      pose(motion, time, loop) {
        const m = motion && motion.kind === "node" ? motion : null;
        const tickOf = (x) => {
          const d = x.duration, tt = loop ? d > 0 ? (time % d + d) % d : 0 : Math.min(Math.max(time, 0), d);
          return tt * x.tps;
        };
        const tick = m ? tickOf(m) : 0;
        const layers = m?.layers?.length ? m.layers.map((l) => ({ l, tick: l.frame ?? tickOf(l.motion) })) : null;
        let taps = null;
        if (m?.blend?.motions.length) {
          const b = m.blend, cx = Math.max(0, Math.min(b.cols - 1, b.x)), cy = Math.max(0, Math.min(b.rows - 1, b.y));
          const x0 = Math.floor(cx), y0 = Math.floor(cy), x1 = Math.min(b.cols - 1, x0 + 1), y1 = Math.min(b.rows - 1, y0 + 1), fx = cx - x0, fy = cy - y0;
          const d = m.duration, phase = d > 0 ? loop ? (time % d + d) % d / d : Math.min(Math.max(time / d, 0), 1) : 0;
          taps = [];
          for (const [i, w] of [[y0 * b.cols + x0, (1 - fx) * (1 - fy)], [y0 * b.cols + x1, fx * (1 - fy)], [y1 * b.cols + x0, (1 - fx) * fy], [y1 * b.cols + x1, fx * fy]]) {
            const mo = b.motions[i];
            if (!mo || w < 1e-6) continue;
            const prev = taps.find((x) => x.mo === mo);
            if (prev) prev.w += w;
            else taps.push({ mo, w, tick: phase * mo.duration * mo.tps });
          }
        }
        for (let i = 0; i < this.n; i++) {
          const nd = this.nodes[i], ch = m ? m.chan.get(i) : void 0, rest = this.rest[i];
          let L = nd.local;
          if (ch || layers || taps) {
            let t = ch?.pos ? sampleVec(ch.pos, tick) : rest.t, q = ch?.rot ? sampleQuat(ch.rot, tick) : rest.q;
            const s = ch?.scl ? sampleVec(ch.scl, tick) : rest.s;
            let touched = !!ch;
            if (taps) {
              const tt = [0, 0, 0], qq = [0, 0, 0, 0];
              let any = false, ref = null;
              for (const { mo, w, tick: bt } of taps) {
                const c = mo.chan.get(i);
                if (c) any = true;
                const p = c?.pos ? sampleVec(c.pos, bt) : rest.t, r = c?.rot ? sampleQuat(c.rot, bt) : rest.q;
                for (let k = 0; k < 3; k++) tt[k] += p[k] * w;
                ref ??= r;
                const sg = ref[0] * r[0] + ref[1] * r[1] + ref[2] * r[2] + ref[3] * r[3] < 0 ? -w : w;
                for (let k = 0; k < 4; k++) qq[k] += r[k] * sg;
              }
              if (any) {
                const n = Math.hypot(qq[0], qq[1], qq[2], qq[3]) || 1;
                t = tt;
                q = qq.map((v) => v / n);
                touched = true;
              }
            }
            if (layers) for (const { l, tick: lt } of layers) {
              const c = l.motion.chan.get(i);
              if (!c || l.mask && !l.mask.has(i) || l.fill && ch) continue;
              touched = true;
              if (l.grid && !c.add) {
                const g = gridSample(c, l.grid);
                if (g.t) t = g.t;
                if (g.q) q = g.q;
                continue;
              }
              if (c.add) {
                if (c.add.pos) {
                  const d = sampleVec(c.add.pos, lt);
                  t = [t[0] + d[0], t[1] + d[1], t[2] + d[2]];
                }
                if (c.add.rot) q = qmul(q, sampleQuat(c.add.rot, lt));
              } else {
                if (c.pos) t = sampleVec(c.pos, lt);
                if (c.rot) q = sampleQuat(c.rot, lt);
              }
            }
            if (touched) {
              compose(t, q, s, this.tmp);
              L = this.tmp;
            }
          }
          const W = this.w64[i];
          if (nd.parent < 0) W.set(L);
          else mulColInto(this.w64[nd.parent], L, W);
          this.worldV[i].set(W);
          if (nd.offset) {
            mulColInto(W, nd.offset, this.tmp2);
            this.skinV[i].set(this.tmp2);
          } else this.skinV[i].set(W);
        }
      }
    };
  }
});

// packages/hpl2/dist/model.js
var model_exports = {};
__export(model_exports, {
  TPS: () => TPS,
  animMotion: () => animMotion,
  colMajor: () => colMajor,
  invert: () => invert,
  loadMsh: () => loadMsh,
  mshMeshes: () => mshMeshes,
  skeletonOf: () => skeletonOf
});
function invert(m) {
  const a = Array.from(m), o = new Float64Array(16);
  const [a00, a01, a02, a03, a10, a11, a12, a13, a20, a21, a22, a23, a30, a31, a32, a33] = a;
  const b00 = a00 * a11 - a01 * a10, b01 = a00 * a12 - a02 * a10, b02 = a00 * a13 - a03 * a10, b03 = a01 * a12 - a02 * a11;
  const b04 = a01 * a13 - a03 * a11, b05 = a02 * a13 - a03 * a12, b06 = a20 * a31 - a21 * a30, b07 = a20 * a32 - a22 * a30;
  const b08 = a20 * a33 - a23 * a30, b09 = a21 * a32 - a22 * a31, b10 = a21 * a33 - a23 * a31, b11 = a22 * a33 - a23 * a32;
  let det = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06;
  if (!det) {
    o[0] = o[5] = o[10] = o[15] = 1;
    return o;
  }
  det = 1 / det;
  o[0] = (a11 * b11 - a12 * b10 + a13 * b09) * det;
  o[1] = (a02 * b10 - a01 * b11 - a03 * b09) * det;
  o[2] = (a31 * b05 - a32 * b04 + a33 * b03) * det;
  o[3] = (a22 * b04 - a21 * b05 - a23 * b03) * det;
  o[4] = (a12 * b08 - a10 * b11 - a13 * b07) * det;
  o[5] = (a00 * b11 - a02 * b08 + a03 * b07) * det;
  o[6] = (a32 * b02 - a30 * b05 - a33 * b01) * det;
  o[7] = (a20 * b05 - a22 * b02 + a23 * b01) * det;
  o[8] = (a10 * b10 - a11 * b08 + a13 * b06) * det;
  o[9] = (a01 * b08 - a00 * b10 - a03 * b06) * det;
  o[10] = (a30 * b04 - a31 * b02 + a33 * b00) * det;
  o[11] = (a21 * b02 - a20 * b04 - a23 * b00) * det;
  o[12] = (a11 * b07 - a10 * b09 - a12 * b06) * det;
  o[13] = (a00 * b09 - a01 * b07 + a02 * b06) * det;
  o[14] = (a31 * b01 - a30 * b03 - a32 * b00) * det;
  o[15] = (a20 * b03 - a21 * b01 + a22 * b00) * det;
  return o;
}
function skeletonOf(bones) {
  const world = [];
  const nodes = bones.map((b, i) => {
    const local = colMajor(b.m);
    world[i] = b.parent >= 0 ? mulCol(world[b.parent], local) : local;
    return { name: b.name, parent: b.parent, local, offset: invert(world[i]) };
  });
  return new NodeSkeleton(nodes);
}
function animMotion(anim, bones, name) {
  const byName = new Map(bones.map((b, i) => [b.name.toLowerCase(), i]));
  const chan = /* @__PURE__ */ new Map();
  let end = anim.length;
  for (const tr2 of anim.tracks) {
    const bi = byName.get(tr2.name.toLowerCase());
    if (bi === void 0 || !tr2.keys.length) continue;
    const bind = matToTRS(colMajor(bones[bi].m));
    const pos = [], rot = [];
    for (const k of tr2.keys) {
      const f = k.time * TPS;
      end = Math.max(end, k.time);
      pos.push([f, [bind.t[0] + k.t[0], bind.t[1] + k.t[1], bind.t[2] + k.t[2]]]);
      rot.push([f, qmul2(bind.q, [k.q[3], k.q[0], k.q[1], k.q[2]])]);
    }
    chan.set(bi, { pos, rot, scl: null });
  }
  return { kind: "node", name, tps: TPS, chan, duration: end, frames: Math.round(end * TPS) + 1 };
}
async function mshMeshes(file, opts = {}) {
  const out2 = [];
  const skin = opts.skin !== false && file.bones.length > 0;
  for (const s of file.submeshes) {
    const n = s.vertexCount;
    const arr = (t) => s.arrays.find((a) => a.type === t);
    const P = arr(EL.Position), N = arr(EL.Normal), T = arr(EL.Texture0);
    if (!P || !n || !s.indices.length || s.collide && opts.colliders === false) continue;
    const pos = new Float32Array(n * 3), uv = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) pos[i * 3 + c] = Number(P.data[i * P.elements + c] ?? 0);
    if (T) for (let i = 0; i < n; i++) {
      uv[i * 2] = Number(T.data[i * T.elements]);
      uv[i * 2 + 1] = Number(T.data[i * T.elements + 1]);
    }
    const idx = Array.from(s.indices).filter((v) => v >= 0 && v < n);
    let nor;
    if (N && N.elements >= 3) {
      nor = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) nor[i * 3 + c] = Number(N.data[i * N.elements + c]);
    } else nor = computeNormals(pos, idx);
    const bone = new Float32Array(n * 4), weight = new Float32Array(n * 4);
    let skinned = false;
    if (skin && s.pairs.vtx.length) {
      const used = new Uint8Array(n);
      for (let k = 0; k < s.pairs.vtx.length; k++) {
        const v = s.pairs.vtx[k], b = s.pairs.bone[k], w = s.pairs.weight[k];
        if (v < 0 || v >= n || b < 0 || b >= file.bones.length || used[v] >= 4) continue;
        bone[v * 4 + used[v]] = b;
        weight[v * 4 + used[v]] = w;
        used[v]++;
      }
      for (let v = 0; v < n; v++) {
        const sum = weight[v * 4] + weight[v * 4 + 1] + weight[v * 4 + 2] + weight[v * 4 + 3];
        if (sum > 0) for (let c = 0; c < 4; c++) weight[v * 4 + c] /= sum;
        else weight[v * 4] = 1;
      }
      skinned = true;
    } else for (let v = 0; v < n; v++) weight[v * 4] = 1;
    const mat = opts.files && s.material ? await opts.files.mat(s.material) : null;
    const m = {
      name: opts.label ? `${opts.label} \xB7 ${s.name}` : s.name,
      texture: mat?.diffuse || s.material.replace(/\.mat$/i, ""),
      material: s.material,
      vertexCount: n,
      pos,
      nor,
      uv,
      bone,
      weight,
      indices: makeIndices(n, idx),
      skinned
    };
    if (mat?.normal) m.normalMap = mat.normal;
    if (mat?.alpha) m.alphaTest = true;
    if (s.collide || mat?.hide) m.defaultHidden = true;
    out2.push(m);
  }
  return out2;
}
function animationFiles(main, ctx) {
  const p = normPath2(main.path ?? main.name), dir = p.includes("/") ? p.slice(0, p.lastIndexOf("/") + 1) : "";
  const out2 = [];
  if (dir) for (const a of ctx.archives) {
    if (!a.lookup(p)) continue;
    for (const e of a.entries) if (e.path.startsWith(dir) && e.path.endsWith(".anm")) out2.push({ label: e.path.slice(dir.length).replace(/\.anm$/, "").replace(/^animations\//, ""), read: () => a.read(e) });
    break;
  }
  for (const f of ctx.files) if (/\.anm$/i.test(f.name) && f !== main) out2.push({ label: f.name.replace(/\.anm$/i, ""), read: async () => new Uint8Array(await f.arrayBuffer()) });
  return out2.sort((x, y) => x.label.localeCompare(y.label));
}
async function loadMsh(main, ctx) {
  const file = readMsh(new Uint8Array(await main.arrayBuffer()));
  const files2 = new GameFiles(ctx);
  const meshes = await mshMeshes(file, { files: files2 });
  if (!meshes.length) throw new Error(`${main.name}: \u0432 \u043C\u043E\u0434\u0435\u043B\u0438 \u043D\u0435\u0442 \u0433\u0435\u043E\u043C\u0435\u0442\u0440\u0438\u0438`);
  const info = [`HPL2 MSH \xB7 ${main.name}`, `\u0441\u0435\u0442\u043E\u043A: ${meshes.length}, \u0442\u0440\u0435\u0443\u0433\u043E\u043B\u044C\u043D\u0438\u043A\u043E\u0432: ${meshes.reduce((s, m) => s + m.indices.length / 3, 0)}`];
  const vis = meshes.filter((m) => !m.defaultHidden);
  if (!file.bones.length) return { meshes, skeleton: null, motions: [], bounds: boundsOf(vis.length ? vis : meshes), defaultZUp: false, cameraYaw: 0, info };
  const skeleton = skeletonOf(file.bones);
  const motions = file.animations.map((a, i) => animMotion(a, file.bones, a.name.split(/[\\/]/).pop()?.replace(/\.dae_anim$/i, "") || `anim${i}`));
  for (const f of animationFiles(main, ctx))
    motions.push({ kind: "node", name: f.label, tps: TPS, chan: /* @__PURE__ */ new Map(), duration: 0, source: "model", load: async () => ({ ...animMotion(readAnm(await f.read()), file.bones, f.label), source: "model" }) });
  info.push(`\u043A\u043E\u0441\u0442\u0435\u0439: ${file.bones.length}${motions.length ? `, \u0430\u043D\u0438\u043C\u0430\u0446\u0438\u0439: ${motions.length}` : ""}`);
  return {
    meshes,
    skeleton,
    motions,
    bounds: skinnedBounds(skeleton, vis.length ? vis : meshes),
    defaultZUp: false,
    cameraYaw: 0,
    info,
    loadMotions: async (f) => [animMotion(readAnm(new Uint8Array(await f.arrayBuffer())), file.bones, f.name.replace(/\.anm$/i, ""))]
  };
}
var colMajor, qmul2, TPS;
var init_model = __esm({
  "packages/hpl2/dist/model.js"() {
    "use strict";
    init_geometry();
    init_math();
    init_skeleton();
    init_files();
    init_msh();
    colMajor = (m) => transpose(m);
    qmul2 = (a, b) => [
      a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3],
      a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2],
      a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1],
      a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0]
    ];
    TPS = 30;
  }
});

// packages/hpl2/dist/map.js
var map_exports = {};
__export(map_exports, {
  decalMesh: () => decalMesh,
  entMeshFile: () => entMeshFile,
  entTarget: () => entTarget,
  hplMatrix: () => hplMatrix,
  loadMap: () => loadMap,
  meshFileParts: () => meshFileParts,
  planeMesh: () => planeMesh
});
function hplMatrix(pos, rot, scale) {
  const [cx, sx] = [Math.cos(rot[0]), Math.sin(rot[0])], [cy, sy] = [Math.cos(rot[1]), Math.sin(rot[1])], [cz, sz] = [Math.cos(rot[2]), Math.sin(rot[2])];
  const R = [
    [cz * cy, cz * sy * sx - sz * cx, cz * sy * cx + sz * sx],
    [sz * cy, sz * sy * sx + cz * cx, sz * sy * cx - cz * sx],
    [-sy, cy * sx, cy * cx]
  ];
  const M = new Array(16).fill(0);
  for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) M[c * 4 + r] = R[r][c] * scale[c];
  M[12] = pos[0];
  M[13] = pos[1];
  M[14] = pos[2];
  M[15] = 1;
  return M;
}
async function meshFileParts(files2, path, label) {
  const msh = await files2.read(setExt(path, "msh"));
  if (msh) {
    try {
      return (await mshMeshes(readMsh(msh.u8), { files: files2, label, skin: false, colliders: false })).map(plain);
    } catch {
    }
  }
  const dae = await files2.text(setExt(path, "dae"));
  if (!dae) return null;
  const scene = parseCollada(dae.text);
  const out2 = [];
  for (const m of scene.meshes) {
    const mat = m.material ? await files2.mat(fileBase(m.material).replace(/-material$/, "")) : null;
    const tex = mat?.diffuse || m.texture;
    out2.push({ ...m, name: `${label} \xB7 ${m.nodeName}`, texture: tex, ...mat?.normal ? { normalMap: mat.normal } : {}, ...mat?.alpha ? { alphaTest: true } : {}, ...mat?.hide ? { defaultHidden: true } : {} });
  }
  return out2;
}
function fileIndex(xml, tag) {
  const m = /* @__PURE__ */ new Map();
  const sec = xmlFirst(xml, tag);
  if (sec) for (const f of xmlAll(sec.body, "File")) m.set(at(f, "Id") ?? "", (at(f, "Path") ?? "").replace(/\\/g, "/"));
  return m;
}
function planeMesh(e, name, texture) {
  const c1 = vec(at(e, "StartCorner"), [0, 0, 0]), c2 = vec(at(e, "EndCorner"), [0, 0, 0]);
  const uvs = [1, 2, 3, 4].map((i) => vec(at(e, `Corner${i}UV`), [0, 0]));
  const d = [c2[0] - c1[0], c2[1] - c1[1], c2[2] - c1[2]];
  const axes = [0, 1, 2].filter((i) => d[i] !== 0), normalAxis = [0, 1, 2].find((i) => d[i] === 0);
  if (axes.length !== 2 || normalAxis === void 0) return null;
  const [i1, i2] = axes;
  const tmp = [c1, c2, [0, 0, 0], [0, 0, 0]];
  for (let i = 2; i < 4; i++) {
    tmp[i][normalAxis] = tmp[0][normalAxis];
    tmp[i][i1] = tmp[i - 2][i1];
    tmp[i][i2] = tmp[3 - i][i2];
  }
  const center = [0, 1, 2].map((k) => (c1[k] + c2[k]) / 2);
  const coords = [];
  for (const t of tmp) {
    const a = t[i1] - center[i1], b = t[i2] - center[i2];
    coords[a <= 0 ? b > 0 ? 0 : 1 : b > 0 ? 3 : 2] = t;
  }
  const first2 = coords[1];
  if (!first2 || coords.length < 4 || coords.some((x) => !x)) return null;
  const pos = new Float32Array(12), nor = new Float32Array(12), uv = new Float32Array(8);
  for (let i = 0; i < 4; i++) {
    for (let k = 0; k < 3; k++) pos[i * 3 + k] = coords[i][k] - first2[k];
    nor[i * 3 + 1] = 1;
    uv[i * 2] = uvs[i][0];
    uv[i * 2 + 1] = uvs[i][1];
  }
  const weight = new Float32Array(16);
  weight[0] = weight[4] = weight[8] = weight[12] = 1;
  return { name, texture, vertexCount: 4, pos, nor, uv, bone: new Float32Array(16), weight, indices: Uint16Array.from([0, 1, 2, 2, 3, 0]), skinned: false };
}
function decalMesh(e, name, texture) {
  const dm = xmlFirst(e.body, "DecalMesh");
  if (!dm) return null;
  const n = +(at(dm, "NumVerts") ?? 0);
  const P = nums2(at(xmlFirst(dm.body, "Positions"), "Array")), N = nums2(at(xmlFirst(dm.body, "Normals"), "Array"));
  const T = nums2(at(xmlFirst(dm.body, "TexCoords"), "Array")), I = nums2(at(xmlFirst(dm.body, "Indices"), "Array"));
  if (!n || P.length < n * 3 || !I.length) return null;
  const ps = Math.round(P.length / n), ns = Math.round(N.length / n), ts = Math.round(T.length / n);
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 3; k++) {
      pos[i * 3 + k] = P[i * ps + k];
      if (ns >= 3) nor[i * 3 + k] = N[i * ns + k];
    }
    if (ts >= 2) {
      uv[i * 2] = T[i * ts];
      uv[i * 2 + 1] = T[i * ts + 1];
    }
  }
  const idx = I.filter((v) => v >= 0 && v < n);
  const weight = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) weight[i * 4] = 1;
  return { name, texture, vertexCount: n, pos, nor: ns >= 3 ? nor : computeNormals(pos, idx), uv, bone: new Float32Array(n * 4), weight, indices: makeIndices(n, idx), skinned: false, alphaTest: true };
}
function transformMesh(m, M) {
  const pos = new Float32Array(m.pos.length), nor = new Float32Array(m.nor.length);
  for (let i = 0; i < m.vertexCount; i++) {
    const x = m.pos[i * 3], y = m.pos[i * 3 + 1], z = m.pos[i * 3 + 2];
    pos[i * 3] = M[0] * x + M[4] * y + M[8] * z + M[12];
    pos[i * 3 + 1] = M[1] * x + M[5] * y + M[9] * z + M[13];
    pos[i * 3 + 2] = M[2] * x + M[6] * y + M[10] * z + M[14];
    const a = m.nor[i * 3], b = m.nor[i * 3 + 1], c = m.nor[i * 3 + 2];
    const nx = M[0] * a + M[4] * b + M[8] * c, ny = M[1] * a + M[5] * b + M[9] * c, nz = M[2] * a + M[6] * b + M[10] * c, l = Math.hypot(nx, ny, nz) || 1;
    nor[i * 3] = nx / l;
    nor[i * 3 + 1] = ny / l;
    nor[i * 3 + 2] = nz / l;
  }
  return { ...m, pos, nor };
}
async function loadMap(main, ctx) {
  const xml = new TextDecoder().decode(await main.arrayBuffer());
  const contents = xmlFirst(xml, "MapContents")?.body ?? xml;
  const files2 = new GameFiles(ctx);
  const statics = fileIndex(contents, "FileIndex_StaticObjects"), ents = fileIndex(contents, "FileIndex_Entities"), decals = fileIndex(contents, "FileIndex_Decals");
  const B = new LevelBuilder();
  const protos = /* @__PURE__ */ new Map();
  const missing = /* @__PURE__ */ new Set();
  const proto = async (key, load, kind) => {
    let p = protos.get(key);
    if (p === void 0) {
      const all = await load();
      if (!all) missing.add(key);
      const label = (q) => `${fileBase(key)} \xB7 ${q.material ? fileBase(q.material) : q.texture}`;
      p = [false, true].flatMap((hidden) => {
        const parts = (all ?? []).filter((m) => !!m.defaultHidden === hidden);
        return parts.length ? [{ pi: B.proto(key + (hidden ? "#fx" : ""), parts, hidden ? kind + "-fx" : kind, label, hidden), parts }] : [];
      });
      protos.set(key, p);
    }
    return p;
  };
  const transform = (e) => hplMatrix(vec(at(e, "WorldPos"), [0, 0, 0]), vec(at(e, "Rotation"), [0, 0, 0]), vec(at(e, "Scale"), [1, 1, 1]));
  let nStatic = 0, nEnt = 0, placed = 0;
  const so = xmlFirst(contents, "StaticObjects");
  for (const e of so ? xmlAll(so.body, "StaticObject") : []) {
    nStatic++;
    const path = statics.get(at(e, "FileIndex") ?? "");
    if (!path) continue;
    const p = await proto(path, () => meshFileParts(files2, path, fileBase(path)), "static");
    for (const q of p) B.place(q.pi, q.parts, transform(e), at(e, "Name") ?? fileBase(path), "static");
    if (p.length) placed++;
  }
  const en = xmlFirst(contents, "Entities");
  for (const e of en ? xmlAll(en.body, "Entity") : []) {
    nEnt++;
    const path = ents.get(at(e, "FileIndex") ?? "");
    if (!path) continue;
    const p = await proto(path, async () => {
      const ent = await files2.text(path);
      const mesh = ent ? entMeshFile(ent.text) : "";
      return mesh ? meshFileParts(files2, mesh, fileBase(path)) : null;
    }, "entity");
    for (const q of p) B.place(q.pi, q.parts, transform(e), at(e, "Name") ?? fileBase(path), "entity");
    if (p.length) placed++;
  }
  const meshes = [];
  const prim = xmlFirst(contents, "Primitives");
  let nPlanes = 0;
  for (const e of prim ? xmlAll(prim.body, "Plane") : []) {
    const matPath = at(e, "Material") ?? "", mat = matPath ? await files2.mat(matPath) : null;
    const m = planeMesh(e, at(e, "Name") ?? "Plane", mat?.diffuse || matPath.replace(/\.mat$/i, ""));
    if (!m) continue;
    m.material = matPath;
    if (mat?.normal) m.normalMap = mat.normal;
    if (mat?.alpha) m.alphaTest = true;
    if (mat?.hide) m.defaultHidden = true;
    meshes.push(transformMesh(m, transform(e)));
    nPlanes++;
  }
  const dc = xmlFirst(contents, "Decals");
  let nDecals = 0;
  for (const e of dc ? xmlAll(dc.body, "Decal") : []) {
    const matPath = decals.get(at(e, "MaterialIndex") ?? "") ?? "", mat = matPath ? await files2.mat(matPath) : null;
    const m = decalMesh(e, at(e, "Name") ?? "Decal", mat?.diffuse || matPath.replace(/\.mat$/i, ""));
    if (!m) continue;
    m.material = matPath;
    if (mat?.hide) m.defaultHidden = true;
    meshes.push(m);
    nDecals++;
  }
  meshes.push(...B.build());
  if (!meshes.length) throw new Error(`${main.name}: \u0432 \u0443\u0440\u043E\u0432\u043D\u0435 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u043E \u0433\u0435\u043E\u043C\u0435\u0442\u0440\u0438\u0438 \u2014 \u043E\u0442\u043A\u0440\u043E\u0439\u0442\u0435 \xAB\u041F\u0430\u043F\u043A\u0443 \u0438\u0433\u0440\u044B\u2026\xBB (\u043F\u0430\u043F\u043A\u0430 Amnesia \u0441 static_objects \u0438 entities)`);
  const info = [
    `HPL2 map \xB7 ${main.name}`,
    `\u0441\u0435\u0442\u043E\u043A: ${meshes.length}, \u0442\u0440\u0435\u0443\u0433\u043E\u043B\u044C\u043D\u0438\u043A\u043E\u0432: ${Math.round(meshes.reduce((s, m) => s + m.indices.length / 3, 0))}`,
    `\u0441\u0442\u0430\u0442\u0438\u0447\u0435\u0441\u043A\u0438\u0445 \u043E\u0431\u044A\u0435\u043A\u0442\u043E\u0432: ${nStatic}, \u0441\u0443\u0449\u043D\u043E\u0441\u0442\u0435\u0439: ${nEnt}, \u0440\u0430\u0437\u043C\u0435\u0449\u0435\u043D\u043E: ${placed}, \u043F\u043B\u043E\u0441\u043A\u043E\u0441\u0442\u0435\u0439: ${nPlanes}, \u0434\u0435\u043A\u0430\u043B\u0435\u0439: ${nDecals}`
  ];
  if (missing.size) info.push(`\u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u043E \u0444\u0430\u0439\u043B\u043E\u0432: ${missing.size} (${[...missing].slice(0, 3).map(fileBase).join(", ")}${missing.size > 3 ? "\u2026" : ""})`);
  const vis = meshes.filter((m) => !m.defaultHidden);
  return { meshes, instances: B.scene, skeleton: null, motions: [], bounds: boundsOf(vis.length ? vis : meshes), defaultZUp: false, cameraYaw: 0, info };
}
async function entTarget(main) {
  return entMeshFile(new TextDecoder().decode(await main.arrayBuffer()));
}
var plain, entMeshFile;
var init_map = __esm({
  "packages/hpl2/dist/map.js"() {
    "use strict";
    init_dist();
    init_geometry();
    init_levelbuilder();
    init_files();
    init_model();
    init_msh();
    init_xml();
    plain = (m) => ({ ...m, skinned: false, bone: new Float32Array(m.vertexCount * 4), weight: (() => {
      const w = new Float32Array(m.vertexCount * 4);
      for (let i = 0; i < m.vertexCount; i++) w[i * 4] = 1;
      return w;
    })() });
    entMeshFile = (xml) => at(xmlFirst(xml, "Mesh"), "Filename") ?? "";
  }
});

// packages/hpl2/dist/ent.js
var ent_exports = {};
__export(ent_exports, {
  loadEnt: () => loadEnt
});
async function loadEnt(main, ctx) {
  const mesh = entMeshFile(new TextDecoder().decode(await main.arrayBuffer()));
  if (!mesh) throw new Error(`${main.name}: \u0432 \u0441\u0443\u0449\u043D\u043E\u0441\u0442\u0438 \u043D\u0435\u0442 \u043C\u0435\u0448\u0430 (ModelData > Mesh)`);
  const hit = findEntry(ctx.archives, setExt(mesh, "msh"));
  if (hit) {
    const m = await loadMsh(hit[0].fileOf(hit[1]), ctx);
    m.info.unshift(`HPL2 ent \xB7 ${main.name} \u2192 ${fileBase(hit[1].path)}`);
    return m;
  }
  const sib = await ctx.sibling(fileBase(setExt(mesh, "msh")));
  if (sib) {
    const f = { name: fileBase(setExt(mesh, "msh")), path: setExt(mesh, "msh"), arrayBuffer: async () => sib };
    return loadMsh(f, ctx);
  }
  const parts = await meshFileParts(new GameFiles(ctx), mesh, fileBase(mesh));
  if (!parts?.length) throw new Error(`${main.name}: \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D \u043C\u0435\u0448 ${mesh} \u2014 \u043E\u0442\u043A\u0440\u043E\u0439\u0442\u0435 \xAB\u041F\u0430\u043F\u043A\u0443 \u0438\u0433\u0440\u044B\u2026\xBB`);
  return { meshes: parts, skeleton: null, motions: [], bounds: boundsOf(parts), defaultZUp: false, cameraYaw: 0, info: [`HPL2 ent \xB7 ${main.name} \u2192 ${fileBase(mesh)} (Collada)`] };
}
var init_ent = __esm({
  "packages/hpl2/dist/ent.js"() {
    "use strict";
    init_geometry();
    init_files();
    init_map();
    init_model();
  }
});

// packages/assimp/dist/i18n.js
var EN5;
var init_i18n3 = __esm({
  "packages/assimp/dist/i18n.js"() {
    "use strict";
    EN5 = {
      "title": "assimp (bridge)",
      "groups": {
        "\u0424\u043E\u0440\u043C\u0430\u0442\u044B (assimp)": "Formats (assimp)"
      },
      "presets": {
        "assimp-auto": {
          "title": "Auto (any assimp format)",
          "hint": "For .obj/.gltf, select the .mtl/.bin together with the model."
        },
        "obj": {
          "hint": "Select the .obj and .mtl together (Ctrl/Shift)."
        },
        "other": {
          "title": "Other (LWO, BVH, DXF, 3MF, MS3D, ASE\u2026)"
        }
      }
    };
  }
});

// packages/assimp/dist/convert.js
function matName(scene, mi) {
  for (const p of scene.materials?.[mi]?.properties ?? []) if (p.key === "?mat.name" && typeof p.value === "string") return p.value;
  return "";
}
function texOf(scene, mi) {
  for (const p of scene.materials?.[mi]?.properties ?? []) if (p.key === "$tex.file" && (p.semantic === 1 || p.semantic === 12) && typeof p.value === "string") return p.value;
  return "";
}
function surfaceOf(scene, mi) {
  const props = scene.materials?.[mi]?.properties ?? [], tex = (sem) => props.find((p) => p.key === "$tex.file" && p.semantic === sem && typeof p.value === "string")?.value;
  const num = (k) => {
    const v = props.find((p) => p.key === k)?.value;
    return typeof v === "number" ? v : Array.isArray(v) && typeof v[0] === "number" ? v[0] : void 0;
  };
  const mr = tex(18), metal = tex(15), rough = tex(16), ao = tex(17);
  const s = {
    metallic: metal ? { map: metal, channel: metal === rough ? 2 : 0 } : mr ? { map: mr, channel: 2 } : void 0,
    roughness: rough ? { map: rough, channel: metal === rough ? 1 : 0 } : mr ? { map: mr, channel: 1 } : void 0,
    ao: ao ? { map: ao, channel: 0 } : void 0,
    metallicFactor: num("$mat.metallicFactor"),
    roughnessFactor: num("$mat.roughnessFactor"),
    source: "assimp"
  };
  return s.metallic || s.roughness || s.ao || s.metallicFactor !== void 0 || s.roughnessFactor !== void 0 ? s : void 0;
}
function convertScene(scene) {
  const nodes = [], inst = [];
  (function walk2(nd, parent) {
    const idx = nodes.length;
    nodes.push({ name: nd.name, parent, local: nd.transformation ? transpose(nd.transformation) : identity(), offset: null });
    for (const m of nd.meshes ?? []) inst.push({ m, node: idx });
    for (const c of nd.children ?? []) walk2(c, idx);
  })(scene.rootnode, -1);
  const byName = /* @__PURE__ */ new Map();
  nodes.forEach((x, i) => {
    if (!byName.has(x.name)) byName.set(x.name, i);
  });
  for (const sm of scene.meshes ?? [])
    for (const b of sm.bones ?? []) {
      const ni = byName.get(b.name);
      if (ni !== void 0 && !nodes[ni].offset && b.offsetmatrix) nodes[ni].offset = transpose(b.offsetmatrix);
    }
  const meshes = [];
  for (const it of inst) {
    const sm = scene.meshes?.[it.m];
    if (!sm) continue;
    const V = sm.vertices ?? [], n = V.length / 3;
    if (!n) continue;
    const tris = [];
    for (const f of sm.faces ?? []) for (let k = 1; k + 1 < f.length; k++) tris.push(f[0], f[k], f[k + 1]);
    if (!tris.length) continue;
    const pos = Float32Array.from(V), uv = new Float32Array(n * 2);
    let nor;
    if (sm.normals && sm.normals.length === n * 3) {
      nor = Float32Array.from(sm.normals);
      for (let i = 0; i < n; i++) {
        const l = Math.hypot(nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]) || 1;
        nor[i * 3] /= l;
        nor[i * 3 + 1] /= l;
        nor[i * 3 + 2] /= l;
      }
    } else nor = computeNormals(pos, tris);
    const tc = sm.texturecoords?.[0], nc = sm.numuvcomponents?.[0] || 2;
    if (tc) for (let i = 0; i < n; i++) {
      uv[i * 2] = tc[i * nc];
      uv[i * 2 + 1] = 1 - tc[i * nc + 1];
    }
    const bone = new Float32Array(n * 4), weight = new Float32Array(n * 4);
    let rigid = -1;
    const getRigid = () => {
      if (rigid < 0) {
        rigid = nodes.length;
        nodes.push({ name: "#rigid", parent: it.node, local: identity(), offset: null });
      }
      return rigid;
    };
    if (sm.bones && sm.bones.length) {
      const inf = Array.from({ length: n }, () => []);
      for (const b of sm.bones) {
        const ni = byName.get(b.name);
        if (ni === void 0) continue;
        for (const [v, w] of b.weights ?? []) if (v < n && w > 0) inf[v].push([ni, w]);
      }
      for (let v = 0; v < n; v++) {
        const l = inf[v].sort((p, q) => q[1] - p[1]).slice(0, 4), sum = l.reduce((s, x) => s + x[1], 0);
        if (!l.length) {
          bone[v * 4] = getRigid();
          weight[v * 4] = 1;
          continue;
        }
        l.forEach(([ni, w], k) => {
          bone[v * 4 + k] = ni;
          weight[v * 4 + k] = w / sum;
        });
      }
    } else {
      const r = getRigid();
      for (let v = 0; v < n; v++) {
        bone[v * 4] = r;
        weight[v * 4] = 1;
      }
    }
    meshes.push({
      name: sm.name || `mesh ${it.m}`,
      texture: texOf(scene, sm.materialindex),
      material: matName(scene, sm.materialindex),
      surface: surfaceOf(scene, sm.materialindex),
      shader: "",
      vertexCount: n,
      pos,
      nor,
      uv,
      bone,
      weight,
      indices: makeIndices(n, tris),
      skinned: true
    });
  }
  if (!meshes.length) throw new Error("\u0412 \u0441\u0446\u0435\u043D\u0435 \u043D\u0435\u0442 \u0433\u0435\u043E\u043C\u0435\u0442\u0440\u0438\u0438");
  const sk = new NodeSkeleton(nodes);
  const motions = (scene.animations ?? []).map((a, i) => {
    const tps = a.tickspersecond && a.tickspersecond > 0 ? a.tickspersecond : TPS_DEFAULT, chan = /* @__PURE__ */ new Map();
    let maxT = 0;
    for (const c of a.channels ?? []) {
      const ni = byName.get(c.name ?? c.nodename);
      if (ni === void 0) continue;
      const ch = { pos: c.positionkeys?.length ? c.positionkeys : null, rot: c.rotationkeys?.length ? c.rotationkeys : null, scl: c.scalingkeys?.length ? c.scalingkeys : null };
      for (const k of [ch.pos, ch.rot, ch.scl]) if (k) maxT = Math.max(maxT, k[k.length - 1][0]);
      chan.set(ni, ch);
    }
    return { kind: "node", name: a.name || `anim ${i}`, tps, chan, duration: (a.duration && a.duration > 0 ? a.duration : maxT) / tps || 1 / tps };
  });
  const bounds = skinnedBounds(sk, meshes);
  return {
    meshes,
    skeleton: sk,
    motions,
    bounds,
    flipZ: false,
    info: [`\u041C\u0435\u0448\u0435\u0439: ${meshes.length}, \u0432\u0435\u0440\u0448\u0438\u043D: ${sumVerts(meshes)}, \u0442\u0440\u0435\u0443\u0433\u043E\u043B\u044C\u043D\u0438\u043A\u043E\u0432: ${sumTris(meshes)}`, `\u0423\u0437\u043B\u043E\u0432/\u043A\u043E\u0441\u0442\u0435\u0439: ${sk.n}`, `\u0410\u043D\u0438\u043C\u0430\u0446\u0438\u0439: ${motions.length}`]
  };
}
var TPS_DEFAULT;
var init_convert = __esm({
  "packages/assimp/dist/convert.js"() {
    "use strict";
    init_geometry();
    init_math();
    init_skeleton();
    TPS_DEFAULT = 25;
  }
});

// packages/assimp/dist/runtime.js
var runtime_exports = {};
__export(runtime_exports, {
  ASSIMP_MISSING: () => ASSIMP_MISSING,
  configureAssimp: () => configureAssimp,
  getAssimp: () => getAssimp,
  loadWithAssimp: () => loadWithAssimp,
  readScene: () => readScene
});
function configureAssimp(o) {
  options = { ...options, ...o };
  pending = null;
}
function loadScript(src) {
  return new Promise((ok, fail) => {
    const s = document.createElement("script");
    s.src = src;
    s.onload = () => ok();
    s.onerror = () => {
      s.remove();
      fail(new Error("\u043D\u0435\u0442 " + src));
    };
    document.head.append(s);
  });
}
function getAssimp() {
  if (pending) return pending;
  pending = (async () => {
    if (options.factory) return options.factory();
    const g = globalThis;
    const base = options.baseUrl ?? (typeof document !== "undefined" ? new URL("lib/", document.baseURI).href : "");
    if (!g.assimpjs) {
      if (typeof document === "undefined") throw new Error(ASSIMP_MISSING);
      let ok = false;
      for (const n of options.scripts ?? ["assimpjs-all.js", "assimpjs.js"]) {
        try {
          await loadScript(new URL(n, base).href);
          ok = true;
          break;
        } catch {
        }
      }
      if (!ok || !g.assimpjs) throw new Error(ASSIMP_MISSING);
    }
    return g.assimpjs({ locateFile: (f) => new URL(f, base).href });
  })();
  pending.catch(() => {
    pending = null;
  });
  return pending;
}
async function readScene(files2, main) {
  const ajs = await getAssimp();
  const fl = new ajs.FileList();
  for (const f of [main, ...files2.filter((f2) => f2 !== main)]) fl.AddFile(f.name, new Uint8Array(await f.arrayBuffer()));
  const res = ajs.ConvertFileList(fl, "assjson");
  if (!res.IsSuccess() || res.FileCount() === 0) throw new Error("assimp \u043D\u0435 \u0441\u043C\u043E\u0433 \u043F\u0440\u043E\u0447\u0438\u0442\u0430\u0442\u044C \u0444\u0430\u0439\u043B (" + res.GetErrorCode() + ")");
  return JSON.parse(decodeText2(res.GetFile(0).GetContent()));
}
async function loadWithAssimp(files2, main) {
  return convertScene(await readScene(files2, main));
}
var options, pending, ASSIMP_MISSING;
var init_runtime = __esm({
  "packages/assimp/dist/runtime.js"() {
    "use strict";
    init_binary();
    init_convert();
    options = {};
    pending = null;
    ASSIMP_MISSING = "assimpjs \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D. \u0421\u043A\u043E\u043F\u0438\u0440\u0443\u0439\u0442\u0435 assimpjs-all.js \u0438 assimpjs-all.wasm (\u0438\u043B\u0438 assimpjs.js/.wasm) \u0438\u0437 npm-\u043F\u0430\u043A\u0435\u0442\u0430 assimpjs/dist \u0432 \u043F\u0430\u043F\u043A\u0443 lib/ \u0438 \u043F\u0435\u0440\u0435\u0437\u0430\u0433\u0440\u0443\u0437\u0438\u0442\u0435 \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u0443.";
  }
});

// packages/assimp/dist/index.js
var dist_exports = {};
__export(dist_exports, {
  ASSIMP_EXTENSIONS: () => ASSIMP_EXTENSIONS,
  ASSIMP_MISSING: () => ASSIMP_MISSING,
  assimpEngine: () => assimpEngine,
  configureAssimp: () => configureAssimp,
  convertScene: () => convertScene,
  loadWithAssimp: () => loadWithAssimp
});
var ASSIMP_EXTENSIONS, ui, fmt, assimpEngine;
var init_dist2 = __esm({
  "packages/assimp/dist/index.js"() {
    "use strict";
    init_plugin();
    init_i18n3();
    init_runtime();
    init_convert();
    ASSIMP_EXTENSIONS = ["gltf", "glb", "fbx", "obj", "dae", "3ds", "stl", "ply", "blend", "x", "md5mesh", "md2", "md3", "bvh", "lwo", "off", "dxf", "ms3d", "smd", "3mf", "ase", "ac", "ifc", "xgl", "cob", "b3d", "ogex"];
    ui = { zUp: true };
    fmt = (id, title, exts, hint) => ({ id, group: "\u0424\u043E\u0440\u043C\u0430\u0442\u044B (assimp)", title, engine: "assimp", formats: ["assimp"], ui, status: "bridge", hint, extensions: exts });
    assimpEngine = defineEngine2({
      id: "assimp",
      title: "assimp (\u043C\u043E\u0441\u0442)",
      i18n: { en: EN5 },
      formats: [
        {
          id: "assimp",
          title: "assimp (glTF, FBX, OBJ, DAE\u2026)",
          engine: "assimp",
          extensions: ASSIMP_EXTENSIONS,
          status: "bridge",
          load: async (main, ctx) => (await Promise.resolve().then(() => (init_runtime(), runtime_exports))).loadWithAssimp(ctx.files, main)
        }
      ],
      games: [
        fmt("assimp-auto", "\u0410\u0432\u0442\u043E (\u043B\u044E\u0431\u043E\u0439 \u0444\u043E\u0440\u043C\u0430\u0442 assimp)", ASSIMP_EXTENSIONS, "\u0414\u043B\u044F .obj/.gltf \u0432\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u0432\u043C\u0435\u0441\u0442\u0435 \u0441 \u043C\u043E\u0434\u0435\u043B\u044C\u044E .mtl/.bin."),
        fmt("gltf", "glTF / GLB", ["gltf", "glb"]),
        fmt("fbx", "FBX", ["fbx"]),
        fmt("obj", "Wavefront OBJ", ["obj"], "\u0412\u044B\u0431\u0435\u0440\u0438\u0442\u0435 .obj \u0438 .mtl \u043E\u0434\u043D\u043E\u0432\u0440\u0435\u043C\u0435\u043D\u043D\u043E (Ctrl/Shift)."),
        fmt("dae", "Collada (DAE)", ["dae"]),
        fmt("3ds", "3DS", ["3ds"]),
        fmt("blend", "Blender (.blend)", ["blend"]),
        fmt("stl", "STL", ["stl"]),
        fmt("ply", "PLY", ["ply"]),
        fmt("x", "DirectX (.x)", ["x"]),
        fmt("md", "Quake/Doom: MD2, MD3, MD5", ["md2", "md3", "md5mesh"]),
        fmt("smd", "Source: SMD", ["smd"]),
        fmt("other", "\u041F\u0440\u043E\u0447\u0438\u0435 (LWO, BVH, DXF, 3MF, MS3D, ASE\u2026)", ["lwo", "bvh", "dxf", "3mf", "ms3d", "ase", "ac", "off", "ifc", "xgl", "cob", "b3d", "ogex"])
      ]
    });
  }
});

// packages/hpl2/dist/index.js
var ui2, FORMATS, game, head, hpl2Engine;
var init_dist3 = __esm({
  "packages/hpl2/dist/index.js"() {
    "use strict";
    init_binary();
    init_plugin();
    init_mat();
    init_msh();
    init_i18n2();
    init_files();
    init_xml();
    ui2 = { zUp: true, motionLabel: "\u0410\u043D\u0438\u043C\u0430\u0446\u0438\u044F .anm\u2026" };
    FORMATS = ["hpl2-msh", "hpl2-map", "hpl2-ent", "hpl2-dae"];
    game = (id, title, hint) => ({ id, group: "\u0418\u0433\u0440\u044B", title, engine: "hpl2", formats: FORMATS, hint, ui: ui2, status: "beta" });
    head = (h) => {
      let s = "";
      for (let i = 0; i < Math.min(h.length, 256); i++) s += String.fromCharCode(h[i]);
      return s;
    };
    hpl2Engine = defineEngine2({
      id: "hpl2",
      title: "HPL Engine 2",
      i18n: { en: EN4 },
      formats: [
        {
          id: "hpl2-msh",
          title: "HPL2 mesh (.msh)",
          engine: "hpl2",
          extensions: ["msh"],
          motionExtensions: ["anm"],
          status: "beta",
          sniff: (h) => isMsh(h) ? 1 : 0,
          load: async (main, ctx) => (await Promise.resolve().then(() => (init_model(), model_exports))).loadMsh(main, ctx)
        },
        {
          id: "hpl2-map",
          title: "HPL2 level (.map)",
          engine: "hpl2",
          extensions: ["map"],
          status: "beta",
          sniff: (h) => /<Level[\s>]/.test(head(h)) ? 1 : 0,
          load: async (main, ctx) => (await Promise.resolve().then(() => (init_map(), map_exports))).loadMap(main, ctx)
        },
        {
          id: "hpl2-ent",
          title: "HPL2 entity (.ent)",
          engine: "hpl2",
          extensions: ["ent"],
          motionExtensions: ["anm"],
          status: "beta",
          sniff: (h) => /<Entity[\s>]/.test(head(h)) ? 1 : 0,
          load: async (main, ctx) => (await Promise.resolve().then(() => (init_ent(), ent_exports))).loadEnt(main, ctx)
        },
        {
          id: "hpl2-dae",
          title: "HPL2 Collada (.dae) + .mat",
          engine: "hpl2",
          extensions: ["dae"],
          status: "beta",
          load: async (main, ctx) => (await Promise.resolve().then(() => (init_dist2(), dist_exports))).loadWithAssimp(ctx.files, main)
        }
      ],
      materials: [
        {
          // HPL2 .mat next to the model (looked up by material name in the "Game folder")
          id: "hpl-mat",
          async resolve(mesh, lib) {
            if (!mesh.material) return null;
            const base = baseName2(mesh.material).toLowerCase().replace(/\.[^.]+$/, "");
            const hit = lib.findByBase(base + ".mat");
            if (!hit) return null;
            const tex = matDiffuse(await lib.readText(hit));
            return tex ? lib.find(tex) : null;
          }
        }
      ],
      games: [
        game("amnesia", "Amnesia: The Dark Descent (HPL2)", "\u041C\u043E\u0434\u0435\u043B\u0438 .msh (\u0441\u043A\u0435\u043B\u0435\u0442, \u0430\u043D\u0438\u043C\u0430\u0446\u0438\u0438 .anm \u0438\u0437 \u043F\u0430\u043F\u043A\u0438 animations), \u0443\u0440\u043E\u0432\u043D\u0438 .map (maps/\u2026), \u0441\u0443\u0449\u043D\u043E\u0441\u0442\u0438 .ent; .dae \u2014 \u0447\u0435\u0440\u0435\u0437 assimp. \u041E\u0442\u043A\u0440\u043E\u0439\u0442\u0435 \xAB\u041F\u0430\u043F\u043A\u0443 \u0438\u0433\u0440\u044B\u2026\xBB (\u043F\u0430\u043F\u043A\u0430 Amnesia) \u2014 \u043C\u0435\u0448\u0438, \u043C\u0430\u0442\u0435\u0440\u0438\u0430\u043B\u044B .mat \u0438 \u0442\u0435\u043A\u0441\u0442\u0443\u0440\u044B \u043D\u0430\u0439\u0434\u0443\u0442\u0441\u044F \u043F\u043E \u043F\u0443\u0442\u044F\u043C."),
        game("amfp", "Amnesia: A Machine for Pigs (HPL2)", "\u041A\u0430\u043A \u0434\u043B\u044F TDD: .msh / .anm, \u0443\u0440\u043E\u0432\u043D\u0438 .map, .ent, .mat. \xAB\u041F\u0430\u043F\u043A\u0430 \u0438\u0433\u0440\u044B\u2026\xBB \u2014 \u043F\u0430\u043F\u043A\u0430 \u0438\u0433\u0440\u044B.")
      ]
    });
  }
});

// packages/hpl1/src/map.ts
var map_exports2 = {};
__export(map_exports2, {
  bakeRest: () => bakeRest,
  isHpl1Map: () => isHpl1Map,
  loadHpl1Ent: () => loadHpl1Ent,
  loadHpl1Map: () => loadHpl1Map,
  loadHpl1Static: () => loadHpl1Static,
  refFiles: () => refFiles
});
async function withMaterials(files2, meshes, label, overrides) {
  const out2 = [];
  for (const m of meshes) {
    const node = m.nodeName ?? m.name;
    const over = overrides?.get((m.geometryName ?? "").toLowerCase()) ?? overrides?.get(node.toLowerCase());
    const matName2 = over ?? (m.texture ? texBase(m.texture) : "");
    const mat = matName2 ? await files2.mat(matName2) : null;
    const name = label ? `${label} \xB7 ${node}` : node;
    const r = { ...m, name, texture: mat?.diffuse || (m.texture ? m.texture.replace(/\|/g, ":") : matName2), material: matName2 || m.material };
    if (mat?.normal) r.normalMap = mat.normal;
    if (mat?.alpha) r.alphaTest = true;
    if (mat?.hide) r.defaultHidden = true;
    out2.push(r);
  }
  return out2;
}
async function modelMeshes(files2, path) {
  const dae = await files2.text(path);
  if (!dae) return null;
  const own = parseCollada(dae.text, { skip: isHelper }).meshes;
  if (own.length) return { path: dae.path, meshes: own };
  try {
    const u8 = new TextEncoder().encode(dae.text), name = fileBase(dae.path);
    const vf = { name, path: dae.path, size: u8.length, arrayBuffer: async () => u8.slice().buffer };
    return { path: dae.path, meshes: bakeRest(await (await Promise.resolve().then(() => (init_dist2(), dist_exports))).loadWithAssimp([vf], vf)) };
  } catch {
    return { path: dae.path, meshes: [] };
  }
}
function bakeRest(model) {
  const sk = model.skeleton;
  if (!sk) return model.meshes;
  sk.pose(null, 0, false);
  const nodes = sk.nodes ?? [];
  const helper = (i) => {
    for (let k = i; k >= 0; k = nodes[k].parent) if (isHelper(nodes[k].name)) return true;
    return false;
  };
  const out2 = [];
  for (const m of model.meshes) {
    if (m.skinned && m.vertexCount && helper(m.bone[0])) continue;
    const pos = new Float32Array(m.vertexCount * 3), nor = new Float32Array(m.vertexCount * 3);
    for (let v = 0; v < m.vertexCount; v++) {
      const x = m.pos[v * 3], y = m.pos[v * 3 + 1], z = m.pos[v * 3 + 2], a = m.nor[v * 3], b = m.nor[v * 3 + 1], c = m.nor[v * 3 + 2];
      for (let k = 0; k < 4; k++) {
        const w = m.skinned ? m.weight[v * 4 + k] : k === 0 ? 1 : 0;
        if (!w) continue;
        const M = m.skinned ? sk.skinV[m.bone[v * 4 + k]] : [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
        for (let r = 0; r < 3; r++) {
          pos[v * 3 + r] += w * (M[r] * x + M[4 + r] * y + M[8 + r] * z + M[12 + r]);
          nor[v * 3 + r] += w * (M[r] * a + M[4 + r] * b + M[8 + r] * c);
        }
      }
      const l = Math.hypot(nor[v * 3], nor[v * 3 + 1], nor[v * 3 + 2]) || 1;
      for (let r = 0; r < 3; r++) nor[v * 3 + r] /= l;
    }
    const weight = new Float32Array(m.vertexCount * 4);
    for (let v = 0; v < m.vertexCount; v++) weight[v * 4] = 1;
    out2.push({ ...m, pos, nor, bone: new Float32Array(m.vertexCount * 4), weight, skinned: false });
  }
  return out2;
}
function refFiles(node) {
  const p = node.replace(/^_/, "").split("_").filter(Boolean);
  if (p.length < 3 || p[0].toLowerCase() !== "ref") return [];
  return [p.slice(1, -1).join("_"), p.slice(2).join("_")];
}
async function loadHpl1Map(main, ctx, xml) {
  const text = xml ?? new TextDecoder().decode(await main.arrayBuffer());
  const files2 = new GameFiles(ctx);
  const scene = parseCollada(text, { skip: isHelper });
  const meshes = await withMaterials(files2, scene.meshes, "");
  const B = new LevelBuilder();
  const protos = /* @__PURE__ */ new Map();
  const missing = /* @__PURE__ */ new Set();
  let refs = 0, placed = 0;
  for (const n of scene.nodes) {
    if (!n.skipped || !/^_ref_/i.test(n.name)) continue;
    refs++;
    let pr;
    for (const file of refFiles(n.name)) {
      const key = file.toLowerCase();
      pr = protos.get(key);
      if (pr) break;
      const ent = await files2.text(setExt(file, "ent"));
      if (!ent) continue;
      const model = (at(xmlFirst(ent.text, "GRAPHICS"), "ModelFile") ?? "").trim() || file;
      const overrides = /* @__PURE__ */ new Map();
      for (const s of xmlAll(ent.text, "SUBMESH")) {
        const nm = at(s, "Name"), mf = at(s, "MaterialFile");
        if (nm && mf) overrides.set(nm.toLowerCase(), mf);
      }
      const src = await modelMeshes(files2, /\.\w+$/.test(model) ? model : model + ".dae");
      const parts = src ? await withMaterials(files2, src.meshes, file, overrides) : [];
      pr = [false, true].flatMap((hidden) => {
        const ps = parts.filter((m) => !!m.defaultHidden === hidden);
        return ps.length ? [{ pi: B.proto(key + (hidden ? "#fx" : ""), ps, hidden ? "entity-fx" : "entity", (q) => `${file} \xB7 ${q.material || q.texture}`, hidden), parts: ps }] : [];
      });
      if (!pr.length) missing.add(model);
      protos.set(key, pr);
      break;
    }
    if (!pr) {
      missing.add(refFiles(n.name)[0] + ".ent");
      continue;
    }
    for (const q of pr) B.place(q.pi, q.parts, n.world, n.name.slice(5), "entity");
    if (pr.length) placed++;
  }
  meshes.push(...B.build());
  if (!meshes.length) throw new Error(`${main.name}: \u0432 \u0443\u0440\u043E\u0432\u043D\u0435 \u043D\u0435\u0442 \u0433\u0435\u043E\u043C\u0435\u0442\u0440\u0438\u0438`);
  const info = [
    `HPL1 map \xB7 ${main.name}`,
    `\u0441\u0435\u0442\u043E\u043A: ${meshes.length}, \u0442\u0440\u0435\u0443\u0433\u043E\u043B\u044C\u043D\u0438\u043A\u043E\u0432: ${Math.round(meshes.reduce((s, m) => s + m.indices.length / 3, 0))}`,
    `\u043A\u043E\u043C\u043D\u0430\u0442: ${scene.nodes.filter((n) => /^_room/i.test(n.name)).length}, \u0441\u0443\u0449\u043D\u043E\u0441\u0442\u0435\u0439 (_ref): ${refs}, \u0440\u0430\u0437\u043C\u0435\u0449\u0435\u043D\u043E: ${placed}`
  ];
  if (missing.size) info.push(`\u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u043E: ${missing.size} (${[...missing].slice(0, 3).join(", ")}${missing.size > 3 ? "\u2026" : ""}) \u2014 \u043E\u0442\u043A\u0440\u043E\u0439\u0442\u0435 \xAB\u041F\u0430\u043F\u043A\u0443 \u0438\u0433\u0440\u044B\u2026\xBB (redist)`);
  const vis = meshes.filter((m) => !m.defaultHidden);
  return { meshes, instances: B.scene, skeleton: null, motions: [], bounds: boundsOf(vis.length ? vis : meshes), defaultZUp: false, cameraYaw: 0, info };
}
async function loadHpl1Ent(main, ctx) {
  const text = new TextDecoder().decode(await main.arrayBuffer());
  const files2 = new GameFiles(ctx);
  const own = main.name.replace(/\.ent$/i, "");
  const model = (at(xmlFirst(text, "GRAPHICS"), "ModelFile") ?? "").trim() || own;
  const overrides = /* @__PURE__ */ new Map();
  for (const s of xmlAll(text, "SUBMESH")) {
    const nm = at(s, "Name"), mf = at(s, "MaterialFile");
    if (nm && mf) overrides.set(nm.toLowerCase(), mf);
  }
  const src = await modelMeshes(files2, /\.\w+$/.test(model) ? model : model + ".dae");
  if (!src) throw new Error(`${main.name}: \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u0430 \u043C\u043E\u0434\u0435\u043B\u044C ${model}.dae \u2014 \u043E\u0442\u043A\u0440\u043E\u0439\u0442\u0435 \xAB\u041F\u0430\u043F\u043A\u0443 \u0438\u0433\u0440\u044B\u2026\xBB`);
  const meshes = await withMaterials(files2, src.meshes, "", overrides);
  if (!meshes.length) throw new Error(`${main.name}: \u0432 ${model}.dae \u043D\u0435\u0442 \u0433\u0435\u043E\u043C\u0435\u0442\u0440\u0438\u0438`);
  const vis = meshes.filter((m) => !m.defaultHidden);
  return { meshes, skeleton: null, motions: [], bounds: boundsOf(vis.length ? vis : meshes), defaultZUp: false, cameraYaw: 0, info: [`HPL1 ent \xB7 ${main.name} \u2192 ${fileBase(src.path)}`] };
}
async function loadHpl1Static(main, ctx, xml) {
  const meshes = await withMaterials(new GameFiles(ctx), parseCollada(xml, { skip: isHelper }).meshes, "");
  if (!meshes.length) throw new Error(`${main.name}: \u0432 \u0444\u0430\u0439\u043B\u0435 \u043D\u0435\u0442 \u0433\u0435\u043E\u043C\u0435\u0442\u0440\u0438\u0438`);
  const vis = meshes.filter((m) => !m.defaultHidden);
  return { meshes, skeleton: null, motions: [], bounds: boundsOf(vis.length ? vis : meshes), defaultZUp: false, cameraYaw: 0, info: [`HPL1 Collada 1.3 \xB7 ${main.name}`] };
}
var texBase, isHelper, isHpl1Map;
var init_map2 = __esm({
  "packages/hpl1/src/map.ts"() {
    "use strict";
    init_dist();
    init_geometry();
    init_levelbuilder();
    init_dist3();
    texBase = (p) => fileBase(p.replace(/\|/g, "/")).replace(/\.[^.]*$/, "");
    isHelper = (name) => name.startsWith("_") && !/^_room/i.test(name);
    isHpl1Map = (xml) => /name="_(room|ref_)/i.test(xml);
  }
});

// packages/hpl2/src/xml.ts
function attrsOf2(tag) {
  const out2 = {};
  ATTR2.lastIndex = 0;
  let m;
  while (m = ATTR2.exec(tag)) out2[m[1]] = m[2];
  return out2;
}
function xmlAll2(xml, name) {
  const out2 = [], re = new RegExp(`<${name}(?=[\\s/>])`, "gi");
  let m;
  while (m = re.exec(xml)) {
    const end = xml.indexOf(">", m.index);
    if (end < 0) break;
    const tag = xml.slice(m.index, end + 1), attrs = attrsOf2(tag.slice(name.length + 1));
    if (tag.endsWith("/>")) {
      out2.push({ tag: name, attrs, body: "" });
      re.lastIndex = end;
      continue;
    }
    const close = new RegExp(`</${name}\\s*>`, "gi");
    close.lastIndex = end;
    const c = close.exec(xml), stop = c ? c.index : xml.length;
    out2.push({ tag: name, attrs, body: xml.slice(end + 1, stop) });
    re.lastIndex = c ? c.index + c[0].length : xml.length;
  }
  return out2;
}
function at2(e, name) {
  if (!e) return void 0;
  if (name in e.attrs) return e.attrs[name];
  const l = name.toLowerCase();
  for (const k in e.attrs) if (k.toLowerCase() === l) return e.attrs[k];
  return void 0;
}
var ATTR2, xmlFirst2, vec2, nums3;
var init_xml2 = __esm({
  "packages/hpl2/src/xml.ts"() {
    "use strict";
    ATTR2 = /([\w:.-]+)\s*=\s*"([^"]*)"/g;
    xmlFirst2 = (xml, name) => xmlAll2(xml, name)[0];
    vec2 = (s, def) => {
      if (!s) return def;
      const v = s.trim().split(/\s+/).map(Number);
      return def.map((d, i) => Number.isFinite(v[i]) ? v[i] : d);
    };
    nums3 = (s) => s ? s.trim().split(/\s+/).filter(Boolean).map(Number) : [];
  }
});

// packages/hpl2/src/mat.ts
function matDiffuse2(xml) {
  const m = /<\s*Diffuse\b[^>]*?\bFile\s*=\s*"([^"]*)"/i.exec(xml);
  return m ? m[1] : "";
}
function parseMat2(xml, matPath = "") {
  const dir = matPath.replace(/\\/g, "/").replace(/[^/]*$/, "");
  const main = xmlFirst2(xml, "Main"), units = xmlFirst2(xml, "TextureUnits")?.body ?? "";
  const file = (tag) => {
    const f = (at2(xmlFirst2(units, tag), "File") ?? "").replace(/\\/g, "/");
    return f && !f.includes("/") ? dir + f : f;
  };
  const type = (at2(main, "Type") ?? "").toLowerCase(), blend = (at2(main, "BlendMode") ?? "").toLowerCase();
  return {
    type,
    blend,
    diffuse: file("Diffuse"),
    normal: file("NMap"),
    specular: file("Specular"),
    // HPL1 types Modulative / ModulativeX2 / Additive; HPL2 decal or translucent with BlendMode Add / Mul / MulX2
    hide: /^(modulative|modulativex2|additive)$/.test(type) || (type === "decal" || type === "translucent") && /^(add|mul|mulx2)$/.test(blend),
    alpha: type === "decal" || type === "translucent" || type === "alpha" || (at2(main, "UseAlpha") ?? "").toLowerCase() === "true"
  };
}
var init_mat2 = __esm({
  "packages/hpl2/src/mat.ts"() {
    "use strict";
    init_xml2();
  }
});

// packages/hpl2/src/msh.ts
function header2(r) {
  if (r.u8.length < 8 || r.i32() !== MSH_MAGIC2) throw new Error("MSH: \u043D\u0435\u0432\u0435\u0440\u043D\u0430\u044F \u0441\u0438\u0433\u043D\u0430\u0442\u0443\u0440\u0430");
  const v = r.i32();
  if (v !== 7) throw new Error(`MSH: \u0432\u0435\u0440\u0441\u0438\u044F ${v} \u043D\u0435 \u043F\u043E\u0434\u0434\u0435\u0440\u0436\u0430\u043D\u0430 (\u043D\u0443\u0436\u043D\u0430 7)`);
}
function animation2(r) {
  const name = r.str(), length = r.f32(), nt = r.count(1 << 16), tracks = [];
  for (let t = 0; t < nt; t++) {
    const tn = r.str(), flags = r.i16(), nk = r.count(1 << 20), keys = [];
    for (let k = 0; k < nk; k++) {
      const time = r.f32(), tr2 = [r.f32(), r.f32(), r.f32()], q = [r.f32(), r.f32(), r.f32(), r.f32()];
      keys.push({ time, t: tr2, q });
    }
    tracks.push({ name: tn, flags, keys });
  }
  return { name, length, tracks };
}
function readMsh2(u8) {
  const r = new Reader2(u8);
  header2(r);
  const nSub = r.count(1 << 16);
  r.count(1 << 16);
  const hasSkeleton = r.bool();
  const bones = [];
  const bone = (parent) => {
    const name = r.str();
    r.str();
    const m = r.f32s(16), nc = r.count(1 << 16), me = bones.length;
    bones.push({ name, parent, m });
    for (let i = 0; i < nc; i++) bone(me);
  };
  if (hasSkeleton) {
    const n = r.count(1 << 16);
    for (let i = 0; i < n; i++) bone(-1);
  }
  const nodes = [];
  const node = (parent) => {
    const name = r.str(), m = r.f32s(16), flags = r.i32(), nc = r.count(1 << 16), me = nodes.length;
    nodes.push({ name, parent, m, flags });
    for (let i = 0; i < nc; i++) node(me);
  };
  {
    const n = r.count(1 << 16);
    for (let i = 0; i < n; i++) node(-1);
  }
  const submeshes = [];
  for (let s = 0; s < nSub; s++) {
    const name = r.str(), material = r.str(), m = r.f32s(16), scale = Array.from(r.f32s(3)), collide = r.bool();
    const nc = r.count(1 << 16);
    for (let i = 0; i < nc; i++) {
      r.i16();
      r.f32s(16);
      r.f32s(3);
      r.bool();
    }
    const np = r.count();
    const pairs = { vtx: new Int32Array(np), bone: new Int32Array(np), weight: new Float32Array(np) };
    for (let i = 0; i < np; i++) {
      pairs.vtx[i] = r.i32();
      pairs.bone[i] = r.i32();
      pairs.weight[i] = r.f32();
    }
    const vertexCount = r.count(), nTypes = r.count(64), arrays = [];
    for (let i = 0; i < nTypes; i++) {
      const type = r.i16(), format = r.i16();
      r.i32();
      const elements2 = r.count(16), n = vertexCount * elements2;
      let data;
      if (format === 0) data = r.f32s(n);
      else if (format === 1) data = r.i32s(n);
      else if (format === 2) {
        r.need(n);
        data = u8.slice(r.o, r.o + n);
        r.o += n;
      } else throw new Error(`MSH: \u043D\u0435\u0438\u0437\u0432\u0435\u0441\u0442\u043D\u044B\u0439 \u0444\u043E\u0440\u043C\u0430\u0442 \u0432\u0435\u0440\u0448\u0438\u043D ${format}`);
      arrays.push({ type, format, elements: elements2, data });
    }
    const indices = r.i32s(r.count());
    submeshes.push({ name, material, m, scale, collide, pairs, vertexCount, arrays, indices });
  }
  const animations = [];
  if (r.o < u8.length) {
    const n = r.count(1 << 12);
    for (let i = 0; i < n; i++) animations.push(animation2(r));
  }
  return { bones, nodes, submeshes, animations };
}
function readAnm2(u8) {
  const r = new Reader2(u8);
  header2(r);
  return animation2(r);
}
var MSH_MAGIC2, EL2, Reader2, isMsh2;
var init_msh2 = __esm({
  "packages/hpl2/src/msh.ts"() {
    "use strict";
    MSH_MAGIC2 = 1979925865;
    EL2 = { Normal: 0, Position: 1, Color0: 2, Color1: 3, Tangent: 4, Texture0: 5, Texture1: 6 };
    Reader2 = class {
      constructor(u8) {
        this.u8 = u8;
        this.dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
      }
      u8;
      o = 0;
      dv;
      need(n) {
        if (this.o + n > this.u8.length) throw new Error("MSH: \u0444\u0430\u0439\u043B \u043E\u0431\u0440\u0435\u0437\u0430\u043D");
      }
      i32() {
        this.need(4);
        const v = this.dv.getInt32(this.o, true);
        this.o += 4;
        return v;
      }
      i16() {
        this.need(2);
        const v = this.dv.getInt16(this.o, true);
        this.o += 2;
        return v;
      }
      f32() {
        this.need(4);
        const v = this.dv.getFloat32(this.o, true);
        this.o += 4;
        return v;
      }
      bool() {
        this.need(1);
        return this.u8[this.o++] !== 0;
      }
      str() {
        let e = this.o;
        while (e < this.u8.length && this.u8[e] !== 0) e++;
        let s = "";
        for (let i = this.o; i < e; i++) s += String.fromCharCode(this.u8[i]);
        this.o = Math.min(e + 1, this.u8.length);
        return s;
      }
      f32s(n) {
        this.need(n * 4);
        const out2 = new Float32Array(n);
        for (let i = 0; i < n; i++) out2[i] = this.dv.getFloat32(this.o + i * 4, true);
        this.o += n * 4;
        return out2;
      }
      i32s(n) {
        this.need(n * 4);
        const out2 = new Int32Array(n);
        for (let i = 0; i < n; i++) out2[i] = this.dv.getInt32(this.o + i * 4, true);
        this.o += n * 4;
        return out2;
      }
      count(max = 1 << 26) {
        const n = this.i32();
        if (n < 0 || n > max) throw new Error(`MSH: \u043D\u0435\u0432\u0435\u0440\u043D\u043E\u0435 \u0447\u0438\u0441\u043B\u043E \u044D\u043B\u0435\u043C\u0435\u043D\u0442\u043E\u0432 (${n})`);
        return n;
      }
    };
    isMsh2 = (h) => h.length >= 8 && h[0] === 105 && h[1] === 69 && h[2] === 3 && h[3] === 118;
  }
});

// packages/hpl2/src/files.ts
function findEntry2(archives, path) {
  const p = normPath3(path);
  for (const a of archives) {
    const e = a.lookup(p);
    if (e) return [a, e];
  }
  const b = fileBase2(p);
  for (const a of archives) {
    const e = a.byBase?.get(b);
    if (e) return [a, e];
  }
  for (const a of archives) {
    const e = a.entries.find((x) => x.path === p || x.path.endsWith("/" + p) || x.path.endsWith("/" + b));
    if (e) return [a, e];
  }
  return null;
}
var normPath3, fileBase2, setExt2, GameFiles2;
var init_files2 = __esm({
  "packages/hpl2/src/files.ts"() {
    "use strict";
    init_mat2();
    normPath3 = (p) => p.replace(/\\/g, "/").replace(/^\.\//, "").toLowerCase();
    fileBase2 = (p) => normPath3(p).split("/").pop() ?? "";
    setExt2 = (p, ext) => p.replace(/\.[^./]*$/, "") + "." + ext;
    GameFiles2 = class {
      constructor(ctx) {
        this.ctx = ctx;
      }
      ctx;
      cache = /* @__PURE__ */ new Map();
      mats = /* @__PURE__ */ new Map();
      read(path) {
        const key = normPath3(path);
        let p = this.cache.get(key);
        if (!p) {
          p = (async () => {
            const hit = findEntry2(this.ctx.archives, key);
            if (hit) return { path: hit[1].path, u8: await hit[0].read(hit[1]) };
            const u8 = await this.ctx.readPath(key);
            if (u8) return { path: key, u8 };
            const sib = await this.ctx.sibling(fileBase2(key));
            return sib ? { path: key, u8: new Uint8Array(sib) } : null;
          })();
          this.cache.set(key, p);
        }
        return p;
      }
      async text(path) {
        const f = await this.read(path);
        return f ? { path: f.path, text: new TextDecoder().decode(f.u8) } : null;
      }
      mat(path) {
        const key = normPath3(path.endsWith(".mat") ? path : setExt2(path, "mat"));
        let p = this.mats.get(key);
        if (!p) {
          p = this.text(key).then((t) => t ? parseMat2(t.text, t.path) : null);
          this.mats.set(key, p);
        }
        return p;
      }
    };
  }
});

// packages/hpl2/src/model.ts
var model_exports2 = {};
__export(model_exports2, {
  TPS: () => TPS2,
  animMotion: () => animMotion2,
  colMajor: () => colMajor2,
  invert: () => invert2,
  loadMsh: () => loadMsh2,
  mshMeshes: () => mshMeshes2,
  skeletonOf: () => skeletonOf2
});
function invert2(m) {
  const a = Array.from(m), o = new Float64Array(16);
  const [a00, a01, a02, a03, a10, a11, a12, a13, a20, a21, a22, a23, a30, a31, a32, a33] = a;
  const b00 = a00 * a11 - a01 * a10, b01 = a00 * a12 - a02 * a10, b02 = a00 * a13 - a03 * a10, b03 = a01 * a12 - a02 * a11;
  const b04 = a01 * a13 - a03 * a11, b05 = a02 * a13 - a03 * a12, b06 = a20 * a31 - a21 * a30, b07 = a20 * a32 - a22 * a30;
  const b08 = a20 * a33 - a23 * a30, b09 = a21 * a32 - a22 * a31, b10 = a21 * a33 - a23 * a31, b11 = a22 * a33 - a23 * a32;
  let det = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06;
  if (!det) {
    o[0] = o[5] = o[10] = o[15] = 1;
    return o;
  }
  det = 1 / det;
  o[0] = (a11 * b11 - a12 * b10 + a13 * b09) * det;
  o[1] = (a02 * b10 - a01 * b11 - a03 * b09) * det;
  o[2] = (a31 * b05 - a32 * b04 + a33 * b03) * det;
  o[3] = (a22 * b04 - a21 * b05 - a23 * b03) * det;
  o[4] = (a12 * b08 - a10 * b11 - a13 * b07) * det;
  o[5] = (a00 * b11 - a02 * b08 + a03 * b07) * det;
  o[6] = (a32 * b02 - a30 * b05 - a33 * b01) * det;
  o[7] = (a20 * b05 - a22 * b02 + a23 * b01) * det;
  o[8] = (a10 * b10 - a11 * b08 + a13 * b06) * det;
  o[9] = (a01 * b08 - a00 * b10 - a03 * b06) * det;
  o[10] = (a30 * b04 - a31 * b02 + a33 * b00) * det;
  o[11] = (a21 * b02 - a20 * b04 - a23 * b00) * det;
  o[12] = (a11 * b07 - a10 * b09 - a12 * b06) * det;
  o[13] = (a00 * b09 - a01 * b07 + a02 * b06) * det;
  o[14] = (a31 * b01 - a30 * b03 - a32 * b00) * det;
  o[15] = (a20 * b03 - a21 * b01 + a22 * b00) * det;
  return o;
}
function skeletonOf2(bones) {
  const world = [];
  const nodes = bones.map((b, i) => {
    const local = colMajor2(b.m);
    world[i] = b.parent >= 0 ? mulCol(world[b.parent], local) : local;
    return { name: b.name, parent: b.parent, local, offset: invert2(world[i]) };
  });
  return new NodeSkeleton(nodes);
}
function animMotion2(anim, bones, name) {
  const byName = new Map(bones.map((b, i) => [b.name.toLowerCase(), i]));
  const chan = /* @__PURE__ */ new Map();
  let end = anim.length;
  for (const tr2 of anim.tracks) {
    const bi = byName.get(tr2.name.toLowerCase());
    if (bi === void 0 || !tr2.keys.length) continue;
    const bind = matToTRS(colMajor2(bones[bi].m));
    const pos = [], rot = [];
    for (const k of tr2.keys) {
      const f = k.time * TPS2;
      end = Math.max(end, k.time);
      pos.push([f, [bind.t[0] + k.t[0], bind.t[1] + k.t[1], bind.t[2] + k.t[2]]]);
      rot.push([f, qmul3(bind.q, [k.q[3], k.q[0], k.q[1], k.q[2]])]);
    }
    chan.set(bi, { pos, rot, scl: null });
  }
  return { kind: "node", name, tps: TPS2, chan, duration: end, frames: Math.round(end * TPS2) + 1 };
}
async function mshMeshes2(file, opts = {}) {
  const out2 = [];
  const skin = opts.skin !== false && file.bones.length > 0;
  for (const s of file.submeshes) {
    const n = s.vertexCount;
    const arr = (t) => s.arrays.find((a) => a.type === t);
    const P = arr(EL2.Position), N = arr(EL2.Normal), T = arr(EL2.Texture0);
    if (!P || !n || !s.indices.length || s.collide && opts.colliders === false) continue;
    const pos = new Float32Array(n * 3), uv = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) pos[i * 3 + c] = Number(P.data[i * P.elements + c] ?? 0);
    if (T) for (let i = 0; i < n; i++) {
      uv[i * 2] = Number(T.data[i * T.elements]);
      uv[i * 2 + 1] = Number(T.data[i * T.elements + 1]);
    }
    const idx = Array.from(s.indices).filter((v) => v >= 0 && v < n);
    let nor;
    if (N && N.elements >= 3) {
      nor = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) nor[i * 3 + c] = Number(N.data[i * N.elements + c]);
    } else nor = computeNormals(pos, idx);
    const bone = new Float32Array(n * 4), weight = new Float32Array(n * 4);
    let skinned = false;
    if (skin && s.pairs.vtx.length) {
      const used = new Uint8Array(n);
      for (let k = 0; k < s.pairs.vtx.length; k++) {
        const v = s.pairs.vtx[k], b = s.pairs.bone[k], w = s.pairs.weight[k];
        if (v < 0 || v >= n || b < 0 || b >= file.bones.length || used[v] >= 4) continue;
        bone[v * 4 + used[v]] = b;
        weight[v * 4 + used[v]] = w;
        used[v]++;
      }
      for (let v = 0; v < n; v++) {
        const sum = weight[v * 4] + weight[v * 4 + 1] + weight[v * 4 + 2] + weight[v * 4 + 3];
        if (sum > 0) for (let c = 0; c < 4; c++) weight[v * 4 + c] /= sum;
        else weight[v * 4] = 1;
      }
      skinned = true;
    } else for (let v = 0; v < n; v++) weight[v * 4] = 1;
    const mat = opts.files && s.material ? await opts.files.mat(s.material) : null;
    const m = {
      name: opts.label ? `${opts.label} \xB7 ${s.name}` : s.name,
      texture: mat?.diffuse || s.material.replace(/\.mat$/i, ""),
      material: s.material,
      vertexCount: n,
      pos,
      nor,
      uv,
      bone,
      weight,
      indices: makeIndices(n, idx),
      skinned
    };
    if (mat?.normal) m.normalMap = mat.normal;
    if (mat?.alpha) m.alphaTest = true;
    if (s.collide || mat?.hide) m.defaultHidden = true;
    out2.push(m);
  }
  return out2;
}
function animationFiles2(main, ctx) {
  const p = normPath3(main.path ?? main.name), dir = p.includes("/") ? p.slice(0, p.lastIndexOf("/") + 1) : "";
  const out2 = [];
  if (dir) for (const a of ctx.archives) {
    if (!a.lookup(p)) continue;
    for (const e of a.entries) if (e.path.startsWith(dir) && e.path.endsWith(".anm")) out2.push({ label: e.path.slice(dir.length).replace(/\.anm$/, "").replace(/^animations\//, ""), read: () => a.read(e) });
    break;
  }
  for (const f of ctx.files) if (/\.anm$/i.test(f.name) && f !== main) out2.push({ label: f.name.replace(/\.anm$/i, ""), read: async () => new Uint8Array(await f.arrayBuffer()) });
  return out2.sort((x, y) => x.label.localeCompare(y.label));
}
async function loadMsh2(main, ctx) {
  const file = readMsh2(new Uint8Array(await main.arrayBuffer()));
  const files2 = new GameFiles2(ctx);
  const meshes = await mshMeshes2(file, { files: files2 });
  if (!meshes.length) throw new Error(`${main.name}: \u0432 \u043C\u043E\u0434\u0435\u043B\u0438 \u043D\u0435\u0442 \u0433\u0435\u043E\u043C\u0435\u0442\u0440\u0438\u0438`);
  const info = [`HPL2 MSH \xB7 ${main.name}`, `\u0441\u0435\u0442\u043E\u043A: ${meshes.length}, \u0442\u0440\u0435\u0443\u0433\u043E\u043B\u044C\u043D\u0438\u043A\u043E\u0432: ${meshes.reduce((s, m) => s + m.indices.length / 3, 0)}`];
  const vis = meshes.filter((m) => !m.defaultHidden);
  if (!file.bones.length) return { meshes, skeleton: null, motions: [], bounds: boundsOf(vis.length ? vis : meshes), defaultZUp: false, cameraYaw: 0, info };
  const skeleton = skeletonOf2(file.bones);
  const motions = file.animations.map((a, i) => animMotion2(a, file.bones, a.name.split(/[\\/]/).pop()?.replace(/\.dae_anim$/i, "") || `anim${i}`));
  for (const f of animationFiles2(main, ctx))
    motions.push({ kind: "node", name: f.label, tps: TPS2, chan: /* @__PURE__ */ new Map(), duration: 0, source: "model", load: async () => ({ ...animMotion2(readAnm2(await f.read()), file.bones, f.label), source: "model" }) });
  info.push(`\u043A\u043E\u0441\u0442\u0435\u0439: ${file.bones.length}${motions.length ? `, \u0430\u043D\u0438\u043C\u0430\u0446\u0438\u0439: ${motions.length}` : ""}`);
  return {
    meshes,
    skeleton,
    motions,
    bounds: skinnedBounds(skeleton, vis.length ? vis : meshes),
    defaultZUp: false,
    cameraYaw: 0,
    info,
    loadMotions: async (f) => [animMotion2(readAnm2(new Uint8Array(await f.arrayBuffer())), file.bones, f.name.replace(/\.anm$/i, ""))]
  };
}
var colMajor2, qmul3, TPS2;
var init_model2 = __esm({
  "packages/hpl2/src/model.ts"() {
    "use strict";
    init_geometry();
    init_math();
    init_skeleton();
    init_files2();
    init_msh2();
    colMajor2 = (m) => transpose(m);
    qmul3 = (a, b) => [
      a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3],
      a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2],
      a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1],
      a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0]
    ];
    TPS2 = 30;
  }
});

// packages/hpl2/src/map.ts
var map_exports3 = {};
__export(map_exports3, {
  decalMesh: () => decalMesh2,
  entMeshFile: () => entMeshFile2,
  entTarget: () => entTarget2,
  hplMatrix: () => hplMatrix2,
  loadMap: () => loadMap2,
  meshFileParts: () => meshFileParts2,
  planeMesh: () => planeMesh2
});
function hplMatrix2(pos, rot, scale) {
  const [cx, sx] = [Math.cos(rot[0]), Math.sin(rot[0])], [cy, sy] = [Math.cos(rot[1]), Math.sin(rot[1])], [cz, sz] = [Math.cos(rot[2]), Math.sin(rot[2])];
  const R = [
    [cz * cy, cz * sy * sx - sz * cx, cz * sy * cx + sz * sx],
    [sz * cy, sz * sy * sx + cz * cx, sz * sy * cx - cz * sx],
    [-sy, cy * sx, cy * cx]
  ];
  const M = new Array(16).fill(0);
  for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) M[c * 4 + r] = R[r][c] * scale[c];
  M[12] = pos[0];
  M[13] = pos[1];
  M[14] = pos[2];
  M[15] = 1;
  return M;
}
async function meshFileParts2(files2, path, label) {
  const msh = await files2.read(setExt2(path, "msh"));
  if (msh) {
    try {
      return (await mshMeshes2(readMsh2(msh.u8), { files: files2, label, skin: false, colliders: false })).map(plain2);
    } catch {
    }
  }
  const dae = await files2.text(setExt2(path, "dae"));
  if (!dae) return null;
  const scene = parseCollada(dae.text);
  const out2 = [];
  for (const m of scene.meshes) {
    const mat = m.material ? await files2.mat(fileBase2(m.material).replace(/-material$/, "")) : null;
    const tex = mat?.diffuse || m.texture;
    out2.push({ ...m, name: `${label} \xB7 ${m.nodeName}`, texture: tex, ...mat?.normal ? { normalMap: mat.normal } : {}, ...mat?.alpha ? { alphaTest: true } : {}, ...mat?.hide ? { defaultHidden: true } : {} });
  }
  return out2;
}
function fileIndex2(xml, tag) {
  const m = /* @__PURE__ */ new Map();
  const sec = xmlFirst2(xml, tag);
  if (sec) for (const f of xmlAll2(sec.body, "File")) m.set(at2(f, "Id") ?? "", (at2(f, "Path") ?? "").replace(/\\/g, "/"));
  return m;
}
function planeMesh2(e, name, texture) {
  const c1 = vec2(at2(e, "StartCorner"), [0, 0, 0]), c2 = vec2(at2(e, "EndCorner"), [0, 0, 0]);
  const uvs = [1, 2, 3, 4].map((i) => vec2(at2(e, `Corner${i}UV`), [0, 0]));
  const d = [c2[0] - c1[0], c2[1] - c1[1], c2[2] - c1[2]];
  const axes = [0, 1, 2].filter((i) => d[i] !== 0), normalAxis = [0, 1, 2].find((i) => d[i] === 0);
  if (axes.length !== 2 || normalAxis === void 0) return null;
  const [i1, i2] = axes;
  const tmp = [c1, c2, [0, 0, 0], [0, 0, 0]];
  for (let i = 2; i < 4; i++) {
    tmp[i][normalAxis] = tmp[0][normalAxis];
    tmp[i][i1] = tmp[i - 2][i1];
    tmp[i][i2] = tmp[3 - i][i2];
  }
  const center = [0, 1, 2].map((k) => (c1[k] + c2[k]) / 2);
  const coords = [];
  for (const t of tmp) {
    const a = t[i1] - center[i1], b = t[i2] - center[i2];
    coords[a <= 0 ? b > 0 ? 0 : 1 : b > 0 ? 3 : 2] = t;
  }
  const first2 = coords[1];
  if (!first2 || coords.length < 4 || coords.some((x) => !x)) return null;
  const pos = new Float32Array(12), nor = new Float32Array(12), uv = new Float32Array(8);
  for (let i = 0; i < 4; i++) {
    for (let k = 0; k < 3; k++) pos[i * 3 + k] = coords[i][k] - first2[k];
    nor[i * 3 + 1] = 1;
    uv[i * 2] = uvs[i][0];
    uv[i * 2 + 1] = uvs[i][1];
  }
  const weight = new Float32Array(16);
  weight[0] = weight[4] = weight[8] = weight[12] = 1;
  return { name, texture, vertexCount: 4, pos, nor, uv, bone: new Float32Array(16), weight, indices: Uint16Array.from([0, 1, 2, 2, 3, 0]), skinned: false };
}
function decalMesh2(e, name, texture) {
  const dm = xmlFirst2(e.body, "DecalMesh");
  if (!dm) return null;
  const n = +(at2(dm, "NumVerts") ?? 0);
  const P = nums3(at2(xmlFirst2(dm.body, "Positions"), "Array")), N = nums3(at2(xmlFirst2(dm.body, "Normals"), "Array"));
  const T = nums3(at2(xmlFirst2(dm.body, "TexCoords"), "Array")), I = nums3(at2(xmlFirst2(dm.body, "Indices"), "Array"));
  if (!n || P.length < n * 3 || !I.length) return null;
  const ps = Math.round(P.length / n), ns = Math.round(N.length / n), ts = Math.round(T.length / n);
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 3; k++) {
      pos[i * 3 + k] = P[i * ps + k];
      if (ns >= 3) nor[i * 3 + k] = N[i * ns + k];
    }
    if (ts >= 2) {
      uv[i * 2] = T[i * ts];
      uv[i * 2 + 1] = T[i * ts + 1];
    }
  }
  const idx = I.filter((v) => v >= 0 && v < n);
  const weight = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) weight[i * 4] = 1;
  return { name, texture, vertexCount: n, pos, nor: ns >= 3 ? nor : computeNormals(pos, idx), uv, bone: new Float32Array(n * 4), weight, indices: makeIndices(n, idx), skinned: false, alphaTest: true };
}
function transformMesh2(m, M) {
  const pos = new Float32Array(m.pos.length), nor = new Float32Array(m.nor.length);
  for (let i = 0; i < m.vertexCount; i++) {
    const x = m.pos[i * 3], y = m.pos[i * 3 + 1], z = m.pos[i * 3 + 2];
    pos[i * 3] = M[0] * x + M[4] * y + M[8] * z + M[12];
    pos[i * 3 + 1] = M[1] * x + M[5] * y + M[9] * z + M[13];
    pos[i * 3 + 2] = M[2] * x + M[6] * y + M[10] * z + M[14];
    const a = m.nor[i * 3], b = m.nor[i * 3 + 1], c = m.nor[i * 3 + 2];
    const nx = M[0] * a + M[4] * b + M[8] * c, ny = M[1] * a + M[5] * b + M[9] * c, nz = M[2] * a + M[6] * b + M[10] * c, l = Math.hypot(nx, ny, nz) || 1;
    nor[i * 3] = nx / l;
    nor[i * 3 + 1] = ny / l;
    nor[i * 3 + 2] = nz / l;
  }
  return { ...m, pos, nor };
}
async function loadMap2(main, ctx) {
  const xml = new TextDecoder().decode(await main.arrayBuffer());
  const contents = xmlFirst2(xml, "MapContents")?.body ?? xml;
  const files2 = new GameFiles2(ctx);
  const statics = fileIndex2(contents, "FileIndex_StaticObjects"), ents = fileIndex2(contents, "FileIndex_Entities"), decals = fileIndex2(contents, "FileIndex_Decals");
  const B = new LevelBuilder();
  const protos = /* @__PURE__ */ new Map();
  const missing = /* @__PURE__ */ new Set();
  const proto = async (key, load, kind) => {
    let p = protos.get(key);
    if (p === void 0) {
      const all = await load();
      if (!all) missing.add(key);
      const label = (q) => `${fileBase2(key)} \xB7 ${q.material ? fileBase2(q.material) : q.texture}`;
      p = [false, true].flatMap((hidden) => {
        const parts = (all ?? []).filter((m) => !!m.defaultHidden === hidden);
        return parts.length ? [{ pi: B.proto(key + (hidden ? "#fx" : ""), parts, hidden ? kind + "-fx" : kind, label, hidden), parts }] : [];
      });
      protos.set(key, p);
    }
    return p;
  };
  const transform = (e) => hplMatrix2(vec2(at2(e, "WorldPos"), [0, 0, 0]), vec2(at2(e, "Rotation"), [0, 0, 0]), vec2(at2(e, "Scale"), [1, 1, 1]));
  let nStatic = 0, nEnt = 0, placed = 0;
  const so = xmlFirst2(contents, "StaticObjects");
  for (const e of so ? xmlAll2(so.body, "StaticObject") : []) {
    nStatic++;
    const path = statics.get(at2(e, "FileIndex") ?? "");
    if (!path) continue;
    const p = await proto(path, () => meshFileParts2(files2, path, fileBase2(path)), "static");
    for (const q of p) B.place(q.pi, q.parts, transform(e), at2(e, "Name") ?? fileBase2(path), "static");
    if (p.length) placed++;
  }
  const en = xmlFirst2(contents, "Entities");
  for (const e of en ? xmlAll2(en.body, "Entity") : []) {
    nEnt++;
    const path = ents.get(at2(e, "FileIndex") ?? "");
    if (!path) continue;
    const p = await proto(path, async () => {
      const ent = await files2.text(path);
      const mesh = ent ? entMeshFile2(ent.text) : "";
      return mesh ? meshFileParts2(files2, mesh, fileBase2(path)) : null;
    }, "entity");
    for (const q of p) B.place(q.pi, q.parts, transform(e), at2(e, "Name") ?? fileBase2(path), "entity");
    if (p.length) placed++;
  }
  const meshes = [];
  const prim = xmlFirst2(contents, "Primitives");
  let nPlanes = 0;
  for (const e of prim ? xmlAll2(prim.body, "Plane") : []) {
    const matPath = at2(e, "Material") ?? "", mat = matPath ? await files2.mat(matPath) : null;
    const m = planeMesh2(e, at2(e, "Name") ?? "Plane", mat?.diffuse || matPath.replace(/\.mat$/i, ""));
    if (!m) continue;
    m.material = matPath;
    if (mat?.normal) m.normalMap = mat.normal;
    if (mat?.alpha) m.alphaTest = true;
    if (mat?.hide) m.defaultHidden = true;
    meshes.push(transformMesh2(m, transform(e)));
    nPlanes++;
  }
  const dc = xmlFirst2(contents, "Decals");
  let nDecals = 0;
  for (const e of dc ? xmlAll2(dc.body, "Decal") : []) {
    const matPath = decals.get(at2(e, "MaterialIndex") ?? "") ?? "", mat = matPath ? await files2.mat(matPath) : null;
    const m = decalMesh2(e, at2(e, "Name") ?? "Decal", mat?.diffuse || matPath.replace(/\.mat$/i, ""));
    if (!m) continue;
    m.material = matPath;
    if (mat?.hide) m.defaultHidden = true;
    meshes.push(m);
    nDecals++;
  }
  meshes.push(...B.build());
  if (!meshes.length) throw new Error(`${main.name}: \u0432 \u0443\u0440\u043E\u0432\u043D\u0435 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u043E \u0433\u0435\u043E\u043C\u0435\u0442\u0440\u0438\u0438 \u2014 \u043E\u0442\u043A\u0440\u043E\u0439\u0442\u0435 \xAB\u041F\u0430\u043F\u043A\u0443 \u0438\u0433\u0440\u044B\u2026\xBB (\u043F\u0430\u043F\u043A\u0430 Amnesia \u0441 static_objects \u0438 entities)`);
  const info = [
    `HPL2 map \xB7 ${main.name}`,
    `\u0441\u0435\u0442\u043E\u043A: ${meshes.length}, \u0442\u0440\u0435\u0443\u0433\u043E\u043B\u044C\u043D\u0438\u043A\u043E\u0432: ${Math.round(meshes.reduce((s, m) => s + m.indices.length / 3, 0))}`,
    `\u0441\u0442\u0430\u0442\u0438\u0447\u0435\u0441\u043A\u0438\u0445 \u043E\u0431\u044A\u0435\u043A\u0442\u043E\u0432: ${nStatic}, \u0441\u0443\u0449\u043D\u043E\u0441\u0442\u0435\u0439: ${nEnt}, \u0440\u0430\u0437\u043C\u0435\u0449\u0435\u043D\u043E: ${placed}, \u043F\u043B\u043E\u0441\u043A\u043E\u0441\u0442\u0435\u0439: ${nPlanes}, \u0434\u0435\u043A\u0430\u043B\u0435\u0439: ${nDecals}`
  ];
  if (missing.size) info.push(`\u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u043E \u0444\u0430\u0439\u043B\u043E\u0432: ${missing.size} (${[...missing].slice(0, 3).map(fileBase2).join(", ")}${missing.size > 3 ? "\u2026" : ""})`);
  const vis = meshes.filter((m) => !m.defaultHidden);
  return { meshes, instances: B.scene, skeleton: null, motions: [], bounds: boundsOf(vis.length ? vis : meshes), defaultZUp: false, cameraYaw: 0, info };
}
async function entTarget2(main) {
  return entMeshFile2(new TextDecoder().decode(await main.arrayBuffer()));
}
var plain2, entMeshFile2;
var init_map3 = __esm({
  "packages/hpl2/src/map.ts"() {
    "use strict";
    init_dist();
    init_geometry();
    init_levelbuilder();
    init_files2();
    init_model2();
    init_msh2();
    init_xml2();
    plain2 = (m) => ({ ...m, skinned: false, bone: new Float32Array(m.vertexCount * 4), weight: (() => {
      const w = new Float32Array(m.vertexCount * 4);
      for (let i = 0; i < m.vertexCount; i++) w[i * 4] = 1;
      return w;
    })() });
    entMeshFile2 = (xml) => at2(xmlFirst2(xml, "Mesh"), "Filename") ?? "";
  }
});

// packages/hpl2/src/ent.ts
var ent_exports2 = {};
__export(ent_exports2, {
  loadEnt: () => loadEnt2
});
async function loadEnt2(main, ctx) {
  const mesh = entMeshFile2(new TextDecoder().decode(await main.arrayBuffer()));
  if (!mesh) throw new Error(`${main.name}: \u0432 \u0441\u0443\u0449\u043D\u043E\u0441\u0442\u0438 \u043D\u0435\u0442 \u043C\u0435\u0448\u0430 (ModelData > Mesh)`);
  const hit = findEntry2(ctx.archives, setExt2(mesh, "msh"));
  if (hit) {
    const m = await loadMsh2(hit[0].fileOf(hit[1]), ctx);
    m.info.unshift(`HPL2 ent \xB7 ${main.name} \u2192 ${fileBase2(hit[1].path)}`);
    return m;
  }
  const sib = await ctx.sibling(fileBase2(setExt2(mesh, "msh")));
  if (sib) {
    const f = { name: fileBase2(setExt2(mesh, "msh")), path: setExt2(mesh, "msh"), arrayBuffer: async () => sib };
    return loadMsh2(f, ctx);
  }
  const parts = await meshFileParts2(new GameFiles2(ctx), mesh, fileBase2(mesh));
  if (!parts?.length) throw new Error(`${main.name}: \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D \u043C\u0435\u0448 ${mesh} \u2014 \u043E\u0442\u043A\u0440\u043E\u0439\u0442\u0435 \xAB\u041F\u0430\u043F\u043A\u0443 \u0438\u0433\u0440\u044B\u2026\xBB`);
  return { meshes: parts, skeleton: null, motions: [], bounds: boundsOf(parts), defaultZUp: false, cameraYaw: 0, info: [`HPL2 ent \xB7 ${main.name} \u2192 ${fileBase2(mesh)} (Collada)`] };
}
var init_ent2 = __esm({
  "packages/hpl2/src/ent.ts"() {
    "use strict";
    init_geometry();
    init_files2();
    init_map3();
    init_model2();
  }
});

// tools/hpl-plan.ts
import { existsSync, mkdirSync, openAsBlob, readdirSync, writeFileSync } from "node:fs";
import { basename, join, relative } from "node:path";

// packages/core/src/types.ts
var MotionOnlyError = class extends Error {
  /**
   * A model to show these animations on when the current one cannot take them (Golem: the character whose blueprint
   * uses this animation set). Gets the load options, so model options keep working while this file stays the main one.
   */
  constructor(message, fallback) {
    super(message);
    this.fallback = fallback;
  }
  fallback;
  motionOnly = true;
};

// packages/core/src/plugin.ts
var defineEngine = (e) => e;
function pickGames(engine, ...ids) {
  const base = engine.base ?? engine;
  const games = (base.games ?? []).filter((g) => ids.includes(g.id));
  const missing = ids.filter((id) => !games.some((g) => g.id === id));
  if (missing.length) throw new Error(`gmv: \u0432 \u0434\u0432\u0438\u0436\u043A\u0435 ${base.id} \u043D\u0435\u0442 \u043F\u0440\u0435\u0441\u0435\u0442\u043E\u0432 ${missing.join(", ")}`);
  const used = new Set(games.flatMap((g) => g.formats));
  return { ...base, base, games, formats: (base.formats ?? []).filter((f) => used.has(f.id)) };
}

// packages/core/src/binary.ts
function toArrayBuffer(u8) {
  return u8.buffer.slice(u8.byteOffset, u8.byteOffset + u8.byteLength);
}
async function readHead(file, n = 64) {
  if (typeof Blob !== "undefined" && file instanceof Blob) return new Uint8Array(await file.slice(0, n).arrayBuffer());
  const buf = await file.arrayBuffer();
  return new Uint8Array(buf, 0, Math.min(n, buf.byteLength));
}
function hasMagic(head4, magic, offset = 0) {
  if (head4.length < offset + magic.length) return false;
  for (let i = 0; i < magic.length; i++) if (head4[offset + i] !== magic.charCodeAt(i)) return false;
  return true;
}
var extOf = (name) => {
  const i = name.lastIndexOf(".");
  return i < 0 ? "" : name.slice(i + 1).toLowerCase();
};
var normPath = (p) => p.replace(/\\/g, "/").toLowerCase();
var stripExt = (p) => p.replace(/\.[^./]+$/, "");
var baseName = (p) => p.replace(/\\/g, "/").split("/").pop() ?? p;
var decoder = new TextDecoder();
var decodeText = (data) => decoder.decode(data);

// packages/core/src/registry.ts
init_i18n();
var Registry = class {
  engines = [];
  formats = [];
  archives = [];
  codecs = [];
  dictionaries = [];
  games = [];
  materials = [];
  exporters = [];
  constructor(engines = []) {
    for (const e of engines) this.use(e);
  }
  /** Attach an engine. Attaching again with the same id replaces its plugins. */
  use(engine) {
    const old = this.engines.findIndex((e) => e.id === engine.id);
    if (old >= 0) {
      const prev = this.engines[old], base = engine.base ?? engine;
      if (!prev.base && engine.base === prev) return this;
      if (prev.base && engine.base && prev.base === engine.base) engine = pickGames(base, ...new Set([...prev.games ?? [], ...engine.games ?? []].map((g) => g.id)));
      this.remove(engine.id);
    }
    registerTexts(engine);
    this.engines.push(engine);
    const add = (list, items, kind) => {
      for (const it of items ?? []) {
        if (list.some((x) => x.id === it.id)) throw new Error(`gmv: ${kind} \u0441 id \xAB${it.id}\xBB \u0443\u0436\u0435 \u0437\u0430\u0440\u0435\u0433\u0438\u0441\u0442\u0440\u0438\u0440\u043E\u0432\u0430\u043D`);
        list.push(it);
      }
    };
    add(this.formats, engine.formats, "\u0444\u043E\u0440\u043C\u0430\u0442");
    add(this.archives, engine.archives, "\u0430\u0440\u0445\u0438\u0432");
    add(this.codecs, engine.codecs, "\u043A\u043E\u0434\u0435\u043A");
    add(this.dictionaries, engine.dictionaries, "\u0441\u043B\u043E\u0432\u0430\u0440\u044C");
    add(this.games, engine.games, "\u043F\u0440\u0435\u0441\u0435\u0442");
    add(this.materials, engine.materials, "\u043C\u0430\u0442\u0435\u0440\u0438\u0430\u043B\u044B");
    add(this.exporters, engine.exporters, "\u044D\u043A\u0441\u043F\u043E\u0440\u0442");
    return this;
  }
  remove(engineId) {
    const i = this.engines.findIndex((e2) => e2.id === engineId);
    if (i < 0) return;
    const e = this.engines[i];
    this.engines.splice(i, 1);
    const drop = (list, items) => {
      for (const it of items ?? []) {
        const k = list.indexOf(it);
        if (k >= 0) list.splice(k, 1);
      }
    };
    drop(this.formats, e.formats);
    drop(this.archives, e.archives);
    drop(this.codecs, e.codecs);
    drop(this.dictionaries, e.dictionaries);
    drop(this.games, e.games);
    drop(this.materials, e.materials);
    drop(this.exporters, e.exporters);
  }
  /** Export options for a model opened from engine sourceEngine: those intended for it first, then general ones. */
  exportersFor(model, sourceEngine) {
    return this.exporters.filter((x) => (!x.onlyFrom || x.from?.includes(sourceEngine)) && (!x.accepts || x.accepts(model))).map((exporter) => ({ exporter, recommended: !!exporter.from?.includes(sourceEngine) })).sort((a, b) => Number(b.recommended) - Number(a.recommended));
  }
  format(id) {
    return this.formats.find((f) => f.id === id);
  }
  game(id) {
    return this.games.find((g) => g.id === id);
  }
  engine(id) {
    return this.engines.find((e) => e.id === id);
  }
  /** Whether the registry has at least one of the preset's formats (an assimp bridge without @gmvjs/assimp does not). */
  presetAvailable(p) {
    return p.formats.some((id) => !!this.format(id));
  }
  /** Model extensions of the preset. */
  presetExtensions(p) {
    if (p.extensions) return p.extensions;
    return [...new Set(p.formats.flatMap((id) => this.format(id)?.extensions ?? []))];
  }
  /** External animation extensions of the preset. */
  presetMotionExtensions(p) {
    return [...new Set(p.formats.flatMap((id) => this.format(id)?.motionExtensions ?? []))];
  }
  /** First preset that opens the format. */
  presetForFormat(formatId, fileName) {
    const ext = fileName ? extOf(fileName) : "";
    return ext && this.games.find((g) => g.formats.includes(formatId) && this.presetExtensions(g).includes(ext)) || this.games.find((g) => g.formats.includes(formatId));
  }
  /** Extensions found only on external animations (.omf, .psa, .md5anim), never on models. */
  get motionOnlyExtensions() {
    const models = new Set(this.formats.flatMap((f) => f.extensions));
    return [...new Set(this.formats.flatMap((f) => f.motionExtensions ?? []))].filter((e) => !models.has(e));
  }
  get modelExtensions() {
    return [...new Set(this.formats.flatMap((f) => [...f.extensions, ...f.motionExtensions ?? []]))];
  }
  /** Model by path pattern (extensionless MeshCache, classes/trucks/*.xml); formats limits it to the preset's formats. */
  isPathModel(path, formats) {
    return this.formats.some((f) => f.pathPattern?.test(path) && (!formats || formats.includes(f.id)));
  }
  archiveExtensions() {
    return [...new Set(this.archives.flatMap((a) => [...a.extensions, ...a.companionExtensions ?? []]))];
  }
  isArchive(name) {
    return this.archiveExtensions().includes(extOf(name));
  }
  dictionaryFor(name) {
    const ext = extOf(name);
    return this.dictionaries.find((d) => d.extensions.includes(ext));
  }
  codecFor(name) {
    const ext = extOf(name);
    return this.codecs.find((c) => c.extensions.includes(ext));
  }
  /** Whether this is an image (by extension): plugin codecs + browser formats. */
  isImage(name) {
    return !!this.codecFor(name) || /\.(png|jpe?g|bmp|webp|gif)$/i.test(name);
  }
  /** Archive plugin for a file: by extension, by signature when ambiguous. */
  async archiveFor(file) {
    const ext = extOf(file.name), cands = this.archives.filter((a) => a.extensions.includes(ext));
    if (cands.length <= 1) return cands[0] ?? null;
    const head4 = await readHead(file, 64);
    let best = null, score = -1;
    for (const a of cands) {
      const s = a.sniff ? a.sniff(head4, file.name) : 0.1;
      if (s > score) {
        score = s;
        best = a;
      }
    }
    return score > 0 ? best : cands.find((a) => a.id === "zip") ?? null;
  }
  /**
   * Detect the model format: candidates by extension, refined by signature,
   * with a bonus for the preferred preset's formats. Without an extension all signatures are tried.
   */
  async detect(file, prefer = []) {
    const ext = extOf(file.name);
    let cands = this.formats.filter((f) => f.extensions.includes(ext));
    const byMagicOnly = !cands.length;
    if (byMagicOnly) cands = this.formats.filter((f) => f.sniff);
    if (!cands.length) return null;
    const needHead = byMagicOnly || cands.some((c) => c.sniff);
    const head4 = needHead ? await readHead(file, 256) : null;
    const scored = cands.map((format) => {
      let c = byMagicOnly ? 0 : 0.5;
      if (head4 && format.sniff) {
        const s = format.sniff(head4, file.name);
        if (s <= 0) return { format, confidence: 0 };
        c += (byMagicOnly ? 1 : 0.5) * s;
      }
      if (prefer.includes(format.id)) c += 0.25;
      return { format, confidence: Math.min(1, c), rank: c };
    }).filter((x) => x.confidence > (byMagicOnly ? 0.6 : 0)).sort((a, b) => (b.rank ?? 0) - (a.rank ?? 0)).map(({ format, confidence }) => ({ format, confidence }));
    if (!scored.length) return null;
    return { format: scored[0].format, confidence: scored[0].confidence, candidates: scored };
  }
  /** Decode an image: plugin codecs, then the browser's createImageBitmap. */
  async decodeImage(file) {
    if (file.decoded) return file.decoded;
    const buf = await file.arrayBuffer(), codec = this.codecFor(file.name);
    if (codec) return codec.decode(buf, file.name);
    if (typeof createImageBitmap !== "function") throw new Error(`\u043D\u0435\u0442 \u0434\u0435\u043A\u043E\u0434\u0435\u0440\u0430 \u0434\u043B\u044F ${file.name}`);
    const bitmap = await createImageBitmap(new Blob([buf]), { premultiplyAlpha: "none", colorSpaceConversion: "none" });
    return { bitmap, width: bitmap.width, height: bitmap.height };
  }
};

// packages/core/src/session.ts
init_i18n();

// packages/core/src/normals.ts
var SWAPS = [
  [/_c[oa]$/, ["_nohq", "_nofhq", "_no"]],
  // Arma: _co/_ca -> _nohq
  [/__d(_a)?$/, ["__n_d", "__n"]],
  // Spintires/MudRunner/SnowRunner: __d -> __n_d
  [/_diff(use)?(?=_\d{3}|$)/, ["_normal", "_n", "_ddn", "_nrm"]],
  // GTA V ped: uppr_diff_000_a_uni -> uppr_normal_000; CryEngine _diff -> _ddn
  [/_b\.color$/, ["_nm.normal", "_n.normal", "_nm", "_n"]],
  // BeamNG PBR: _b.color -> _nm.normal
  [/_(albedo|basecolor|base_color|color|col|alb)$/, ["_normal", "_n", "_nrm", "_nm"]],
  [/_d$/, ["_n", "_nm", "_normal", "_ddn"]],
  [/_c$/, ["_n", "_nm"]],
  [/_dif$/, ["_nrm", "_nor", "_n"]]
];
var PLAIN = ["_n", "_normal", "_nm", "_nrm", "_norm", "_ddn", "_local", "_bump_n", "_nohq"];
function normalCandidates(diffuse) {
  if (!diffuse) return [];
  const p = diffuse.replace(/\\/g, "/"), dir = p.slice(0, p.lastIndexOf("/") + 1), stem = baseName(p).replace(/\.(dds|tga|png|jpe?g|paa|pac|pct|vtf|bmp|pcx|gif|webp|wal|xbt)$/i, "").toLowerCase();
  const out2 = /* @__PURE__ */ new Set();
  for (const [re, subs] of SWAPS) if (re.test(stem)) for (const s of subs) out2.add(stem.replace(re, s));
  const gta = /^([a-z]+)_diff_(\d{3})_[a-z]_[a-z]+$/.exec(stem);
  if (gta) out2.add(`${gta[1]}_normal_${gta[2]}`);
  for (const s of PLAIN) out2.add(stem + s);
  out2.delete(stem);
  return [...out2].map((n) => dir + n);
}
function analyzeNormalMap(img) {
  const d = img.rgba;
  if (!d) return { normal: true, packing: "rgb" };
  const n = img.width * img.height, step = Math.max(1, Math.floor(n / 4096));
  let cnt = 0, r = 0, g = 0, b = 0, a = 0, rv = 0, av = 0, unit = 0;
  const r0 = d[0], a0 = d[3];
  for (let i = 0; i < n; i += step) {
    const o = i * 4, R = d[o], G = d[o + 1], B = d[o + 2], A = d[o + 3];
    r += R;
    g += G;
    b += B;
    a += A;
    cnt++;
    rv += Math.abs(R - r0);
    av += Math.abs(A - a0);
    const x = R / 127.5 - 1, y = G / 127.5 - 1, z = B / 127.5 - 1, len = Math.hypot(x, y, z);
    if (len > 0.75 && len < 1.25 && z > -0.1) unit++;
  }
  r /= cnt;
  g /= cnt;
  b /= cnt;
  a /= cnt;
  rv /= cnt;
  av /= cnt;
  if ((r < 16 || r > 239 || rv < 6) && a > 60 && a < 196 && (av > 2 || Math.abs(a - 128) < 24) && g > 60 && g < 196) return { normal: true, packing: "ag" };
  if (b < 40 && r > 60 && r < 196 && g > 60 && g < 196) return { normal: true, packing: "rg" };
  return { normal: b > 150 && unit / cnt > 0.6 && r > 70 && r < 185 && g > 70 && g < 185, packing: "rgb" };
}

// packages/core/src/surface.ts
function surfaceCandidates(diffuse) {
  if (!diffuse) return [];
  const p = diffuse.replace(/\\/g, "/"), dir = p.slice(0, p.lastIndexOf("/") + 1);
  const stem = baseName(p).replace(/\.(dds|tga|png|jpe?g|paa|pac|pct|vtf|bmp|pcx|gif|webp|wal|xbt)$/i, "").toLowerCase().replace(/_(d|diff|diffuse|albedo|basecolor|base_color|color|col|c|co|b\.color)$/, "");
  const at3 = (s) => dir + stem + s;
  const ch = (map, channel) => ({ map, channel });
  return [
    { ao: ch(at3("_orm"), 0), roughness: ch(at3("_orm"), 1), metallic: ch(at3("_orm"), 2), source: "_orm" },
    // glTF / UE
    { roughness: ch(at3("_rma"), 0), metallic: ch(at3("_rma"), 1), ao: ch(at3("_rma"), 2), source: "_rma" },
    { metallic: ch(at3("_mra"), 0), roughness: ch(at3("_mra"), 1), ao: ch(at3("_mra"), 2), source: "_mra" },
    { roughness: ch(at3("_roughness"), 0), metallic: ch(at3("_metallic"), 0), ao: ch(at3("_ao"), 0), source: "_roughness" },
    { roughness: ch(at3("_rough"), 0), metallic: ch(at3("_metal"), 0), source: "_rough" },
    { specular: ch(at3("_smdi"), 1), gloss: ch(at3("_smdi"), 2), source: "Arma _smdi" }
  ];
}
var KEYS = ["ao", "roughness", "gloss", "metallic", "specular"];
function surfaceMaps(s) {
  return [...new Set(KEYS.map((k) => s[k]?.map).filter((m) => !!m && !m.startsWith("#")))];
}
function composeSurface(s, images) {
  let w = 1, h = 1;
  for (const img of images.values()) if (img.width * img.height > w * h) {
    w = img.width;
    h = img.height;
  }
  const out2 = new Uint8Array(w * h * 4);
  const rf = Math.round(255 * Math.min(1, Math.max(0, s.roughnessFactor ?? 1))), mf = Math.round(255 * Math.min(1, Math.max(0, s.metallicFactor ?? 1)));
  const sample = (ref, x, y) => {
    const img = ref ? ref.image ?? images.get(ref.map) : void 0;
    if (!ref || !img?.rgba) return null;
    const sx = Math.min(img.width - 1, x * img.width / w | 0), sy = Math.min(img.height - 1, y * img.height / h | 0);
    return img.rgba[(sy * img.width + sx) * 4 + ref.channel];
  };
  const hasRough = !!(s.roughness || s.gloss), hasMetal = !!s.metallic;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 4;
      const ao = sample(s.ao, x, y), r = sample(s.roughness, x, y), g = sample(s.gloss, x, y), m = sample(s.metallic, x, y), sp = sample(s.specular, x, y);
      out2[o] = ao ?? 255;
      out2[o + 1] = r !== null ? r * rf / 255 : g !== null ? 255 - g : hasRough ? rf : s.roughnessFactor !== void 0 ? rf : 153;
      out2[o + 2] = m !== null ? m * mf / 255 : hasMetal ? mf : s.metallicFactor !== void 0 ? mf : 0;
      out2[o + 3] = sp ?? (s.specularFactor !== void 0 ? Math.round(255 * Math.min(1, Math.max(0, s.specularFactor))) : 128);
    }
  return { width: w, height: h, rgba: out2 };
}

// packages/core/src/archives/common.ts
var TEXTURE_RE = /\.(dds|tga|png|jpe?g|pcx|bmp|webp|paa|pac|pct|tex|xbt|bimage)$/;
function createArchive(spec) {
  const index = /* @__PURE__ */ new Map(), byKey = /* @__PURE__ */ new Map(), files2 = /* @__PURE__ */ new Map();
  for (const e of spec.entries) {
    index.set(e.path, e);
    if (TEXTURE_RE.test(e.path)) {
      for (const k of spec.textureKeys ? spec.textureKeys(e) : [stripExt(e.path)]) if (!spec.keepFirstTextureKey || !byKey.has(k)) byKey.set(k, e);
    }
  }
  const arch = {
    name: spec.name,
    kind: spec.kind,
    version: spec.version,
    entries: spec.entries,
    index,
    byKey,
    byBase: spec.byBase,
    lookup: (p) => spec.lookup ? spec.lookup(p) : index.get(p) ?? null,
    read: (e) => spec.read(e),
    blobOf: spec.blobOf ? (e) => spec.blobOf(e) : void 0,
    findTexture: spec.findTexture ? (p) => spec.findTexture(p) : void 0,
    fileOf(e) {
      let f = files2.get(e);
      if (!f) {
        f = {
          name: spec.displayName ? spec.displayName(e) : baseName(e.path),
          path: e.path,
          archive: arch,
          arrayBuffer: spec.fileBytes ? () => spec.fileBytes(e) : async () => toArrayBuffer(await spec.read(e))
        };
        files2.set(e, f);
      }
      return f;
    }
  };
  return arch;
}
var readRange = async (file, start, end) => new Uint8Array(await file.slice(start, end).arrayBuffer());

// packages/core/src/archives/folder.ts
var relPath = (f) => (f.webkitRelativePath || f.name).replace(/\\/g, "/");
var FolderIndex = class {
  entries = [];
  full = /* @__PURE__ */ new Map();
  byBase = /* @__PURE__ */ new Map();
  bySuffix = /* @__PURE__ */ new Map();
  root = "";
  add(f) {
    const rel = relPath(f), path = rel.toLowerCase();
    if (!this.root && rel.includes("/")) this.root = rel.split("/")[0];
    const e = { path, size: f.size, src: f };
    this.entries.push(e);
    if (!this.full.has(path)) this.full.set(path, e);
    const sp = path.split("/"), base = sp[sp.length - 1];
    if (!this.byBase.has(base)) this.byBase.set(base, e);
    for (let i = 0; i < sp.length; i++) {
      const k = sp.slice(i).join("/");
      if (!this.bySuffix.has(k)) this.bySuffix.set(k, e);
    }
  }
  archive() {
    const { full, bySuffix } = this;
    return createArchive({
      name: this.root || "\u043F\u0430\u043F\u043A\u0430",
      kind: "folder",
      version: 0,
      entries: this.entries,
      byBase: this.byBase,
      lookup: (p) => full.get(p) ?? bySuffix.get(p) ?? null,
      read: async (e) => new Uint8Array(await e.src.arrayBuffer()),
      fileBytes: (e) => e.src.arrayBuffer(),
      blobOf: (e) => e.src,
      displayName: (e) => e.src.name,
      keepFirstTextureKey: true,
      // keys for every path suffix: a/b/c, b/c, c — not tied to the folder root
      textureKeys: (e) => {
        const parts = stripExt(e.path).split("/");
        return TEXTURE_RE.test(e.path) ? parts.map((_, i) => parts.slice(i).join("/")) : [];
      }
    });
  }
};
function openFolder(files2) {
  const ix = new FolderIndex();
  for (const f of files2) ix.add(f);
  return ix.archive();
}
async function openFolderAsync(files2, onProgress, chunk = 5e3) {
  const ix = new FolderIndex();
  for (let i = 0; i < files2.length; i += chunk) {
    onProgress?.(i, files2.length);
    await new Promise((r) => setTimeout(r, 0));
    for (let k = i; k < Math.min(files2.length, i + chunk); k++) ix.add(files2[k]);
  }
  onProgress?.(files2.length, files2.length);
  await new Promise((r) => setTimeout(r, 0));
  return ix.archive();
}

// packages/core/src/textures.ts
var TextureLibrary = class _TextureLibrary {
  constructor(decoder3, archives) {
    this.decoder = decoder3;
    this.archives = archives;
  }
  decoder;
  archives;
  loose = [];
  dict = /* @__PURE__ */ new Map();
  cache = /* @__PURE__ */ new WeakMap();
  memoMap = /* @__PURE__ */ new Map();
  /** Separate texture files (keys: path without extension and file name). */
  addFiles(files2) {
    for (const f of files2) {
      const key = stripExt(normPath(f.webkitRelativePath || f.name));
      this.loose.push({ file: f, key, base: key.split("/").pop() });
    }
  }
  /** Texture from a dictionary (TXD) by name without extension. */
  addDecoded(name, image, origin = "dict") {
    this.dict.set(name.toLowerCase(), { name: `${name}.${origin}`, decoded: image, arrayBuffer: async () => new ArrayBuffer(0) });
  }
  get looseCount() {
    return this.loose.length;
  }
  /**
   * Key variants for a name from a model: the normalized path without extension and its "tails".
   * "P:/Doom/base/textures/x/y.tga" (an artist's absolute path) -> …, "base/textures/x/y", "textures/x/y", "x/y".
   */
  static candidates(name) {
    const n = stripExt(normPath(name)).replace(/^[a-z]:\//, "").replace(/^(\.\/)+/, "").replace(/^\/+/, "");
    const parts = n.split("/"), out2 = [];
    for (let i = 0; i < parts.length; i++) {
      const k = parts.slice(i).join("/");
      if (i > 0 && parts[i - 1] === "data") {
        out2.unshift(k);
        continue;
      }
      out2.push(k);
    }
    return [...new Set(out2)];
  }
  /** Find a texture by a name/path from the model: dictionaries -> archives -> separate files; then by path "tails". */
  find(name) {
    if (!name) return null;
    const cands = _TextureLibrary.candidates(name), full = cands.includes(stripExt(normPath(name))) ? stripExt(normPath(name)) : cands[0];
    const base = full.split("/").pop();
    const d = this.dict.get(base);
    if (d) return d;
    for (const n of cands) {
      for (const a of this.archives) {
        const e = a.byKey.get(n) ?? a.byKey.get("textures/" + n) ?? a.byKey.get("models/" + n);
        if (e) return a.fileOf(e);
      }
      if (n.includes("/") || n === base) {
        const t2 = this.loose.find((x) => x.key === n) ?? this.loose.find((x) => x.key.endsWith("/" + n));
        if (t2) return t2.file;
      }
    }
    const t = this.loose.find((x) => x.base === base);
    if (t) return t.file;
    for (const a of this.archives) {
      const e = a.findTexture?.(name);
      if (e) return a.fileOf(e);
    }
    const hit = this.baseIndex().get(base);
    return hit ? hit[0].fileOf(hit[1]) : null;
  }
  /** File name without extension -> archive entry (first seen), for finding textures without a path. */
  baseIndex() {
    const key = "\0baseIndex:" + this.archives.length;
    let m = this.memoMap.get(key);
    if (!m) {
      m = /* @__PURE__ */ new Map();
      for (const a of this.archives)
        for (const [k, e] of a.byKey) {
          const b = k.slice(k.lastIndexOf("/") + 1);
          if (!m.has(b)) m.set(b, [a, e]);
        }
      this.memoMap.set(key, m);
    }
    return m;
  }
  /** Find a file by path in all archives (falling back to no materials/ prefix). */
  findEntry(path) {
    for (const p of [path, path.replace(/^materials\//, "")])
      for (const a of this.archives) {
        const e = a.lookup(p);
        if (e) return [a, e];
      }
    return null;
  }
  /** Find a file by name (without folder) in the "Game folder" indexes. */
  findByBase(base) {
    for (const a of this.archives) {
      const e = a.byBase?.get(base);
      if (e) return [a, e];
    }
    return null;
  }
  async readText(hit) {
    return decodeText(await hit[0].read(hit[1]));
  }
  /** Cache of derived data (parsed materials and the like), cleared when archives change. */
  async memo(key, make) {
    if (this.memoMap.has(key)) return this.memoMap.get(key);
    const v = await make();
    this.memoMap.set(key, v);
    return v;
  }
  invalidate() {
    this.memoMap = /* @__PURE__ */ new Map();
  }
  async decode(src) {
    if (src.decoded) return src.decoded;
    let img = this.cache.get(src);
    if (!img) {
      img = await this.decoder.decodeImage(src);
      this.cache.set(src, img);
    }
    return img;
  }
};

// packages/core/src/session.ts
var ViewerSession = class {
  constructor(registry, presetId) {
    this.registry = registry;
    if (!registry.games.length) throw new Error("gmv: \u0432 \u0440\u0435\u0435\u0441\u0442\u0440\u0435 \u043D\u0435\u0442 \u043D\u0438 \u043E\u0434\u043D\u043E\u0433\u043E \u043F\u0440\u0435\u0441\u0435\u0442\u0430");
    this.preset = presetId && registry.game(presetId) || registry.games[0];
    this.textures = new TextureLibrary(registry, this.archives);
  }
  registry;
  archives = [];
  /** Archive companion files selected earlier (XR_3DA.exe = SoC archive key, .dir for IMG): passed to archives when they are opened. */
  companions = [];
  textures;
  preset;
  model = null;
  format = null;
  main = null;
  motions = [];
  /** Last failed load (for the "Copy diagnostics" button). */
  lastFailure = null;
  overrides = /* @__PURE__ */ new Map();
  /** Engine maps (resolveMaps) by mesh texture name. */
  mapsCache = /* @__PURE__ */ new Map();
  engineMaps(mesh) {
    const fmt2 = this.format, model = this.model;
    if (!fmt2?.resolveMaps || !model) return Promise.resolve(null);
    const key = `${mesh.texture}|${mesh.shader ?? ""}`;
    let p = this.mapsCache.get(key);
    if (!p) {
      p = fmt2.resolveMaps(mesh, model, this.textures).catch((e) => {
        console.warn(e);
        return null;
      });
      this.mapsCache.set(key, p);
    }
    return p;
  }
  listeners = /* @__PURE__ */ new Map();
  // ---------- events ----------
  on(type, fn) {
    let set = this.listeners.get(type);
    if (!set) this.listeners.set(type, set = /* @__PURE__ */ new Set());
    set.add(fn);
    return () => set.delete(fn);
  }
  emit(type, payload) {
    for (const fn of this.listeners.get(type) ?? []) fn(payload);
  }
  status(text, error = false) {
    this.emit("status", { text, error });
  }
  /** Report progress of a long operation (for the progress bar); without arguments the operation is finished. */
  progress(text, done, total) {
    this.emit("progress", text === void 0 ? null : { text, done, total });
  }
  /** Let the browser repaint the progress bar before a heavy synchronous step. */
  yieldUI() {
    return new Promise((r) => setTimeout(r, 0));
  }
  // ---------- preset ----------
  setPreset(id) {
    const p = this.registry.game(id) ?? this.registry.games[0];
    this.preset = p;
    this.emit("preset", p);
    return p;
  }
  get modelExtensions() {
    return this.registry.presetExtensions(this.preset);
  }
  get motionExtensions() {
    const m = this.registry.presetMotionExtensions(this.preset);
    return this.preset.ui?.motionAny ? [.../* @__PURE__ */ new Set([...m, ...this.modelExtensions])] : m;
  }
  // ---------- receiving files ----------
  /** Sort a set of files into archives, texture dictionaries, images, animations and the model. */
  async addFiles(input) {
    const files2 = Array.from(input), reg = this.registry;
    const motionExts = this.registry.motionOnlyExtensions;
    const arc = files2.filter((f) => reg.isArchive(f.name));
    const dict = files2.filter((f) => !reg.isArchive(f.name) && reg.dictionaryFor(f.name));
    const img = files2.filter((f) => !reg.isArchive(f.name) && reg.isImage(f.name));
    const mot = files2.filter((f) => motionExts.includes(extOf(f.name)));
    const rest = files2.filter((f) => !arc.includes(f) && !dict.includes(f) && !img.includes(f) && !mot.includes(f));
    if (arc.length) await this.addArchives(arc);
    for (const f of dict) await this.addTextureDictionary(f);
    if (img.length) this.addTextures(img);
    if (rest.length) await this.loadModel(rest);
    for (const f of mot) await this.loadMotions(f);
  }
  /**
   * Open archives. A file that cannot be read (not an archive, for example the encrypted F.E.A.R. Online a3.Arch01, or damaged)
   * is skipped and the rest are opened;
   * the status line tells how many were opened and what was skipped.
   */
  async addArchives(files2) {
    const skipped = [];
    let opened = 0;
    const isCompanion = (f) => this.registry.archives.some((a) => a.companionExtensions?.includes(extOf(f.name)) || a.companionNames?.test(baseName(f.name)));
    for (const f of files2) if (isCompanion(f) && !this.companions.some((c) => c.name === f.name && c.size === f.size)) this.companions.push(f);
    const all = [...files2, ...this.companions.filter((c) => !files2.includes(c))];
    if (files2.every(isCompanion)) {
      this.status(tr("session.companions", { list: files2.map((f) => f.name).join(", ") }));
      return;
    }
    try {
      for (const [i, f] of files2.entries()) {
        try {
          const plugin = await this.registry.archiveFor(f);
          if (!plugin) continue;
          this.status(tr("session.readingArchive", { name: f.name }));
          this.progress(tr("session.readingArchive", { name: f.name }), i, files2.length);
          await this.yieldUI();
          const a = await plugin.open(f, all);
          if (a) {
            this.archives.push(a);
            opened++;
            if (plugin.container) await this.openFolderArchives(a);
          }
        } catch (e) {
          console.error(e);
          skipped.push(`${f.name}: ${errMsg(e)}`);
        }
      }
    } finally {
      this.progress();
    }
    if (skipped.length) {
      this.archivesChanged(tr("session.archivesSkipped", { n: this.archives.length, k: skipped.length, list: skipped.slice(0, 3).join("; ") + (skipped.length > 3 ? "\u2026" : "") }));
      if (!opened) this.status(tr("session.archiveError", { error: skipped.slice(0, 3).join("; ") }), true);
    } else this.archivesChanged(tr("session.archives", { n: this.archives.length }));
  }
  /** "Game folder" with a progress bar: the index is built in chunks so the UI does not freeze (hundreds of thousands of files). */
  async addFolderAsync(files2) {
    try {
      const a = await openFolderAsync(files2, (done, total) => this.progress(tr("session.indexing", { n: total }), done, total));
      this.archives.push(a);
      this.progress(tr("session.folderTextures"));
      await this.yieldUI();
      this.archivesChanged(tr("session.folder", { name: a.name, n: a.entries.length }));
      return a;
    } finally {
      this.progress();
    }
  }
  /** "Game folder": indexes files without reading them. */
  addFolder(files2) {
    const a = openFolder(files2);
    this.archives.push(a);
    this.archivesChanged(tr("session.folder", { name: a.name, n: a.entries.length }));
    return a;
  }
  /**
   * Archives inside the "Game folder" that the engine asks to open right away (ArchivePlugin.openFromFolder): F.E.A.R. Online *.arch01.
   * Returns the number of opened archives.
   */
  async openFolderArchives(folder) {
    if (!folder.blobOf) return 0;
    const exts = new Set(this.registry.archives.filter((a) => a.openFromFolder).flatMap((a) => a.extensions));
    const companions = new Set(this.registry.archives.filter((a) => a.openFromFolder).flatMap((a) => a.companionExtensions ?? []));
    const companionNames = this.registry.archives.filter((a) => a.openFromFolder && a.companionNames).map((a) => a.companionNames);
    const files2 = [], extra = [];
    this.progress(tr("session.findArchives"));
    for (const e of folder.entries) {
      if (companions.has(extOf(e.path)) && !exts.has(extOf(e.path)) || companionNames.some((r) => r.test(baseName(e.path)))) {
        const f2 = folder.blobOf(e);
        if (f2) extra.push(f2);
        continue;
      }
      if (!exts.has(extOf(e.path))) continue;
      const f = folder.blobOf(e);
      const plugin = f ? await this.registry.archiveFor(f) : null;
      if (!f || !plugin?.openFromFolder) continue;
      const head4 = new Uint8Array(await f.slice(0, 64).arrayBuffer());
      if (plugin.sniff && !plugin.sniff(head4, f.name)) continue;
      if (typeof plugin.openFromFolder === "function" && !plugin.openFromFolder(head4, f.name)) continue;
      files2.push(f);
    }
    this.progress();
    if (!files2.length) return 0;
    const before = this.archives.length;
    await this.addArchives([...files2, ...extra]);
    return this.archives.length - before;
  }
  archivesChanged(msg) {
    this.textures.invalidate();
    this.status(msg);
    this.emit("archives", this.archives);
    this.emit("textures", void 0);
  }
  addTextures(files2) {
    this.textures.addFiles(files2.filter((f) => this.registry.isImage(f.name)));
    this.emit("textures", void 0);
  }
  async addTextureDictionary(file) {
    const plugin = this.registry.dictionaryFor(file.name);
    if (!plugin) return;
    try {
      const { textures, errors } = await plugin.parse(await file.arrayBuffer());
      for (const t of textures) this.textures.addDecoded(t.name, t, plugin.id);
      this.status(
        tr("session.dict", { id: plugin.id.toUpperCase(), name: file.name, n: textures.length }) + (errors.length ? tr("session.dictErrors", { n: errors.length, first: errors[0] }) : ""),
        errors.length > 0 && !textures.length
      );
      this.emit("textures", void 0);
    } catch (e) {
      console.error(e);
      this.status(tr("session.dictError", { id: plugin.id.toUpperCase(), error: errMsg(e) }), true);
    }
  }
  // ---------- model ----------
  /** Pick the main file (format detection) and load the model. */
  /** Files and choices of the last load, for setModelOption. */
  lastLoad = null;
  /** Change a model choice (Model.options) and rebuild it from the same files. */
  async setModelOption(id, value) {
    if (!this.lastLoad || !this.main) return null;
    const options2 = { ...this.lastLoad.options, [id]: value };
    return this.loadModel([this.main, ...this.lastLoad.files.filter((f) => f !== this.main)], options2, true);
  }
  async loadModel(files2, options2 = {}, keepView = false) {
    let main = null, format = null, fallback = null;
    for (const f of files2) {
      const d = await this.registry.detect(f, this.preset.formats);
      if (!d) continue;
      if (this.preset.formats.includes(d.format.id)) {
        main = f;
        format = d.format;
        break;
      }
      if (!fallback) fallback = { file: f, format: d.format };
    }
    if (!main && fallback) {
      main = fallback.file;
      format = fallback.format;
      const p = this.registry.presetForFormat(format.id, main.name);
      if (p) this.setPreset(p.id);
    }
    if (!main || !format) {
      this.status(tr("session.noModel"), true);
      return null;
    }
    this.status(tr("session.loading"));
    this.progress(tr("session.loadingName", { name: main.name }));
    await this.yieldUI();
    try {
      let model;
      try {
        model = await format.load(main, this.loadContext(files2, main, options2));
      } catch (e) {
        if (!(e instanceof MotionOnlyError)) throw e;
        if (this.model?.loadMotions && this.main !== main) {
          if (!e.fallback) {
            await this.loadMotions(main);
            return this.model;
          }
          try {
            const list = await this.model.loadMotions(main);
            this.motions.push(...list.map((m) => ({ ...m, source: main.name })));
            this.emit("motions", this.motions);
            this.status(tr("session.motionsAdded", { n: list.length, name: main.name }));
            return this.model;
          } catch {
          }
        }
        const alt = e.fallback ? await e.fallback(options2) : null;
        if (!alt) throw e;
        model = alt;
      }
      this.lastLoad = { files: files2, options: options2 };
      model.normalY ??= this.registry.engine(format.engine)?.normalY ?? "dx";
      this.model = model;
      this.format = format;
      this.main = main;
      this.lastFailure = null;
      this.overrides.clear();
      this.mapsCache.clear();
      this.motions.length = 0;
      this.motions.push(...model.motions.map((m) => ({ ...m, source: m.source ?? "model" })));
      this.emit("model", { model, main, format, keepView });
      if (format.afterLoad) await format.afterLoad(this.afterLoadContext(main, model));
      this.emit("motions", this.motions);
      this.status(tr("session.loaded", { name: main.name }));
      return model;
    } catch (e) {
      console.error(e);
      this.lastFailure = { file: main, format: format.id, error: errMsg(e) };
      this.status(tr("session.error", { error: errMsg(e) }), true);
      return null;
    } finally {
      this.progress();
    }
  }
  loadContext(files2, main, options2 = {}) {
    const archives = this.archives;
    return {
      files: files2,
      archives,
      options: options2,
      async sibling(name) {
        const lower = name.toLowerCase();
        const f = files2.find((x) => x.name.toLowerCase() === lower);
        if (f) return f.arrayBuffer();
        if (main.path) {
          const dir = main.path.replace(/[^/]*$/, "");
          for (const a of archives) {
            const e = a.lookup(dir + lower);
            if (e) return toArrayBuffer(await a.read(e));
          }
        }
        return null;
      },
      async readPath(path) {
        for (const a of archives) {
          const e = a.lookup(path);
          if (e) return a.read(e);
        }
        return null;
      }
    };
  }
  afterLoadContext(main, model) {
    return {
      main,
      model,
      textures: this.textures,
      addMotions: (list, source) => {
        this.motions.push(...list.map((m) => ({ ...m, source })));
      },
      addTextureDictionary: (file) => this.addTextureDictionary(file)
    };
  }
  /** Add external animations to the loaded model. */
  async loadMotions(file) {
    if (!this.model?.loadMotions) {
      this.status(tr("session.noMotionModel"), true);
      return [];
    }
    try {
      const list = await this.model.loadMotions(file);
      this.motions.push(...list.map((m) => ({ ...m, source: file.name })));
      this.emit("motions", this.motions);
      this.status(tr("session.motionsAdded", { n: list.length, name: file.name }));
      return list;
    } catch (e) {
      console.error(e);
      this.status(tr("session.motionError", { error: errMsg(e) }), true);
      return [];
    }
  }
  // ---------- textures ----------
  setTextureOverride(meshIndex, file) {
    this.overrides.set(meshIndex, file);
  }
  /** Find and decode a mesh texture. */
  /** Mesh texture file (the same lookup as resolveTexture): for exporting the source bytes, for example DDS. */
  async textureSource(i) {
    const model = this.model, mesh = model?.meshes[i];
    if (!model || !mesh) return null;
    return this.findTextureSource(model, mesh, i);
  }
  async findTextureSource(model, mesh, i) {
    let src = this.overrides.get(i) ?? null;
    if (!src && mesh.image) src = { name: "embedded", decoded: mesh.image, arrayBuffer: async () => new ArrayBuffer(0) };
    if (!src) src = this.textures.find(mesh.texture);
    if (!src && this.format?.resolveTexture) {
      try {
        src = await this.format.resolveTexture(mesh, model, this.textures);
      } catch (e) {
        console.warn(e);
      }
    }
    for (const r of this.registry.materials) {
      if (src) break;
      try {
        src = await r.resolve(mesh, this.textures);
      } catch (e) {
        console.warn(e);
      }
    }
    if (!src && mesh.texture) src = this.sameFolderTexture(mesh.texture);
    return src;
  }
  async resolveTexture(i) {
    const model = this.model, mesh = model?.meshes[i];
    if (!model || !mesh) return { meshIndex: i, image: null, label: "", ok: false };
    const src = await this.findTextureSource(model, mesh, i);
    if (!src) return { meshIndex: i, image: null, label: mesh.texture ? tr("tex.noFile") : "", ok: false };
    try {
      const image = await this.textures.decode(src);
      return { meshIndex: i, image, label: `${image.width}\xD7${image.height}`, ok: true, source: src.path ?? src.name };
    } catch (e) {
      return { meshIndex: i, image: null, label: tr("tex.error", { error: errMsg(e) }), ok: false };
    }
  }
  /**
   * Mesh normal map: embedded → named by the model/material → derived from the diffuse name (_co→_nohq, __d→__n_d, _diff→_normal, _d→_n…).
   * A found image is checked for looking like a normal map and for its packing (RGB, RG/BC5, AG/DXT5nm).
   */
  async resolveNormal(i, diffuse) {
    const mesh = this.model?.meshes[i], none = { meshIndex: i, image: null, packing: "rgb", label: "", ok: false };
    if (!mesh) return none;
    const em = (await this.engineMaps(mesh))?.normal;
    if (em) return { meshIndex: i, image: em.image, packing: em.packing ?? "rgb", label: em.label ?? `N ${em.image.width}\xD7${em.image.height}`, ok: true };
    const tried = [];
    if (mesh.normalImage) tried.push([() => ({ name: "embedded", decoded: mesh.normalImage, arrayBuffer: async () => new ArrayBuffer(0) }), true]);
    if (mesh.normalMap) tried.push([() => this.textures.find(mesh.normalMap), true]);
    for (const base of [diffuse, mesh.texture]) for (const c of normalCandidates(base ?? "")) tried.push([() => this.textures.find(c), false]);
    const seen = /* @__PURE__ */ new Set();
    for (const [get, explicit] of tried) {
      const src = get();
      if (!src) continue;
      const key = src.path ?? src.name;
      if (seen.has(key)) continue;
      seen.add(key);
      try {
        const image = await this.textures.decode(src);
        const a = analyzeNormalMap(image);
        if (!a.normal && !explicit) continue;
        return { meshIndex: i, image, packing: a.packing, label: `N ${image.width}\xD7${image.height}${a.packing !== "rgb" ? " " + a.packing.toUpperCase() : ""}`, ok: true };
      } catch {
      }
    }
    return mesh.normalMap ? { ...none, label: tr("tex.normalNoFile") } : none;
  }
  /**
   * Mesh PBR surface: from the material (mesh.surface) or packed maps derived from the diffuse name (_orm, _rma, _smdi…).
   * Maps are combined into one texture (composeSurface); with no maps but with multipliers, a 1×1 texture.
   */
  async resolveSurface(i, diffuse) {
    const mesh = this.model?.meshes[i], none = { meshIndex: i, image: null, label: "", ok: false };
    if (!mesh) return none;
    const es = (await this.engineMaps(mesh))?.surface;
    if (es) return { meshIndex: i, image: es.image, label: es.label ?? "PBR", ok: true };
    const variants = [...mesh.surface ? [mesh.surface] : [], ...surfaceCandidates(diffuse ?? "").concat(diffuse !== mesh.texture ? surfaceCandidates(mesh.texture) : [])];
    for (const [k, s] of variants.entries()) {
      const explicit = k === 0 && !!mesh.surface;
      const images = /* @__PURE__ */ new Map();
      for (const map of surfaceMaps(s)) {
        const src = this.textures.find(map);
        if (!src) continue;
        try {
          images.set(map, await this.textures.decode(src));
        } catch {
        }
      }
      const factors = s.roughnessFactor !== void 0 || s.metallicFactor !== void 0 || s.specularFactor !== void 0;
      if (!images.size && !(explicit && factors)) continue;
      const image = composeSurface(s, images);
      const parts = [s.metallic && "M", (s.roughness || s.gloss) && "R", s.ao && "AO", s.specular && "S"].filter(Boolean).join("\xB7");
      return { meshIndex: i, image, label: `PBR${parts ? " " + parts : ""}${images.size ? "" : tr("tex.pbrFactors")}`, ok: true };
    }
    return none;
  }
  /**
   * Last resort: an image in the model folder. Its name matches the material, or "skin.*" (Quake II rerelease: md5/skin.png),
   * or it is the only image in the folder (excluding *_glow/_n/_s/_normal/_spec maps).
   */
  sameFolderTexture(texture) {
    const main = this.main;
    if (!main?.archive || !main.path) return null;
    const dir = main.path.replace(/[^/]*$/, ""), want = baseName(texture).toLowerCase().replace(/\.[^.]+$/, "");
    const imgs = main.archive.entries.filter((e) => e.path.startsWith(dir) && !e.path.slice(dir.length).includes("/") && this.registry.isImage(e.path) && !/_(glow|n|s|normal|spec|local|bump|gloss|h)\.[^.]+$/.test(e.path));
    const stem = (p) => baseName(p).replace(/\.[^.]+$/, "");
    const pick = imgs.find((e) => stem(e.path) === want) ?? imgs.find((e) => stem(e.path) === "skin") ?? (imgs.length === 1 ? imgs[0] : void 0);
    return pick ? main.archive.fileOf(pick) : null;
  }
  // ---------- archive contents ----------
  /** Models and animations of the current preset in all archives. */
  archiveModels(filter = "", limit = 400) {
    const exts = [...this.modelExtensions, ...this.motionExtensions].map((x) => "." + x), q = filter.trim().toLowerCase();
    const items = [];
    let total = 0;
    for (const archive of this.archives)
      for (const entry of archive.entries) {
        if (!exts.some((x) => entry.path.endsWith(x)) && !this.registry.isPathModel(entry.path, this.preset.formats)) continue;
        total++;
        if (items.length >= limit || q && !entry.path.includes(q)) continue;
        items.push({ archive, entry });
      }
    return { items, total };
  }
  /** Open an archive entry: add an animation, load a model. */
  async openEntry(item) {
    const f = item.archive.fileOf(item.entry), ext = extOf(item.entry.path);
    if (this.registry.presetMotionExtensions(this.preset).includes(ext) && !this.modelExtensions.includes(ext)) await this.loadMotions(f);
    else await this.loadModel([f]);
  }
};
var errMsg = (e) => e instanceof Error ? e.message : String(e);

// packages/core/src/codecs/zlib.ts
async function run(u8, format) {
  const stream = new Blob([u8]).stream().pipeThrough(new DecompressionStream(format));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}
var inflateRaw = (u8) => run(u8, "deflate-raw");

// packages/core/src/archives/zip.ts
async function openZip(file) {
  const tailLen = Math.min(file.size, 65557), tail = await readRange(file, file.size - tailLen, file.size);
  const tdv = new DataView(tail.buffer, tail.byteOffset, tail.byteLength);
  let e = -1;
  for (let i = tail.length - 22; i >= 0; i--) if (tdv.getUint32(i, true) === 101010256) {
    e = i;
    break;
  }
  if (e < 0) throw new Error(`${file.name}: \u043D\u0435 ZIP (\u043D\u0435\u0442 \u043A\u043E\u043D\u0446\u0430 \u043A\u0430\u0442\u0430\u043B\u043E\u0433\u0430)`);
  const cdSize = tdv.getUint32(e + 12, true), cdOff = tdv.getUint32(e + 16, true);
  if (cdOff === 4294967295) throw new Error(`${file.name}: ZIP64 \u043D\u0435 \u043F\u043E\u0434\u0434\u0435\u0440\u0436\u0438\u0432\u0430\u0435\u0442\u0441\u044F`);
  const u8 = await readRange(file, cdOff, cdOff + cdSize), dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), entries = [];
  for (let p = 0; p + 46 <= u8.length && dv.getUint32(p, true) === 33639248; ) {
    const method = dv.getUint16(p + 10, true), comp = dv.getUint32(p + 20, true), size = dv.getUint32(p + 24, true);
    const nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), off = dv.getUint32(p + 42, true);
    let n = "";
    for (let i = 0; i < nl; i++) n += String.fromCharCode(u8[p + 46 + i]);
    if (!n.endsWith("/")) entries.push({ path: normPath(n), method, comp, size, off });
    p += 46 + nl + xl + cl;
  }
  return createArchive({
    name: file.name,
    kind: "zip",
    version: 0,
    entries,
    async read(en) {
      const lh = new DataView(await file.slice(en.off, en.off + 30).arrayBuffer());
      const start = en.off + 30 + lh.getUint16(26, true) + lh.getUint16(28, true);
      const data = await readRange(file, start, start + en.comp);
      if (en.method === 0) return data;
      if (en.method === 8) return inflateRaw(data);
      throw new Error("\u043C\u0435\u0442\u043E\u0434 \u0441\u0436\u0430\u0442\u0438\u044F ZIP " + en.method + " \u043D\u0435 \u043F\u043E\u0434\u0434\u0435\u0440\u0436\u0438\u0432\u0430\u0435\u0442\u0441\u044F");
    }
  });
}

// packages/core/src/archives/xiso.ts
var SECTOR = 2048;
var MAGIC = "MICROSOFT*XBOX*MEDIA";
var XISO_BASES = [0, 265879552, 34078720, 405798912];
async function findXisoBase(file) {
  for (const base of XISO_BASES) {
    if (base + 65536 + 32 > file.size) continue;
    const h = await readRange(file, base + 65536, base + 65536 + 20);
    if (String.fromCharCode(...h) === MAGIC) return base;
  }
  return null;
}
function sliceFile(file, off, size, path) {
  const b = file.slice(off, off + size);
  Object.defineProperty(b, "name", { value: path.slice(path.lastIndexOf("/") + 1) });
  Object.defineProperty(b, "webkitRelativePath", { value: path });
  return b;
}
async function openXiso(file) {
  const base = await findXisoBase(file);
  if (base === null) throw new Error(`${file.name}: \u043D\u0435 \u043E\u0431\u0440\u0430\u0437 \u0434\u0438\u0441\u043A\u0430 Xbox (\u043D\u0435\u0442 \xAB${MAGIC}\xBB)`);
  const vd = await readRange(file, base + 65536, base + 65536 + 32);
  const dv0 = new DataView(vd.buffer, vd.byteOffset, vd.byteLength);
  const entries = [];
  const td = new TextDecoder("latin1");
  let dirs = 0;
  const walk2 = async (sector, size, prefix, depth) => {
    if (depth > 32 || ++dirs > 1e5 || size <= 0 || size > 64 << 20) return;
    const at3 = base + sector * SECTOR;
    if (at3 + size > file.size) return;
    const d = await readRange(file, at3, at3 + size);
    const dv = new DataView(d.buffer, d.byteOffset, d.byteLength);
    const stack = [0], seen = /* @__PURE__ */ new Set(), subs = [];
    while (stack.length) {
      const o = stack.pop();
      if (seen.has(o) || o + 14 > d.length) continue;
      seen.add(o);
      const left = dv.getUint16(o, true), right = dv.getUint16(o + 2, true);
      if (left === 65535) continue;
      const start = dv.getUint32(o + 4, true), len = dv.getUint32(o + 8, true), attr2 = d[o + 12], nl = d[o + 13];
      const name = td.decode(d.subarray(o + 14, o + 14 + nl));
      if (left) stack.push(left * 4);
      if (right) stack.push(right * 4);
      if (!name) continue;
      const path = (prefix + name).toLowerCase();
      if (attr2 & 16) subs.push([start, len, prefix + name + "/"]);
      else if (base + start * SECTOR + len <= file.size) entries.push({ path, size: len, len, off: base + start * SECTOR, name: prefix + name });
    }
    for (const [s, l, p] of subs) await walk2(s, l, p, depth + 1);
  };
  await walk2(dv0.getUint32(20, true), dv0.getUint32(24, true), "", 0);
  entries.sort((a, b) => a.path.localeCompare(b.path));
  const byPath = new Map(entries.map((e) => [e.path, e]));
  return createArchive({
    name: file.name,
    kind: "xiso",
    version: base,
    entries,
    lookup: (p) => byPath.get(p.replace(/\\/g, "/").replace(/^\/+/, "").toLowerCase()) ?? null,
    read: (e) => readRange(file, e.off, e.off + e.len),
    blobOf: (e) => sliceFile(file, e.off, e.len, e.name)
  });
}

// packages/core/src/archives/cdimage.ts
var USER = 2048;
var RAW = 2352;
async function bytes(file, a, b) {
  return new Uint8Array(await file.slice(a, b).arrayBuffer());
}
var isSync = (h, o = 0) => {
  if (h.length < o + 12 || h[o] !== 0 || h[o + 11] !== 0) return false;
  for (let i = 1; i < 11; i++) if (h[o + i] !== 255) return false;
  return true;
};
var isRawCdImage = (head4) => isSync(head4);
async function detectCdLayout(file) {
  if (file.size >= 17 * RAW) {
    const s = await bytes(file, 16 * RAW, 16 * RAW + 32);
    if (isSync(s)) {
      const start = s[15] === 2 ? 24 : 16;
      const d = await bytes(file, 16 * RAW + start, 16 * RAW + start + 6);
      if (String.fromCharCode(...d.subarray(1, 6)) === "CD001") return { sector: RAW, start };
    }
  }
  if (file.size >= 17 * USER) {
    const d = await bytes(file, 16 * USER, 16 * USER + 6);
    if (String.fromCharCode(...d.subarray(1, 6)) === "CD001") return { sector: USER, start: 0 };
  }
  return null;
}
var CdFile = class _CdFile {
  constructor(img, lay, lba, off, size, name, webkitRelativePath = name) {
    this.img = img;
    this.lay = lay;
    this.lba = lba;
    this.off = off;
    this.size = size;
    this.name = name;
    this.webkitRelativePath = webkitRelativePath;
  }
  img;
  lay;
  lba;
  off;
  size;
  name;
  webkitRelativePath;
  type = "";
  slice(a = 0, b = this.size) {
    if (a < 0) a = Math.max(0, this.size + a);
    if (b < 0) b = Math.max(0, this.size + b);
    a = Math.min(a, this.size);
    b = Math.max(a, Math.min(b, this.size));
    return new _CdFile(this.img, this.lay, this.lba, this.off + a, b - a, this.name, this.webkitRelativePath);
  }
  async arrayBuffer() {
    const out2 = new Uint8Array(this.size);
    if (!this.size) return out2.buffer;
    const { sector, start } = this.lay;
    if (sector === USER) {
      out2.set(await bytes(this.img, this.lba * USER + this.off, this.lba * USER + this.off + this.size));
      return out2.buffer;
    }
    const s0 = Math.floor(this.off / USER), s1 = Math.floor((this.off + this.size - 1) / USER);
    const raw = await bytes(this.img, (this.lba + s0) * RAW, (this.lba + s1 + 1) * RAW);
    let o = 0;
    for (let s = s0; s <= s1; s++) {
      const a = s === s0 ? this.off - s * USER : 0, b = s === s1 ? this.off + this.size - s * USER : USER;
      const base = (s - s0) * RAW + start;
      out2.set(raw.subarray(base + a, base + b), o);
      o += b - a;
    }
    return out2.buffer;
  }
  async text() {
    return new TextDecoder().decode(await this.arrayBuffer());
  }
  async bytes() {
    return new Uint8Array(await this.arrayBuffer());
  }
  stream() {
    const self = this;
    return new ReadableStream({ async start(c) {
      c.enqueue(new Uint8Array(await self.arrayBuffer()));
      c.close();
    } });
  }
};
function cdFile(img, lay, lba, size, path) {
  return new CdFile(img, lay, lba, 0, size, path.slice(path.lastIndexOf("/") + 1), path);
}
var cleanName = (n) => n.replace(/;\d+$/, "").replace(/\.$/, "");
async function openCdImage(file) {
  const lay = await detectCdLayout(file);
  if (!lay) throw new Error(`${file.name}: \u043D\u0435 \u043E\u0431\u0440\u0430\u0437 CD (\u043D\u0435\u0442 \u0442\u043E\u043C\u0430 ISO 9660 \xABCD001\xBB \u0432 \u0441\u0435\u043A\u0442\u043E\u0440\u0435 16)`);
  const read = async (lba, size) => new Uint8Array(await new CdFile(file, lay, lba, 0, size, "").arrayBuffer());
  const pvd = await read(16, USER), dvp = new DataView(pvd.buffer);
  const entries = [], td = new TextDecoder("latin1");
  let dirs = 0;
  const walk2 = async (lba, size, prefix, depth) => {
    if (depth > 16 || ++dirs > 2e4 || size <= 0 || size > 16 << 20) return;
    const d = await read(lba, size), dv = new DataView(d.buffer);
    for (let o = 0; o < d.length; ) {
      const len = d[o];
      if (!len) {
        o = (Math.floor(o / USER) + 1) * USER;
        continue;
      }
      if (o + 33 > d.length) break;
      const el = dv.getUint32(o + 2, true), es = dv.getUint32(o + 10, true), flags = d[o + 25], nl = d[o + 32];
      const raw = d.subarray(o + 33, o + 33 + nl);
      o += len;
      if (nl === 1 && (raw[0] === 0 || raw[0] === 1)) continue;
      const name = cleanName(td.decode(raw));
      if (flags & 2) await walk2(el, es, prefix + name + "/", depth + 1);
      else entries.push({ path: (prefix + name).toLowerCase(), size: es, lba: el, name: prefix + name });
    }
  };
  await walk2(dvp.getUint32(156 + 2, true), dvp.getUint32(156 + 10, true), "", 0);
  entries.sort((a, b) => a.path.localeCompare(b.path));
  const byPath = new Map(entries.map((e) => [e.path, e]));
  const arch = createArchive({
    name: file.name,
    kind: "cd",
    version: lay.sector,
    entries,
    lookup: (p) => byPath.get(cleanName(p.replace(/\\/g, "/").replace(/^\/+/, "").toLowerCase())) ?? null,
    read: (e) => read(e.lba, e.size ?? 0),
    blobOf: (e) => cdFile(file, lay, e.lba, e.size ?? 0, e.name)
  });
  arch.cd = { image: file, layout: lay };
  return arch;
}

// packages/core/src/images/dds.ts
function maskInfo(m) {
  if (!m) return { s: 0, max: 0 };
  let s = 0;
  while (!(m >>> s & 1)) s++;
  let b = 0;
  while (m >>> s + b & 1) b++;
  return { s, max: 2 ** b - 1 };
}
var cc = (s) => s.charCodeAt(0) | s.charCodeAt(1) << 8 | s.charCodeAt(2) << 16 | s.charCodeAt(3) << 24;
function decodeDDS(buf) {
  const dv = new DataView(buf);
  if (buf.byteLength < 128 || dv.getUint32(0, true) !== 542327876) throw new Error("\u041D\u0435 DDS \u0444\u0430\u0439\u043B");
  const h = dv.getUint32(12, true), w = dv.getUint32(16, true);
  const pfFlags = dv.getUint32(80, true), fourCC = dv.getUint32(84, true), bits = dv.getUint32(88, true);
  let off = 128, kind = 0;
  if (pfFlags & 4) {
    if (fourCC === cc("DXT1")) kind = 1;
    else if (fourCC === cc("DXT2") || fourCC === cc("DXT3")) kind = 3;
    else if (fourCC === cc("DXT4") || fourCC === cc("DXT5")) kind = 5;
    else if (fourCC === cc("DX10")) {
      const f = dv.getUint32(128, true);
      off = 148;
      if (f === 71 || f === 72) kind = 1;
      else if (f === 74 || f === 75) kind = 3;
      else if (f === 77 || f === 78) kind = 5;
      else if (f === 28 || f === 29) kind = -1;
      else if (f === 87 || f === 91) kind = -2;
      else throw new Error("\u041D\u0435\u043F\u043E\u0434\u0434\u0435\u0440\u0436\u0438\u0432\u0430\u0435\u043C\u044B\u0439 DXGI \u0444\u043E\u0440\u043C\u0430\u0442 DDS: " + f);
    } else throw new Error("\u041D\u0435\u043F\u043E\u0434\u0434\u0435\u0440\u0436\u0438\u0432\u0430\u0435\u043C\u044B\u0439 fourCC DDS");
  }
  if (kind > 0) return { width: w, height: h, rgba: decodeDXT(dv, off, w, h, kind) };
  const out2 = new Uint8Array(w * h * 4);
  if (kind === -1 || kind === -2) {
    for (let i = 0; i < w * h; i++) {
      const o = off + i * 4;
      const r = dv.getUint8(o), g = dv.getUint8(o + 1), b = dv.getUint8(o + 2), a = dv.getUint8(o + 3);
      out2.set(kind === -1 ? [r, g, b, a] : [b, g, r, a], i * 4);
    }
    return { width: w, height: h, rgba: out2 };
  }
  const bpp = bits >> 3;
  if (bpp === 1) {
    const alphaOnly = !(pfFlags & 131072) && !(pfFlags & 64) && !!(pfFlags & 2);
    for (let i = 0; i < w * h; i++) {
      const v = dv.getUint8(off + i);
      out2.set(alphaOnly ? [255, 255, 255, v] : [v, v, v, 255], i * 4);
    }
    return { width: w, height: h, rgba: out2 };
  }
  if (![2, 3, 4].includes(bpp)) throw new Error("\u041D\u0435\u043F\u043E\u0434\u0434\u0435\u0440\u0436\u0438\u0432\u0430\u0435\u043C\u044B\u0439 \u043D\u0435\u0441\u0436\u0430\u0442\u044B\u0439 DDS (" + bits + " \u0431\u0438\u0442)");
  const rm = dv.getUint32(92, true), gm = dv.getUint32(96, true), bm = dv.getUint32(100, true), am = pfFlags & 1 ? dv.getUint32(104, true) : 0;
  const R = maskInfo(rm), G = maskInfo(gm), B = maskInfo(bm), A = maskInfo(am);
  const sc = (v, m) => m.max ? Math.round((v >>> m.s & m.max) * 255 / m.max) : 255;
  for (let i = 0; i < w * h; i++) {
    let px = 0;
    for (let k = 0; k < bpp; k++) px |= dv.getUint8(off + i * bpp + k) << 8 * k;
    out2[i * 4] = sc(px & rm, R);
    out2[i * 4 + 1] = sc(px & gm, G);
    out2[i * 4 + 2] = sc(px & bm, B);
    out2[i * 4 + 3] = A.max ? sc(px & am, A) : 255;
  }
  return { width: w, height: h, rgba: out2 };
}
function decodeDXT(dv, off, w, h, kind) {
  const out2 = new Uint8Array(w * h * 4), bw = w + 3 >> 2, bh = h + 3 >> 2;
  const cr = [0, 0, 0, 0], cg = [0, 0, 0, 0], cb = [0, 0, 0, 0], ca = [255, 255, 255, 255], al = new Uint8Array(16);
  let p = off;
  const c565 = (c) => [(c >> 11 & 31) * 255 / 31 | 0, (c >> 5 & 63) * 255 / 63 | 0, (c & 31) * 255 / 31 | 0];
  for (let by = 0; by < bh; by++)
    for (let bx = 0; bx < bw; bx++) {
      if (kind === 3) {
        for (let i = 0; i < 8; i++) {
          const b = dv.getUint8(p + i);
          al[2 * i] = (b & 15) * 17;
          al[2 * i + 1] = (b >> 4) * 17;
        }
        p += 8;
      } else if (kind === 5) {
        const a0 = dv.getUint8(p), a1 = dv.getUint8(p + 1), lut = [a0, a1, 0, 0, 0, 0, 0, 0];
        if (a0 > a1) for (let i = 1; i <= 6; i++) lut[i + 1] = ((7 - i) * a0 + i * a1) / 7 | 0;
        else {
          for (let i = 1; i <= 4; i++) lut[i + 1] = ((5 - i) * a0 + i * a1) / 5 | 0;
          lut[6] = 0;
          lut[7] = 255;
        }
        const lo = dv.getUint32(p + 2, true), hi = dv.getUint16(p + 6, true);
        for (let i = 0; i < 16; i++) {
          const bit = i * 3;
          let idx;
          if (bit <= 29) idx = lo >>> bit & 7;
          else if (bit === 30) idx = (lo >>> 30 | hi << 2) & 7;
          else idx = hi >>> bit - 32 & 7;
          al[i] = lut[idx];
        }
        p += 8;
      }
      const c0 = dv.getUint16(p, true), c1 = dv.getUint16(p + 2, true), bits = dv.getUint32(p + 4, true);
      p += 8;
      const k0 = c565(c0), k1 = c565(c1);
      for (let k = 0; k < 3; k++) {
        const arr = [cr, cg, cb][k];
        arr[0] = k0[k];
        arr[1] = k1[k];
        if (kind > 1 || c0 > c1) {
          arr[2] = (2 * k0[k] + k1[k]) / 3 | 0;
          arr[3] = (k0[k] + 2 * k1[k]) / 3 | 0;
        } else {
          arr[2] = k0[k] + k1[k] >> 1;
          arr[3] = 0;
        }
      }
      ca[3] = kind === 1 && c0 <= c1 ? 0 : 255;
      for (let py = 0; py < 4; py++)
        for (let px = 0; px < 4; px++) {
          const x = bx * 4 + px, y = by * 4 + py;
          if (x >= w || y >= h) continue;
          const idx = bits >>> 2 * (py * 4 + px) & 3, o = (y * w + x) * 4;
          out2[o] = cr[idx];
          out2[o + 1] = cg[idx];
          out2[o + 2] = cb[idx];
          out2[o + 3] = kind === 1 ? ca[idx] : al[py * 4 + px];
        }
    }
  return out2;
}

// packages/core/src/images/pcx.ts
function decodePCX(buf) {
  const u8 = new Uint8Array(buf), dv = new DataView(buf);
  if (u8[0] !== 10 || u8[2] !== 1 || u8[3] !== 8) throw new Error("PCX: \u043D\u0435\u043F\u043E\u0434\u0434\u0435\u0440\u0436\u0438\u0432\u0430\u0435\u043C\u044B\u0439 \u0444\u043E\u0440\u043C\u0430\u0442");
  const w = dv.getUint16(8, true) - dv.getUint16(4, true) + 1, h = dv.getUint16(10, true) - dv.getUint16(6, true) + 1;
  const planes = u8[65], bpl = dv.getUint16(66, true);
  const line = planes * bpl, data = new Uint8Array(line * h);
  let p = 128;
  for (let i = 0; i < data.length && p < u8.length; ) {
    let c = u8[p++], n = 1;
    if ((c & 192) === 192) {
      n = c & 63;
      c = u8[p++];
    }
    while (n-- > 0 && i < data.length) data[i++] = c;
  }
  const out2 = new Uint8Array(w * h * 4);
  const pal = planes === 1 && u8[u8.length - 769] === 12 ? u8.subarray(u8.length - 768) : null;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const d = (y * w + x) * 4;
      let r, g, b;
      if (planes === 1) {
        const v = data[y * line + x];
        if (pal) {
          r = pal[v * 3];
          g = pal[v * 3 + 1];
          b = pal[v * 3 + 2];
        } else r = g = b = v;
      } else {
        r = data[y * line + x];
        g = data[y * line + bpl + x];
        b = data[y * line + 2 * bpl + x];
      }
      out2[d] = r;
      out2[d + 1] = g;
      out2[d + 2] = b;
      out2[d + 3] = 255;
    }
  return { width: w, height: h, rgba: out2 };
}

// packages/core/src/images/tga.ts
function decodeTGA(buf) {
  const u8 = new Uint8Array(buf), dv = new DataView(buf);
  if (buf.byteLength < 18) throw new Error("TGA: \u0444\u0430\u0439\u043B \u0441\u043B\u0438\u0448\u043A\u043E\u043C \u043A\u043E\u0440\u043E\u0442\u043A\u0438\u0439");
  const idLen = u8[0], cmType = u8[1], type = u8[2], cmLen = dv.getUint16(5, true), cmBits = u8[7];
  const w = dv.getUint16(12, true), h = dv.getUint16(14, true), bpp = u8[16], top = (u8[17] & 32) !== 0;
  if (![1, 2, 3, 9, 10, 11].includes(type) || !w || !h) throw new Error("TGA: \u043D\u0435\u043F\u043E\u0434\u0434\u0435\u0440\u0436\u0438\u0432\u0430\u0435\u043C\u044B\u0439 \u0442\u0438\u043F " + type);
  let p = 18 + idLen, pal = null;
  const cmBytes = cmBits >> 3;
  if (cmType === 1) {
    pal = u8.subarray(p, p + cmLen * cmBytes);
    p += cmLen * cmBytes;
  }
  const bp = bpp >> 3, raw = new Uint8Array(w * h * bp), rle = type >= 9;
  if (!rle) raw.set(u8.subarray(p, p + raw.length));
  else
    for (let i = 0; i < raw.length; ) {
      const c = u8[p++], n = (c & 127) + 1;
      if (c & 128) {
        for (let k = 0; k < n && i < raw.length; k++) for (let b = 0; b < bp; b++) raw[i++] = u8[p + b];
        p += bp;
      } else for (let k = 0; k < n * bp && i < raw.length; k++) raw[i++] = u8[p++];
    }
  const out2 = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    const dy = top ? y : h - 1 - y;
    for (let x = 0; x < w; x++) {
      const s = (y * w + x) * bp, d = (dy * w + x) * 4;
      let r, g, b, a = 255;
      if (pal) {
        const q = raw[s] * cmBytes;
        b = pal[q];
        g = pal[q + 1];
        r = pal[q + 2];
        if (cmBytes === 4) a = pal[q + 3];
      } else if (bp === 1) r = g = b = raw[s];
      else if (bp === 2) {
        const v = raw[s] | raw[s + 1] << 8;
        r = (v >> 10 & 31) * 255 / 31;
        g = (v >> 5 & 31) * 255 / 31;
        b = (v & 31) * 255 / 31;
      } else {
        b = raw[s];
        g = raw[s + 1];
        r = raw[s + 2];
        if (bp === 4) a = raw[s + 3];
      }
      out2[d] = r;
      out2[d + 1] = g;
      out2[d + 2] = b;
      out2[d + 3] = a;
    }
  }
  return { width: w, height: h, rgba: out2 };
}

// packages/core/src/builtin-en.ts
var EN2 = {
  "title": "Common formats",
  "exporters": {
    "obj": {
      "title": "OBJ + MTL (Blender, 3ds Max, any 3D editor)",
      "description": "Bind-pose geometry, UVs, normals and materials with DDS textures \u2014 one ZIP. OBJ does not store bones or animations.",
      "fields": {
        "name": {
          "label": "File name"
        },
        "scale": {
          "label": "Scale"
        }
      }
    }
  },
  "groups": {
    "\u0418\u0433\u0440\u044B": "Games"
  }
};

// packages/core/src/builtin.ts
var coreEngine = defineEngine({
  id: "core",
  title: "\u041E\u0431\u0449\u0438\u0435 \u0444\u043E\u0440\u043C\u0430\u0442\u044B",
  i18n: { en: EN2 },
  archives: [
    {
      id: "zip",
      title: "ZIP (pk3, pk4, iwd, CryEngine .pak)",
      engine: "core",
      extensions: ["zip", "pk3", "pk4", "iwd", "pak"],
      sniff: (h) => hasMagic(h, "PK") || hasMagic(h, "PK") ? 1 : 0,
      // CryEngine .pak (Far Cry, Crysis, KCD) and id Tech pk3 / pk4 open by themselves in the "Game folder": only the ZIP central directory is read
      openFromFolder: (_h, name) => /\.(pak|pk3|pk4)$/i.test(name),
      open: (file) => openZip(file)
    },
    {
      // the volume descriptor lies 64 KB (and more) into the image, beyond the sniffed head: by extension, checked on opening
      id: "xiso",
      title: "\u041E\u0431\u0440\u0430\u0437 \u0434\u0438\u0441\u043A\u0430 (.iso): Xbox / Xbox 360 (XDVDFS) \u0438\u043B\u0438 CD (ISO 9660)",
      engine: "core",
      extensions: ["iso"],
      sniff: (_h, name) => /\.iso$/i.test(name) ? 0.5 : 0,
      container: true,
      // an .iso without the Xbox descriptor is read as an ISO 9660 CD image
      open: async (file) => await findXisoBase(file) !== null ? openXiso(file) : openCdImage(file)
    },
    {
      // raw 2352-byte sector images of a .cue (PlayStation discs) and plain .img
      id: "cdimage",
      title: "\u041E\u0431\u0440\u0430\u0437 CD (.bin / .img \u0441 .cue, ISO 9660; PlayStation)",
      engine: "core",
      extensions: ["bin", "img"],
      companionExtensions: ["cue"],
      sniff: (h) => isRawCdImage(h) ? 1 : 0,
      container: true,
      open: (file) => openCdImage(file)
    }
  ],
  exporters: [
    {
      id: "obj",
      title: "OBJ + MTL (Blender, 3ds Max, \u043B\u044E\u0431\u043E\u0439 3D-\u0440\u0435\u0434\u0430\u043A\u0442\u043E\u0440)",
      target: "obj",
      description: "\u0413\u0435\u043E\u043C\u0435\u0442\u0440\u0438\u044F \u0432 bind-\u043F\u043E\u0437\u0435, UV, \u043D\u043E\u0440\u043C\u0430\u043B\u0438 \u0438 \u043C\u0430\u0442\u0435\u0440\u0438\u0430\u043B\u044B \u0441 \u0442\u0435\u043A\u0441\u0442\u0443\u0440\u0430\u043C\u0438 DDS \u2014 \u043E\u0434\u043D\u0438\u043C ZIP. \u041A\u043E\u0441\u0442\u0438 \u0438 \u0430\u043D\u0438\u043C\u0430\u0446\u0438\u0438 OBJ \u043D\u0435 \u0445\u0440\u0430\u043D\u0438\u0442.",
      fields: [
        { id: "name", label: "\u0418\u043C\u044F \u0444\u0430\u0439\u043B\u0430", type: "text", default: (_m, base) => base },
        { id: "scale", label: "\u041C\u0430\u0441\u0448\u0442\u0430\u0431", type: "number", min: 0, step: 0.01, default: 1 }
      ],
      run: async (model, values, ctx) => (await Promise.resolve().then(() => (init_obj(), obj_exports))).exportObj(model, values, ctx)
    }
  ],
  codecs: [
    { id: "dds", extensions: ["dds"], decode: (b) => decodeDDS(b) },
    { id: "tga", extensions: ["tga"], decode: (b) => decodeTGA(b) },
    { id: "pcx", extensions: ["pcx"], decode: (b) => decodePCX(b) }
  ]
});

// packages/core/src/index.ts
function createRegistry(engines = []) {
  return new Registry([coreEngine, ...engines.filter((e) => e.id !== "core")]);
}

// packages/hpl1/src/index.ts
init_plugin();

// packages/hpl1/src/i18n.ts
var EN3 = {
  "presets": {
    "penumbra": {
      "hint": 'Levels (maps/*.dae) are assembled whole: rooms, _ref_ entities from .ent files, .mat materials. Character models (.dae with a skeleton) go through assimp. Choose "Game folder" (redist) \u2014 models and textures are found automatically.'
    }
  }
};

// packages/hpl1/src/index.ts
var ui3 = { zUp: true };
var game2 = (id, title, hint) => ({ id, group: "\u0418\u0433\u0440\u044B", title, engine: "hpl1", formats: ["hpl1-dae", "hpl1-ent"], hint, ui: ui3, status: "beta" });
var head2 = (h) => {
  let s = "";
  for (let i = 0; i < Math.min(h.length, 256); i++) s += String.fromCharCode(h[i]);
  return s;
};
var hpl1Engine = defineEngine2({
  id: "hpl1",
  title: "HPL Engine 1",
  i18n: { en: EN3 },
  formats: [
    {
      // levels (maps/*.dae: _room / _ref_ nodes) are assembled natively with their entities; other models go through assimp
      id: "hpl1-dae",
      title: "HPL1 Collada (.dae): models and levels",
      engine: "hpl1",
      extensions: ["dae"],
      status: "beta",
      load: async (main, ctx) => {
        const xml = new TextDecoder().decode(await main.arrayBuffer());
        const map = await Promise.resolve().then(() => (init_map2(), map_exports2));
        if (map.isHpl1Map(xml)) return map.loadHpl1Map(main, ctx, xml);
        if (/<COLLADA[^>]*\bversion="1\.[0-3]/.test(xml)) return map.loadHpl1Static(main, ctx, xml);
        return (await Promise.resolve().then(() => (init_dist2(), dist_exports))).loadWithAssimp(ctx.files, main);
      }
    },
    {
      id: "hpl1-ent",
      title: "HPL1 entity (.ent)",
      engine: "hpl1",
      extensions: ["ent"],
      status: "beta",
      sniff: (h) => /<ENTITY[\s>]/.test(head2(h)) ? 1 : 0,
      load: async (main, ctx) => (await Promise.resolve().then(() => (init_map2(), map_exports2))).loadHpl1Ent(main, ctx)
    }
  ],
  games: [
    game2("penumbra", "Penumbra: Overture / Black Plague / Requiem (HPL1)", "\u0423\u0440\u043E\u0432\u043D\u0438 maps/*.dae \u0441\u043E\u0431\u0438\u0440\u0430\u044E\u0442\u0441\u044F \u0446\u0435\u043B\u0438\u043A\u043E\u043C: \u043A\u043E\u043C\u043D\u0430\u0442\u044B, \u0441\u0443\u0449\u043D\u043E\u0441\u0442\u0438 _ref_ \u0438\u0437 .ent, \u043C\u0430\u0442\u0435\u0440\u0438\u0430\u043B\u044B .mat. \u041C\u043E\u0434\u0435\u043B\u0438 \u043F\u0435\u0440\u0441\u043E\u043D\u0430\u0436\u0435\u0439 (.dae \u0441\u043E \u0441\u043A\u0435\u043B\u0435\u0442\u043E\u043C) \u2014 \u0447\u0435\u0440\u0435\u0437 assimp. \u0412\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \xAB\u041F\u0430\u043F\u043A\u0443 \u0438\u0433\u0440\u044B\xBB (redist) \u2014 \u043C\u043E\u0434\u0435\u043B\u0438 \u0438 \u0442\u0435\u043A\u0441\u0442\u0443\u0440\u044B \u043D\u0430\u0439\u0434\u0443\u0442\u0441\u044F \u0441\u0430\u043C\u0438.")
  ]
});

// packages/hpl2/src/index.ts
init_binary();
init_plugin();
init_mat2();
init_msh2();

// packages/hpl2/src/i18n.ts
var EN6 = {
  "presets": {
    "amnesia": {
      "hint": '.msh models (skeleton, .anm animations from the animations folder), .map levels (maps/\u2026), .ent entities; .dae via assimp. Open "Game folder\u2026" (the Amnesia folder) \u2014 meshes, .mat materials and textures are found by their paths.'
    },
    "amfp": {
      "hint": 'Same as TDD: .msh / .anm, .map levels, .ent, .mat. "Game folder\u2026" is the game folder.'
    }
  }
};

// packages/hpl2/src/index.ts
var ui4 = { zUp: true, motionLabel: "\u0410\u043D\u0438\u043C\u0430\u0446\u0438\u044F .anm\u2026" };
var FORMATS2 = ["hpl2-msh", "hpl2-map", "hpl2-ent", "hpl2-dae"];
var game3 = (id, title, hint) => ({ id, group: "\u0418\u0433\u0440\u044B", title, engine: "hpl2", formats: FORMATS2, hint, ui: ui4, status: "beta" });
var head3 = (h) => {
  let s = "";
  for (let i = 0; i < Math.min(h.length, 256); i++) s += String.fromCharCode(h[i]);
  return s;
};
var hpl2Engine2 = defineEngine2({
  id: "hpl2",
  title: "HPL Engine 2",
  i18n: { en: EN6 },
  formats: [
    {
      id: "hpl2-msh",
      title: "HPL2 mesh (.msh)",
      engine: "hpl2",
      extensions: ["msh"],
      motionExtensions: ["anm"],
      status: "beta",
      sniff: (h) => isMsh2(h) ? 1 : 0,
      load: async (main, ctx) => (await Promise.resolve().then(() => (init_model2(), model_exports2))).loadMsh(main, ctx)
    },
    {
      id: "hpl2-map",
      title: "HPL2 level (.map)",
      engine: "hpl2",
      extensions: ["map"],
      status: "beta",
      sniff: (h) => /<Level[\s>]/.test(head3(h)) ? 1 : 0,
      load: async (main, ctx) => (await Promise.resolve().then(() => (init_map3(), map_exports3))).loadMap(main, ctx)
    },
    {
      id: "hpl2-ent",
      title: "HPL2 entity (.ent)",
      engine: "hpl2",
      extensions: ["ent"],
      motionExtensions: ["anm"],
      status: "beta",
      sniff: (h) => /<Entity[\s>]/.test(head3(h)) ? 1 : 0,
      load: async (main, ctx) => (await Promise.resolve().then(() => (init_ent2(), ent_exports2))).loadEnt(main, ctx)
    },
    {
      id: "hpl2-dae",
      title: "HPL2 Collada (.dae) + .mat",
      engine: "hpl2",
      extensions: ["dae"],
      status: "beta",
      load: async (main, ctx) => (await Promise.resolve().then(() => (init_dist2(), dist_exports))).loadWithAssimp(ctx.files, main)
    }
  ],
  materials: [
    {
      // HPL2 .mat next to the model (looked up by material name in the "Game folder")
      id: "hpl-mat",
      async resolve(mesh, lib) {
        if (!mesh.material) return null;
        const base = baseName2(mesh.material).toLowerCase().replace(/\.[^.]+$/, "");
        const hit = lib.findByBase(base + ".mat");
        if (!hit) return null;
        const tex = matDiffuse2(await lib.readText(hit));
        return tex ? lib.find(tex) : null;
      }
    }
  ],
  games: [
    game3("amnesia", "Amnesia: The Dark Descent (HPL2)", "\u041C\u043E\u0434\u0435\u043B\u0438 .msh (\u0441\u043A\u0435\u043B\u0435\u0442, \u0430\u043D\u0438\u043C\u0430\u0446\u0438\u0438 .anm \u0438\u0437 \u043F\u0430\u043F\u043A\u0438 animations), \u0443\u0440\u043E\u0432\u043D\u0438 .map (maps/\u2026), \u0441\u0443\u0449\u043D\u043E\u0441\u0442\u0438 .ent; .dae \u2014 \u0447\u0435\u0440\u0435\u0437 assimp. \u041E\u0442\u043A\u0440\u043E\u0439\u0442\u0435 \xAB\u041F\u0430\u043F\u043A\u0443 \u0438\u0433\u0440\u044B\u2026\xBB (\u043F\u0430\u043F\u043A\u0430 Amnesia) \u2014 \u043C\u0435\u0448\u0438, \u043C\u0430\u0442\u0435\u0440\u0438\u0430\u043B\u044B .mat \u0438 \u0442\u0435\u043A\u0441\u0442\u0443\u0440\u044B \u043D\u0430\u0439\u0434\u0443\u0442\u0441\u044F \u043F\u043E \u043F\u0443\u0442\u044F\u043C."),
    game3("amfp", "Amnesia: A Machine for Pigs (HPL2)", "\u041A\u0430\u043A \u0434\u043B\u044F TDD: .msh / .anm, \u0443\u0440\u043E\u0432\u043D\u0438 .map, .ent, .mat. \xAB\u041F\u0430\u043F\u043A\u0430 \u0438\u0433\u0440\u044B\u2026\xBB \u2014 \u043F\u0430\u043F\u043A\u0430 \u0438\u0433\u0440\u044B.")
  ]
});

// tools/hpl-plan.ts
console.warn = () => {
};
var S = 40;
var [root, out, ...maps] = process.argv.slice(2).filter((a) => a !== "--");
if (!root || !out || !maps.length) {
  console.error("hpl-plan <\u043F\u0430\u043F\u043A\u0430 \u0438\u0433\u0440\u044B> <\u0432\u044B\u0445\u043E\u0434> <\u0443\u0440\u043E\u0432\u0435\u043D\u044C>\u2026");
  process.exit(2);
}
mkdirSync(out, { recursive: true });
function walk(dir, acc) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) walk(p, acc);
    else if (e.isFile() && !/\.(ogg|wav|snt|dds|tga|jpg|png|map_cache|ps|fnt|ttf|exe|dll)$/i.test(e.name)) acc.push(p);
  }
}
async function diskFile(path) {
  const f = new File([await openAsBlob(path)], basename(path));
  Object.defineProperty(f, "webkitRelativePath", { value: `game/${relative(root, path).replace(/\\/g, "/")}` });
  return f;
}
var paths = [];
walk(root, paths);
var files = await Promise.all(paths.map(diskFile));
var byRel = new Map(paths.map((p, i) => [relative(root, p).replace(/\\/g, "/").toLowerCase(), files[i]]));
var levelList = maps.flatMap((a) => a.endsWith("/") ? [...byRel.keys()].filter((k) => k.startsWith(a.toLowerCase()) && (/\.map$/.test(k) || /\/level[^/]*\.dae$/.test(k)) && !k.slice(a.length).includes("/")) : [a]).filter((rel) => !existsSync(join(out, `${basename(rel).replace(/\.(map|dae)$/i, "").toLowerCase()}.plan`)));
console.log(`\u0443\u0440\u043E\u0432\u043D\u0435\u0439: ${levelList.length}`);
for (const rel of levelList) {
  const name = basename(rel).replace(/\.(map|dae)$/i, "").toLowerCase();
  const t0 = Date.now();
  const s = new ViewerSession(createRegistry([hpl1Engine, hpl2Engine2]));
  s.addFolder(files);
  const f = byRel.get(rel.toLowerCase());
  if (!f) {
    console.log(`${name}: \u043D\u0435\u0442 \u0444\u0430\u0439\u043B\u0430 ${rel}`);
    continue;
  }
  const model = await s.loadModel([f]);
  if (!model) {
    console.log(`${name}: \u043D\u0435 \u0437\u0430\u0433\u0440\u0443\u0437\u0438\u043B\u0441\u044F`);
    continue;
  }
  const tris = [], ups = [];
  for (const m of model.meshes) {
    if (m.defaultHidden) continue;
    const P = m.pos, N = m.nor, I = m.indices;
    for (let i = 0; i + 2 < I.length; i += 3) {
      let ny = 0;
      for (let k = 0; k < 3; k++) {
        const v = I[i + k];
        tris.push(P[v * 3] * S, -P[v * 3 + 2] * S, P[v * 3 + 1] * S);
        ny += N[v * 3 + 1] / 3;
      }
      ups.push(ny);
    }
  }
  const T = Float64Array.from(tris), nT = ups.length;
  const lo = [0, 0, 0], hi = [0, 0, 0];
  for (let a = 0; a < 3; a++) {
    const v = new Float64Array(nT * 3);
    for (let i = 0; i < nT * 3; i++) v[i] = T[i * 3 + a];
    v.sort();
    lo[a] = v[Math.floor(v.length * 5e-3)] - 160;
    hi[a] = v[Math.min(v.length - 1, Math.floor(v.length * 0.995))] + 160;
  }
  const span = Math.max(hi[0] - lo[0], hi[1] - lo[1]);
  const cell = Math.max(8, Math.ceil(span / 512 / 4) * 4);
  const W = Math.floor((hi[0] - lo[0]) / cell) + 1, H = Math.floor((hi[1] - lo[1]) / cell) + 1;
  const fc = [], fz = [], walls = [];
  for (let t = 0; t < nT; t++) {
    const o = t * 9;
    const X = [T[o], T[o + 3], T[o + 6]], Y = [T[o + 1], T[o + 4], T[o + 7]], Z = [T[o + 2], T[o + 5], T[o + 8]];
    if (Math.max(...X) < lo[0] || Math.min(...X) > hi[0] || Math.max(...Y) < lo[1] || Math.min(...Y) > hi[1] || Math.max(...Z) < lo[2] || Math.min(...Z) > hi[2]) continue;
    const ax = X[1] - X[0], ay = Y[1] - Y[0], az = Z[1] - Z[0], bx = X[2] - X[0], by = Y[2] - Y[0], bz = Z[2] - Z[0];
    const cx = ay * bz - az * by, cy = az * bx - ax * bz, cz = ax * by - ay * bx, l = Math.hypot(cx, cy, cz);
    if (l < 1e-6) continue;
    let nz = cz / l;
    if (Math.sign(nz) !== Math.sign(ups[t]) && Math.abs(ups[t]) > 0.3) nz = -nz;
    const x = X.map((v) => (v - lo[0]) / cell), y = Y.map((v) => (hi[1] - v) / cell);
    if (nz > 0.6) {
      const c0 = Math.max(0, Math.floor(Math.min(...x))), c1 = Math.min(W - 1, Math.ceil(Math.max(...x)));
      const r0 = Math.max(0, Math.floor(Math.min(...y))), r1 = Math.min(H - 1, Math.ceil(Math.max(...y)));
      const d = (y[1] - y[2]) * (x[0] - x[2]) + (x[2] - x[1]) * (y[0] - y[2]);
      if (Math.abs(d) < 1e-9) continue;
      for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
        const px = c + 0.5, py = r + 0.5;
        const a = ((y[1] - y[2]) * (px - x[2]) + (x[2] - x[1]) * (py - y[2])) / d;
        const b = ((y[2] - y[0]) * (px - x[2]) + (x[0] - x[2]) * (py - y[2])) / d;
        const g = 1 - a - b;
        if (a < -0.01 || b < -0.01 || g < -0.01) continue;
        fc.push(r * W + c);
        fz.push(a * Z[0] + b * Z[1] + g * Z[2]);
      }
    } else if (Math.abs(nz) < 0.35) {
      const zmin = Math.min(...Z), zmax = Math.max(...Z);
      if (zmax - zmin < 24) continue;
      let i = 0, j = 0;
      const horiz = Math.max(...x) - Math.min(...x) >= Math.max(...y) - Math.min(...y);
      for (let k = 1; k < 3; k++) {
        const kv = horiz ? x[k] : y[k];
        if (kv < (horiz ? x[i] : y[i])) i = k;
        if (kv > (horiz ? x[j] : y[j])) j = k;
      }
      const steps = Math.floor(Math.max(Math.abs(x[j] - x[i]), Math.abs(y[j] - y[i])) * 2) + 1;
      const cells = /* @__PURE__ */ new Set();
      for (let k = 0; k < steps; k++) {
        const tt = steps > 1 ? k / (steps - 1) : 0;
        const px = Math.min(W - 1, Math.max(0, Math.floor(x[i] + (x[j] - x[i]) * tt))), py = Math.min(H - 1, Math.max(0, Math.floor(y[i] + (y[j] - y[i]) * tt)));
        cells.add(py * W + px);
      }
      walls.push(cells.size, zmin, zmax, ...cells);
    }
  }
  const head4 = JSON.stringify({ name, file: rel, cell, lo, hi, W, H, nf: fc.length, nw: walls.length, tris: nT });
  const hb = new TextEncoder().encode(head4 + "\n");
  const buf = new Uint8Array(hb.length + fc.length * 8 + walls.length * 4);
  buf.set(hb, 0);
  const dv = new DataView(buf.buffer);
  let p = hb.length;
  for (const v of fc) {
    dv.setInt32(p, v, true);
    p += 4;
  }
  for (const v of fz) {
    dv.setFloat32(p, v, true);
    p += 4;
  }
  for (const v of walls) {
    dv.setFloat32(p, v, true);
    p += 4;
  }
  writeFileSync(join(out, `${name}.plan`), buf);
  console.log(`${name}: \u0442\u0440\u0435\u0443\u0433\u043E\u043B\u044C\u043D\u0438\u043A\u043E\u0432 ${nT}, \u043A\u043B\u0435\u0442\u043A\u0430 ${cell}, ${W}\xD7${H}, \u043F\u043E\u043B ${fc.length}, \u0441\u0442\u0435\u043D ${walls.length}, ${Date.now() - t0} \u043C\u0441`);
}
