import { describe, expect, it } from "vitest";
import { MIN } from "../../src/constants.js";
import { canChain, flowBreak, pauseMinutes } from "../../src/domain/rhythm.js";
import { dayKey, formatClock, formatDuration, keyDate, monthKey } from "../../src/lib/time.js";

describe("rythme", () => {
  it("la pause suit l'effort, entre 5 et 30 min", () => {
    expect([10, 20, 30, 60, 90, 200].map((m) => pauseMinutes(m * MIN))).toEqual([5, 10, 10, 20, 30, 30]);
  });
  it("en léger, la pause vaut un quart du temps", () => {
    expect([1, 40, 300].map((m) => flowBreak(m * MIN))).toEqual([2, 10, 30]);
  });
  it("on n'enchaîne qu'après un bloc court, tant que la série tient en 90 min", () => {
    expect(canChain({ ms: 10 * MIN, total: 30 * MIN })).toBe(true);
    expect(canChain({ ms: 30 * MIN, total: 30 * MIN })).toBe(false);
    expect(canChain({ ms: 10 * MIN, total: 88 * MIN })).toBe(false);
  });
});

describe("temps", () => {
  it("met en forme durées et chrono", () => {
    expect([5, 60, 65].map((m) => formatDuration(m * MIN))).toEqual(["5 min", "1 h", "1 h 05"]);
    expect(formatClock(125 * 1000)).toBe("2:05");
  });
  it("clés de jour et de mois en heure locale", () => {
    const t = +new Date(2026, 0, 3, 0, 5);
    expect(dayKey(t)).toBe("2026-01-03");
    expect(monthKey(t)).toBe("log-2026-01");
    expect(dayKey(+keyDate("2026-01-03"))).toBe("2026-01-03");
  });
});
