// Языковые файлы HPL (.lang): <LANGUAGE><CATEGORY Name="…"><Entry Name="…">текст</Entry>…</CATEGORY></LANGUAGE>.
// Текст — UTF-8 или ASCII с кодами [uNNNN] (русская Amnesia); [br] — перевод строки.

/** Категория → запись → текст. */
export type HplLang = Record<string, Record<string, string>>;

const XML_ENT: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };

/** Раскрыть [uNNNN], [br] и сущности XML. */
export function langText(s: string): string {
  return s
    .replace(/\[u(\d+)\]/g, (_, n: string) => String.fromCodePoint(Number(n)))
    .replace(/\[br\]/gi, '\n')
    .replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (m, e: string) =>
      e[0] === '#' ? String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)) : XML_ENT[e.toLowerCase()] ?? m);
}

/** Разобрать текст .lang. only — оставить только эти категории. */
export function parseLang(text: string, only?: readonly string[]): HplLang {
  const out: HplLang = {};
  const keep = only ? new Set(only) : null;
  const catRe = /<CATEGORY\s+Name\s*=\s*"([^"]*)"\s*>([\s\S]*?)<\/CATEGORY>/g;
  for (let m: RegExpExecArray | null; (m = catRe.exec(text));) {
    const cat = m[1]!;
    if (keep && !keep.has(cat)) continue;
    const entries = (out[cat] ??= {});
    const entRe = /<Entry\s+Name\s*=\s*"([^"]*)"\s*(?:\/>|>([\s\S]*?)<\/Entry>)/g;
    for (let e: RegExpExecArray | null; (e = entRe.exec(m[2]!));) entries[e[1]!] = langText(e[2] ?? '');
  }
  return out;
}

/** Слить словари (поздние перекрывают ранние): Requiem = Black Plague + English_exp. */
export function mergeLang(...langs: HplLang[]): HplLang {
  const out: HplLang = {};
  for (const l of langs) for (const [c, e] of Object.entries(l)) Object.assign((out[c] ??= {}), e);
  return out;
}
