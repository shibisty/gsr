// Набор данных игры на HPL из её языковых файлов (нужные категории): packages/<game>/data/<game>.gsvpack.
//   npx vite-node tools/hpl-pack/build.ts -- <game> <папка игры>
// Penumbra: redist/config/English.lang (Requiem: только expansion01/config/English_exp.lang — LanguageFile в requiem_default_settings.cfg); Amnesia: config/base_{english,russian}.lang (общие предметы) + config/lang_main/{english,russian}.lang.
import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { deflateSync } from 'node:zlib';
import { encodePack } from '@gsrjs/codecs';
import { HPL_DATA_VERSION, mergeLang, parseLang, type HplData, type HplLang } from '@gsrjs/hpl';
import { amnesiaItems, amnesiaNotes, penumbraItems } from './items';

const PENUMBRA_CATS = ['Items', 'Notes', 'PersonalNotes', 'SaveNames', 'SaveNames_exp', 'Notebook'];
const AMNESIA_CATS = ['Inventory', 'Journal', 'Levels'];
const GAMES: Record<string, { cats: string[]; en: string[]; ru?: string[] }> = {
  'penumbra-overture': { cats: PENUMBRA_CATS, en: ['redist/config/English.lang'] },
  'penumbra-black-plague': { cats: PENUMBRA_CATS, en: ['redist/config/English.lang'] },
  'penumbra-requiem': { cats: PENUMBRA_CATS, en: ['redist/expansion01/config/English_exp.lang'] },
  'amnesia-tdd': { cats: AMNESIA_CATS, en: ['config/base_english.lang', 'config/lang_main/english.lang'], ru: ['config/base_russian.lang', 'config/lang_main/russian.lang'] },
  'amnesia-amfp': { cats: AMNESIA_CATS, en: ['config/base_english.lang', 'config/lang_main/english.lang'], ru: ['config/base_russian.lang', 'config/lang_main/russian.lang'] },
};

const args = process.argv.slice(2).filter((a) => a !== '--');
const [game, dir] = args;
const g = game ? GAMES[game] : undefined;
if (!g || !dir) { console.error(`usage: build.ts <${Object.keys(GAMES).join('|')}> <game folder>`); process.exit(1); }

const sources: { file: string; size: number }[] = [];
const load = (files: string[]): HplLang => mergeLang(...files.map((f) => {
  const p = join(dir, f);
  sources.push({ file: f, size: statSync(p).size });
  return parseLang(readFileSync(p, 'utf8'), g.cats);
}));
const data: HplData = { version: HPL_DATA_VERSION, game, langs: { en: load(g.en), ...(g.ru ? { ru: load(g.ru) } : {}) }, sources };
// каталог предметов — если папка игры целиком (есть entities или models)
if (existsSync(join(dir, 'entities')) || existsSync(join(dir, 'redist', 'models'))) {
  const items = game.startsWith('amnesia') ? amnesiaItems(dir)
    : penumbraItems(join(dir, 'redist'), mergeLang(...g.en.map((f) => parseLang(readFileSync(join(dir, f), 'utf8'), ['Items', 'Notes']))));
  if (items.length) data.items = items;
  const notes = game.startsWith('amnesia') ? amnesiaNotes(dir) : [];
  if (notes.length) data.notes = notes;
  console.log(`items: ${items.length}, notes: ${notes.length}`);
}
const out = `packages/${game}/data/${game}.gsvpack`;
const pack = encodePack(data, [], (b) => deflateSync(b, { level: 9 }));
writeFileSync(out, pack);
const count = (l?: HplLang) => (l ? Object.values(l).reduce((n, c) => n + Object.keys(c).length, 0) : 0);
console.log(`${out}: ${pack.length} bytes, en ${count(data.langs.en)}, ru ${count(data.langs.ru)} entries`);
