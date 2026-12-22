import { MIN, SERIES_MAX } from "../constants.js";

export const pauseMinutes = (total) => (total < 20 * MIN ? 5 : Math.min(30, Math.max(10, Math.round(total / MIN / 3))));

export const canChain = (r) => r && r.ms < 20 * MIN && r.total < (SERIES_MAX - 5) * MIN;

/* Mode léger : chrono libre, pause = 1/4 du temps travaillé (ratio des pauses systématiques de Biwer et al., 2023) */
export const flowBreak = (ms) => Math.min(30, Math.max(2, Math.round(ms / MIN / 4)));

/* Bloc profond (ou son bilan) qui a dépassé sa durée choisie d'au moins une minute */
export const overtime = (r) => !!r.cap && r.ms - r.cap * MIN >= MIN;
