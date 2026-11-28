// Сборка одного пакета @gsrjs/*: ES-модули по файлам (Vite, preserveModules; остальные @gsrjs/* — внешние) и объявления типов (tsc).
// Точки входа — из поля exports (условие "gsr-source"). Запуск из папки пакета.
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, relative, resolve } from 'node:path';
import { build } from 'vite';

const dir = resolve(process.argv[2] ?? process.cwd());
const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
const src = join(dir, 'src');
const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : e.name.endsWith('.ts') ? [join(d, e.name)] : []));
const entries = {};
for (const v of Object.values(pkg.exports)) {
  const s = typeof v === 'object' ? v['gsr-source'] : null;
  if (!s) continue;
  if (s.includes('*')) for (const f of walk(src)) entries[relative(src, f).slice(0, -3)] = f;
  else entries[relative(src, join(dir, s)).slice(0, -3)] = join(dir, s);
}
rmSync(join(dir, 'dist'), { recursive: true, force: true });
// Встроенные наборы данных (`new URL('../data/x.gsvpack', import.meta.url)`) должны остаться ссылкой на файл пакета:
// в режиме библиотеки Vite встраивает любой такой ресурс в JS как base64 (наборы до 3 МБ — в каждом dist и в бандле
// приложения). Прячем литерал от плагина ресурсов Vite и возвращаем его в готовом коде: тогда бандлер приложения сам
// скопирует файл из data/ (dist/x.js → ../data/x.gsvpack — та же папка, что и для src/x.ts).
const keepDataUrls = {
  name: 'gsr-keep-data-urls',
  enforce: 'pre',
  transform(code) {
    if (!code.includes('../data/')) return null;
    return code.replace(/new URL\((['"])(\.\.\/data\/[^'"]+)\1,\s*import\.meta\.url\)/g, (_, q, path) => `new URL(__gsrDataUrl(${q}${path}${q}), import.meta.url)`);
  },
  renderChunk(code) {
    if (!code.includes('__gsrDataUrl(')) return null;
    return { code: code.replace(/__gsrDataUrl\((['"][^'"]+['"])\)/g, '$1'), map: null };
  },
};
await build({
  configFile: false,
  plugins: [keepDataUrls],
  logLevel: 'warn',
  build: {
    outDir: join(dir, 'dist'),
    emptyOutDir: false,
    target: 'es2022',
    sourcemap: true,
    minify: false,
    lib: { formats: ['es'], entry: entries },
    rollupOptions: {
      external: (id) => id.startsWith('@gsrjs/') || id.startsWith('node:'),
      output: { preserveModules: true, preserveModulesRoot: src, entryFileNames: '[name].js' },
    },
  },
});
const tsc = createRequire(import.meta.url).resolve('typescript/bin/tsc');
execFileSync(process.execPath, [tsc, '-p', join(dir, 'tsconfig.build.json')], { stdio: 'inherit' });
console.log(`${pkg.name}: точек входа ${Object.keys(entries).length}`);
