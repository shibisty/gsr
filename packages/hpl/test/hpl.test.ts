import { describe, expect, it } from 'vitest';
import { amnesiaSave, hplBytes, hplXml, penumbraSave } from '@gsrjs/test-utils';
import { HplEditor, HplType, hplCrc, hplSniff, latin1Bytes, parseHplSave, parseLang, decodeWString, encodeValue } from '@gsrjs/hpl';

describe('HPL serialization', () => {
  it('parses the class tree', () => {
    const s = parseHplSave(hplBytes(penumbraSave()));
    expect(s.root).toBe('SaveGame');
    expect(s.top.type).toBe('cSavedGame');
    const p = s.top.child('mPlayer')!;
    expect(p.num('mfHealth')).toBe(75.5);
    expect(p.vec('mvPosition')).toEqual([12.5, 1.75, -3]);
    const items = s.top.child('mInventory')!.items('mlstItems');
    expect(items.map((i) => i.wstr('msGameName'))).toEqual(['Flashlight', 'Battery', 'Glowstick']);
    expect(items[1]!.wstr('msDescription')).toBe('Energy & power.');
    expect(s.top.items('mlstWorlds')[1]!.items('mlstEntities')[0]!.type).toBe('cGameSwingDoor_SaveData');
    expect(p.child('mfHealth')!.path()).toBe('mPlayer/mfHealth');
  });
  it('edits values byte-exactly', async () => {
    const bytes = hplBytes(penumbraSave());
    const s = parseHplSave(bytes);
    expect(await new HplEditor(s).build()).toEqual(bytes);
    const ed = new HplEditor(s);
    ed.set(s.top.child('mPlayer')!.child('mfHealth')!, 100);
    ed.set(s.top.child('msOnRadioEndCallback')!, 'a<b"c');
    const out = new TextDecoder().decode(await ed.build());
    expect(out).toBe(hplXml(penumbraSave()).replace('val="75.500000"', 'val="100.000000"').replace('name="msOnRadioEndCallback" val=""', 'name="msOnRadioEndCallback" val="a&lt;b&quot;c"'));
    const s2 = parseHplSave(new TextEncoder().encode(out));
    expect(s2.top.str('msOnRadioEndCallback')).toBe('a<b"c');
  });
  it('appends and removes list items, matching a save printed with them', async () => {
    const base = penumbraSave();
    const s = parseHplSave(hplBytes(base));
    const items = s.top.child('mInventory')!.child('mlstItems')!;
    const ed = new HplEditor(s);
    ed.remove(items.children[1]!);
    ed.append(items, { class: 'cInventoryItem_GlobalSave', kids: [{ var: 'msName', type: HplType.String, val: 'key_1' }, { var: 'mlCount', type: HplType.Int32, val: 2 }] });
    const s2 = parseHplSave(await ed.build());
    const it2 = s2.top.child('mInventory')!.items('mlstItems');
    expect(it2).toHaveLength(3);
    expect(it2[2]!.str('msName')).toBe('key_1');
    expect(it2[2]!.int('mlCount')).toBe(2);
    expect(it2[1]!.wstr('msGameName')).toBe('Glowstick');
    // в пустой набор (<container … />)
    const s3 = parseHplSave(await ed.build());
    const empty = [...s3.top.walk()].find((n) => n.tag === 'container' && n.selfClosing)!;
    const ed3 = new HplEditor(s3);
    ed3.append(empty, { item: 7, type: HplType.Int32 });
    const s4 = parseHplSave(await ed3.build());
    const again = [...s4.top.walk()].find((n) => n.path() === empty.path())!;
    expect(again.children.map((c) => c.raw)).toEqual(['7']);
    expect(again.selfClosing).toBe(false);
  });
  it('reads and writes the compressed HPL2 form', async () => {
    const xml = hplBytes(amnesiaSave());
    const z = new Uint8Array(await new Response(new Blob([new Uint8Array([...xml, 0])]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());
    const packed = new Uint8Array(4 + z.length); packed.set(z, 4);
    new DataView(packed.buffer).setUint32(0, hplCrc(packed.subarray(4)), true);
    expect(hplSniff(packed)).toBe('packed');
    const s = parseHplSave(packed);
    expect(s.compressed).toBe(true);
    expect(s.crcOk).toBe(true);
    expect(s.top.child('mPlayer')!.num('mfLampOil')).toBe(37.5);
    const ed = new HplEditor(s);
    ed.set(s.top.child('mPlayer')!.child('mfLampOil')!, 99);
    const again = parseHplSave(await ed.build());
    expect(again.crcOk).toBe(true);
    expect(again.top.child('mPlayer')!.num('mfLampOil')).toBe(99);
  });
  it('CRC matches the engine table algorithm', () => {
    expect(hplCrc(new Uint8Array(0))).toBe(0);
    expect(hplCrc(latin1Bytes('\x01'))).toBe(0x12ad11a1);
  });
  it('values and lang files', () => {
    expect(decodeWString('1055 1088 1080 ')).toBe('При');
    expect(encodeValue(3, 1 / 3)).toBe('0.333333');
    expect(encodeValue(1, true)).toBe('true');
    const l = parseLang('<LANGUAGE><CATEGORY Name="Inventory"><Entry Name="A">[u1050][u1083]ю[br]ч</Entry><Entry Name="B"></Entry></CATEGORY><CATEGORY Name="X"><Entry Name="C">c</Entry></CATEGORY></LANGUAGE>', ['Inventory']);
    expect(l).toEqual({ Inventory: { A: 'Клю\nч', B: '' } });
  });
});
