import { describe, expect, it } from "vitest";
import { canonical, mergeById, mergeNoteItems, mergeSessions, uniteDeleted } from "../../src/lib/merge.js";

describe("fusion sans perte", () => {
  it("garde la modification la plus récente, dans les deux sens", () => {
    const old = { id: "a", name: "ancien", upd: 1 },
      recent = { id: "a", name: "récent", upd: 2 };
    expect(mergeById([old], [recent])).toEqual([recent]);
    expect(mergeById([recent], [old])).toEqual([recent]);
  });
  it("à égalité, garde la version locale", () => {
    expect(mergeById([{ id: "a", v: "ici", upd: 1 }], [{ id: "a", v: "là", upd: 1 }])).toEqual([{ id: "a", v: "ici", upd: 1 }]);
  });
  it("réunit les blocs par ordre de date, sans doublon, et ignore les blocs vides", () => {
    const a = { id: "a", start: 1, ms: 5 },
      b = { id: "b", start: 2, ms: 5 };
    expect(mergeSessions([b], [a, b, { id: "vide", start: 0, ms: 0 }, null])).toEqual({ list: [a, b], changed: true });
    expect(mergeSessions([a, b], [b]).changed).toBe(false);
  });
  it("une note supprimée ne revient pas", () => {
    const deleted = { id: "n", del: true, upd: 5 };
    expect(mergeNoteItems([deleted], [{ id: "n", text: "vieille", upd: 1 }]).list).toEqual([deleted]);
  });
  it("réunit les suppressions", () => {
    expect(uniteDeleted({ t: ["1"], p: [], s: ["x"] }, { t: ["1", "2"] })).toEqual({ t: ["1", "2"], p: [], s: ["x"] });
    expect(uniteDeleted(undefined, undefined)).toEqual({ t: [], p: [], s: [] });
  });
  it("compare sans tenir compte de l'ordre des clés", () => {
    expect(canonical({ b: 1, a: [{ d: 1, c: undefined }] })).toBe(canonical({ a: [{ d: 1 }], b: 1 }));
  });
});
