import { MIN } from "../constants.js";
import { state } from "../state/store.js";

/* Son */
export let actx = null;

export function unlockAudio() {
  try {
    if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === "suspended") actx.resume();
  } catch (e) {}
}

export function chime(kind) {
  if (!actx) return;
  const notes = kind === "warm" ? [659.25, 987.77] : kind === "end" ? [523.25, 659.25, 783.99] : [783.99, 659.25, 523.25];
  const t0 = actx.currentTime + 0.05;
  notes.forEach((f, i) => {
    const o = actx.createOscillator(),
      g = actx.createGain();
    o.type = "sine";
    o.frequency.value = f;
    const t = t0 + i * 0.28;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.16, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0008, t + 1.6);
    o.connect(g).connect(actx.destination);
    o.start(t);
    o.stop(t + 1.7);
  });
}

/* Son d'ambiance : bruit brun ou battements binauraux à 40 Hz, générés sur place (fonctionne hors ligne) */
export const ambient = (() => {
  let nodes = null,
    timer = null;
  // Bruit brun bouclable sans couture : on génère un peu plus long, puis on fond la fin dans le début
  // (fondu à puissance constante) pour que le dernier échantillon enchaîne exactement sur le premier.
  let cached = null;
  function brownBuffer() {
    if (cached && cached.sampleRate === actx.sampleRate) return cached;
    const sr = actx.sampleRate,
      len = sr * 30,
      F = sr * 3,
      buf = actx.createBuffer(2, len, sr);
    for (let ch = 0; ch < 2; ch++) {
      const a = new Float32Array(len + F);
      let last = 0,
        mean = 0;
      for (let i = 0; i < len + F; i++) {
        const w = Math.random() * 2 - 1;
        last = (last + 0.02 * w) / 1.02;
        a[i] = last * 3.2;
        mean += a[i];
      }
      mean /= len + F;
      for (let i = 0; i < len + F; i++) a[i] -= mean;
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = a[i];
      for (let i = 0; i < F; i++) {
        const t = i / F;
        d[i] = a[i] * Math.sqrt(t) + a[len + i] * Math.sqrt(1 - t);
      }
    }
    return (cached = buf);
  }
  function start(kind) {
    stop();
    if (!actx || kind === "off") return;
    const vol = (state.settings.ambVol ?? 50) / 100,
      out = actx.createGain();
    out.gain.value = 0;
    out.connect(actx.destination);
    out.gain.linearRampToValueAtTime(vol * 0.5, actx.currentTime + 1.5);
    const srcs = [];
    const noise = actx.createBufferSource();
    noise.buffer = brownBuffer();
    noise.loop = true;
    const ng = actx.createGain();
    ng.gain.value = kind === "brown" ? 1 : 0.25;
    noise.connect(ng).connect(out);
    noise.start();
    srcs.push(noise);
    if (kind === "b40") {
      const merger = actx.createChannelMerger(2),
        tg = actx.createGain();
      tg.gain.value = 0.35;
      [
        [200, 0],
        [240, 1],
      ].forEach(([f, ch]) => {
        const o = actx.createOscillator();
        o.frequency.value = f;
        o.connect(merger, 0, ch);
        o.start();
        srcs.push(o);
      });
      merger.connect(tg).connect(out);
    }
    nodes = { out, srcs };
  }
  function stop() {
    clearTimeout(timer);
    timer = null;
    if (!nodes) return;
    const n = nodes;
    nodes = null;
    try {
      n.out.gain.cancelScheduledValues(actx.currentTime);
      n.out.gain.setTargetAtTime(0, actx.currentTime, 0.3);
      setTimeout(
        () =>
          n.srcs.forEach((s) => {
            try {
              s.stop();
            } catch (e) {}
          }),
        1500,
      );
    } catch (e) {}
  }
  function blockStart() {
    const k = state.settings.ambient || "off";
    if (k === "off") return;
    start(k);
    if (state.settings.ambStop === "5") timer = setTimeout(stop, 5 * MIN);
  }
  return {
    start,
    stop,
    blockStart,
    playing: () => !!nodes,
    setVolume(v) {
      if (nodes) nodes.out.gain.setTargetAtTime((v / 100) * 0.5, actx.currentTime, 0.2);
    },
  };
})();
