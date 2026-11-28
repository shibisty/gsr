// Порядок обхода pairs() у таблицы Lua 5.1 (и LuaJIT 1.x, на котором работают скрипты оригинальных X-Ray 1.0/1.5),
// в которую строковые ключи вставляли по очереди в пустую таблицу `{}`. Нужен там, где скрипт игры пишет в сейв значения
// в порядке pairs(), без самих ключей (treasure_manager.save «Чистого неба»).
// Повторяет ltable.c / lstring.c Lua 5.1: хеш строки, главная позиция hash & (size − 1), свободный узел — с конца
// (lastfree), перенос «чужого» узла из главной позиции, рост таблицы до степени двойки ≥ числа ключей с переносом
// старых узлов от последнего к первому, обход — узлы с 0 по size − 1.

/** Хеш строки Lua 5.1 (luaS_newlstr) по байтам строки. */
export function luaStrHash(bytes: Uint8Array): number {
  const l = bytes.length;
  let h = l >>> 0;
  const step = (l >> 5) + 1;
  for (let l1 = l; l1 >= step; l1 -= step) h = (h ^ (((h << 5) >>> 0) + (h >>> 2) + bytes[l1 - 1]!)) >>> 0;
  return h;
}

interface LuaNode { key: string | null; hash: number; next: number }

/** Ключи — в порядке вставки; результат — порядок, в котором их отдаст pairs(). Ключи — латиница (байты = символы). */
export function luaPairsOrder(keys: readonly string[]): string[] {
  const enc = (s: string) => Uint8Array.from(s, (ch) => ch.charCodeAt(0) & 0xff);
  let nodes: LuaNode[] = [], size = 0, lastfree = 0;
  const has = new Set<string>();

  const setNodeVector = (n: number) => {
    size = n === 0 ? 0 : 2 ** Math.ceil(Math.log2(n));
    nodes = Array.from({ length: size }, () => ({ key: null, hash: 0, next: -1 }));
    lastfree = size;
  };
  const mainPos = (hash: number) => hash & (size - 1);
  const getFree = (): number => { while (lastfree-- > 0) if (nodes[lastfree]!.key === null) return lastfree; return -1; };

  const insert = (key: string, hash: number): void => {
    if (size === 0) { rehash(); insert(key, hash); return; } // фиктивный узел пустой таблицы
    let mp = mainPos(hash);
    if (nodes[mp]!.key !== null) {
      const n = getFree();
      if (n < 0) { rehash(); insert(key, hash); return; }
      let other = mainPos(nodes[mp]!.hash);
      if (other !== mp) {
        // занявший главную позицию узел — не в своей главной позиции: переносим его в свободный
        while (nodes[other]!.next !== mp) other = nodes[other]!.next;
        nodes[other]!.next = n;
        nodes[n] = { ...nodes[mp]! };
        nodes[mp] = { key: null, hash: 0, next: -1 };
      } else {
        // занявший — в своей главной позиции: новый ключ идёт в свободный узел цепочки
        nodes[n]!.next = nodes[mp]!.next;
        nodes[mp]!.next = n;
        mp = n;
      }
    }
    nodes[mp]!.key = key;
    nodes[mp]!.hash = hash;
  };
  // rehash: все ключи строковые → массивной части нет, узлов — степень двойки ≥ (ключей + новый)
  const rehash = () => {
    const old = nodes;
    const used = old.filter((x) => x.key !== null).length;
    setNodeVector(used + 1);
    for (let i = old.length - 1; i >= 0; i--) { const o = old[i]!; if (o.key !== null) insert(o.key, o.hash); }
  };

  for (const k of keys) {
    if (has.has(k)) continue; // повторное присваивание — тот же узел
    has.add(k);
    insert(k, luaStrHash(enc(k)));
  }
  return nodes.filter((x) => x.key !== null).map((x) => x.key!);
}
