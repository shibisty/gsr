// Ядро: чтение/запись, кодировки, картинки, правка, таблицы, снимки и разница, реестр.
import { describe, expect, it } from 'vitest';
import { dxt1Dds } from '@gsrjs/test-utils';
import {
  coerceEditValue, createEditModel, createRegistry, decodeDdsDxt1, decodeStr, diffSnapshots, encodeStr, firstDiff, formatOp, GameMismatchError,
  gameText, guessEncoding, hexdump, imageFromPixels, Reader, setLocale, sha256, simpleTable, tr, Writer,
  type SaveDocument, type SaveGame, type SaveSnapshot,
} from '../src';

describe('Reader / Writer', () => {
  it('числа и строки туда-обратно', () => {
    const w = new Writer().u8(1).u16(0xbeef).u32(0xdeadbeef).i32(-5).f32(1.5).u64(123456789012345n);
    w.u16(3).push(new TextEncoder().encode('abc')).push(new TextEncoder().encode('zz\0'));
    const r = new Reader(w.done());
    expect([r.u8_(), r.u16(), r.u32(), r.i32(), r.f32(), r.u64(), r.wstring(), r.zstring()]).toEqual([1, 0xbeef, 0xdeadbeef, -5, 1.5, 123456789012345n, 'abc', 'zz']);
    expect(r.left).toBe(0);
    expect(() => r.u8_()).toThrow(/Выход за границы/);
  });
  it('firstDiff и hexdump', () => {
    expect(firstDiff(new Uint8Array([1, 2]), new Uint8Array([1, 2]))).toBeNull();
    expect(firstDiff(new Uint8Array([1, 2]), new Uint8Array([1, 3]))).toEqual({ at: 1, lenA: 2, lenB: 2 });
    expect(firstDiff(new Uint8Array([1]), new Uint8Array([1, 3]))?.at).toBe(1);
    expect(hexdump(new TextEncoder().encode('Hello'))).toBe('000000  48 65 6c 6c 6f' + ' '.repeat(33) + '  Hello');
  });
});

describe('кодировки строк', () => {
  it('угадывает UTF-8, windows-1251 и windows-1252', () => {
    expect(guessEncoding(new TextEncoder().encode('Довакин'))).toBe('utf-8');
    expect(guessEncoding(encodeStr('Довакин', 'windows-1251'))).toBe('windows-1251');
    expect(guessEncoding(encodeStr('Café', 'windows-1252'))).toBe('windows-1252');
    expect(decodeStr(encodeStr('Вайтран', 'windows-1251'))).toBe('Вайтран');
  });
  it('нельзя записать символ, которого нет в кодировке', () => {
    expect(() => encodeStr('Ж', 'windows-1252')).toThrow();
  });
});

describe('картинки', () => {
  it('RGB → RGBA', () => {
    expect([...imageFromPixels(new Uint8Array([1, 2, 3, 4, 5, 6]), 2, 1, 3).rgba]).toEqual([1, 2, 3, 255, 4, 5, 6, 255]);
  });
  it('DDS DXT1', () => {
    const img = decodeDdsDxt1(dxt1Dds());
    expect([img.width, img.height]).toEqual([4, 4]);
    expect([...img.rgba.subarray(0, 4)]).toEqual([255, 0, 0, 255]);
    expect([...img.rgba.subarray(12, 16)]).toEqual([0, 0, 255, 255]);
    expect(() => decodeDdsDxt1(new Uint8Array(200))).toThrow(/не DDS/);
  });
});

describe('правка', () => {
  it('проверка значений', () => {
    expect(coerceEditValue({ label: 'L', kind: 'uint' }, ' 12 ')).toBe(12);
    expect(coerceEditValue({ label: 'F', kind: 'float' }, '1,5')).toBe(1.5);
    expect(() => coerceEditValue({ label: 'L', kind: 'uint' }, '-1')).toThrow();
    expect(() => coerceEditValue({ label: 'L', kind: 'int' }, '1.5')).toThrow();
    expect(() => coerceEditValue({ label: 'L', kind: 'int' }, 'abc')).toThrow();
    expect(() => coerceEditValue({ label: 'L', kind: 'int', max: 10 }, 11)).toThrow();
    expect(() => coerceEditValue({ label: 'S', kind: 'string', maxLength: 2 }, 'abc')).toThrow();
  });
  it('модель: dirty, reset, build только при изменениях', async () => {
    const original = new Uint8Array([1]);
    let calls = 0;
    const m = createEditModel({ fields: [{ key: 'a', group: 'g', label: 'A', kind: 'int', value: 1 }, { key: 'f', group: 'g', label: 'F', kind: 'float', value: 0.1 }], original, fileName: 'x', build: async (v, ch) => { calls++; return new Uint8Array([Number(v.a), ch.size]); } });
    expect(await m.build()).toBe(original);
    m.set('f', 0.1);
    expect(m.dirty()).toEqual([]);
    m.set('a', 5);
    expect(m.dirty().map((f) => f.key)).toEqual(['a']);
    expect([...(await m.build())]).toEqual([5, 1]);
    m.reset();
    expect(m.dirty()).toEqual([]);
    expect(calls).toBe(1);
    expect(() => m.set('nope', 1)).toThrow();
  });
});

describe('таблицы', () => {
  it('поиск и фильтр', () => {
    const t = simpleTable({
      id: 't', title: 'T', columns: [{ key: 'n', title: 'N' }], items: ['apple', 'banana', 'cherry'],
      row: (s) => ({ n: s }), detail: (s) => s.toUpperCase(),
      filters: [{ key: 'len', title: 'len', options: [], value: (s) => String(s.length) }],
    });
    expect(t.query({ text: 'AN', filters: {} })).toEqual([1]);
    expect(t.query({ text: '', filters: { len: '6' } })).toEqual([1, 2]);
    expect(t.detail(2)).toBe('CHERRY');
  });
});

describe('снимки', () => {
  it('разница: добавление, удаление, свойства, данные', async () => {
    const a: SaveSnapshot = { game: 'f', entities: [{ id: 'header', type: 'h', props: { level: 10 } }, { id: 'x', type: 't', props: {}, payload: await sha256(new Uint8Array([1])), payloadSize: 1 }, { id: 'gone', type: 't', props: {} }] };
    const b: SaveSnapshot = { game: 'f', entities: [{ id: 'header', type: 'h', props: { level: 11 } }, { id: 'x', type: 't', props: {}, payload: await sha256(new Uint8Array([2])), payloadSize: 1 }, { id: 'new', type: 't', props: {} }] };
    expect(diffSnapshots(a, b).map(formatOp)).toEqual(['REMOVE gone (t)', 'SET header.level: 10 -> 11', 'DATA x: 1 -> 1 B', 'ADD new (t)']);
    expect(diffSnapshots(a, a)).toEqual([]);
  });
  it('повторяющиеся id сравниваются по номеру вхождения', () => {
    const e = (id: string, v: number) => ({ id, type: 't', props: { v } });
    const a: SaveSnapshot = { game: 'f', entities: [e('x', 1), e('x', 2), e('x', 3)] };
    const b: SaveSnapshot = { game: 'f', entities: [e('x', 1), e('x', 5), e('x', 3)] };
    expect(diffSnapshots(a, b).map(formatOp)).toEqual(['SET x#2.v: 2 -> 5']);
  });
});

describe('реестр', () => {
  const doc = (game: string): SaveDocument => ({ game, format: 'toy', fileName: 'a', fileSize: 1, title: '', summary: [], screenshot: null, notes: [], stats: [], lists: [], tables: [], diagnostics: [], snapshot: async () => ({ game, entities: [] }) });
  // Две игры одного формата: по началу файла не различить (оценка одинаковая), различает open() по второму байту.
  const toy = (id: string, mark: number, extra: Partial<SaveGame> = {}): SaveGame => ({
    id, title: `Игра ${id}`, hint: '', group: 'G', extensions: ['toy'],
    sniff: (h) => (h[0] === 0x54 ? 0.5 : 0),
    open: async (i) => { if (i.bytes[1] !== mark) throw new Error(`не ${id}`); return doc(id); },
    ...extra,
  });
  const a = toy('a', 1, { i18n: { en: { title: 'Game A' }, messages: { 'toy.hello': { ru: 'Привет', en: 'Hello' } } } }), b = toy('b', 2);
  const reg = createRegistry([a, b]);
  it('открывает и определяет игру', async () => {
    expect((await reg.open({ name: 'x', bytes: new Uint8Array([0x54, 1]) })).game).toBe('a');
    expect((await reg.open({ name: 'x', bytes: new Uint8Array([0x54, 2]) })).game).toBe('b');
    expect((await reg.open({ name: 'x', bytes: new Uint8Array([0x54, 2]) }, 'b')).game).toBe('b');
  });
  it('выбранная игра пробуется первой среди равных', () => {
    expect(reg.detect(new Uint8Array([0x54]), 'x', 'b').map((c) => c.game.id)).toEqual(['b', 'a']);
  });
  it('сейв другой игры — GameMismatchError с готовым документом', async () => {
    const e = await reg.open({ name: 'x', bytes: new Uint8Array([0x54, 2]) }, 'a').catch((x) => x);
    expect(e).toBeInstanceOf(GameMismatchError);
    expect(e.detected.id).toBe('b');
    expect(e.doc.game).toBe('b');
  });
  it('ни одна игра не открыла — ошибка первой', async () => {
    await expect(reg.open({ name: 'x', bytes: new Uint8Array([0x54, 9]) })).rejects.toThrow(/не a/);
    await expect(reg.open({ name: 'x', bytes: new Uint8Array([1, 2, 3]) })).rejects.toThrow(/Неизвестный формат/);
  });
  it('тексты игр', () => {
    setLocale('en');
    try {
      expect(gameText(reg.game('a')!).title).toBe('Game A');
      expect(gameText(reg.game('b')!).title).toBe('Игра b');
      expect(tr('toy.hello')).toBe('Hello');
      expect(tr('core.bytes', { n: 5 })).toBe('5 B');
    } finally { setLocale('ru'); }
  });
  it('повтор id — ошибка', () => {
    expect(() => createRegistry([a, toy('a', 3)])).toThrow(/Повтор/);
    expect(createRegistry([a, a]).games).toHaveLength(1);
  });
});
