/**
 * The registry of game modules: detection by file head and opening.
 *
 * @module
 */
// Реестр подключённых игр: определение игры по содержимому файла, открытие с проверкой выбранной игры.
import { gameText, registerGameTexts, tr } from './i18n';
import type { SaveGame } from './plugin';
import type { SaveDocument, SaveInput } from './model';

/** Файл открыт, но он от другой игры, чем выбрана. Документ уже разобран — его можно показать после переключения. */
export class GameMismatchError extends Error {
  constructor(readonly detected: SaveGame, readonly expected: SaveGame, readonly doc: SaveDocument) {
    super(tr('core.mismatch', { detected: gameText(detected).title, expected: gameText(expected).title }));
    this.name = 'GameMismatchError';
  }
}

export interface Registry {
  readonly games: readonly SaveGame[];
  game(id: string): SaveGame | undefined;
  /** Игры, которые могут открыть файл, по убыванию уверенности (выбранная — первой среди равных). */
  detect(head: Uint8Array, name: string, preferId?: string | null): { game: SaveGame; score: number }[];
  /** Открыть сохранение. С gameId проверяет, что файл от этой игры (иначе GameMismatchError). */
  open(input: SaveInput, gameId?: string | null): Promise<SaveDocument>;
}

export function createRegistry(games: readonly SaveGame[]): Registry {
  const list: SaveGame[] = [];
  for (const g of games) {
    const prev = list.find((x) => x.id === g.id);
    if (prev && prev !== g) throw new Error(`Повтор id игры: ${g.id}`);
    if (!prev) list.push(g);
  }
  list.forEach(registerGameTexts);
  const game = (id: string) => list.find((g) => g.id === id);
  const detect = (head: Uint8Array, name: string, preferId?: string | null) =>
    list
      .map((g) => ({ game: g, score: g.sniff(head, name) }))
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score || Number(b.game.id === preferId) - Number(a.game.id === preferId));
  return {
    games: list, game, detect,
    async open(input, gameId) {
      const expected = gameId ? game(gameId) ?? null : null;
      const cands = detect(input.bytes.subarray(0, 256), input.name, gameId);
      if (!cands.length) {
        const sig = new TextDecoder('latin1').decode(input.bytes.subarray(0, 16)).replace(/[^\x20-\x7e]/g, '.');
        throw new Error(tr('core.unknownFormat', { sig }));
      }
      let err: unknown;
      for (const { game: g } of cands) {
        let doc: SaveDocument;
        try { doc = await g.open(input); } catch (e) { err ??= e; continue; }
        doc.game = g.id;
        if (expected && expected !== g) throw new GameMismatchError(g, expected, doc);
        return doc;
      }
      throw err;
    },
  };
}
