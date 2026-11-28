// Сборка встроенного набора данных New Vegas из папки Data:
//   npx vite-node --config vite.config.ts tools/fnv-pack/build.ts -- "<путь к Data>"
// Результат — packages/falloutnv/data/falloutnv.gsvpack (карта, каталог, названия).
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { deflateSync } from 'node:zlib';
import { buildFnvPack } from '@gsrjs/falloutnv';

const dir = process.argv.slice(2).filter((a) => a !== '--')[0];
if (!dir) throw new Error('укажите папку Data');
const files = readdirSync(dir).filter((n) => /\.es[mp]$/i.test(n)).map((n) => Object.assign(new Blob([readFileSync(join(dir, n))]), { name: n }));
const t0 = Date.now();
const pack = await buildFnvPack(files, (b) => new Uint8Array(deflateSync(b, { level: 9 })), (m) => console.log('…', m));
mkdirSync('packages/falloutnv/data', { recursive: true });
writeFileSync('packages/falloutnv/data/falloutnv.gsvpack', pack);
console.log(`falloutnv.gsvpack: ${(pack.length / 1024).toFixed(0)} КБ за ${((Date.now() - t0) / 1000).toFixed(1)} с`);
