import { $ } from "../lib/dom.js";
import { read, write } from "../lib/storage.js";

/* Réglage propre à cet appareil. Sans choix explicite, on suit le système : pas de confettis s'il réduit les animations. */
const KEY = "ultradien.confetti";
export const systemReduces = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
export const confettiOn = () => (read(KEY) ? read(KEY) === "on" : !systemReduces());
export const setConfetti = (on) => write(KEY, on ? "on" : "off");

/* Confettis de papier en fin de bloc : petits bouts pastel bordés d'encre, qui jaillissent du cadran et retombent
   en virevoltant (~2 s). */
export function confetti() {
  if (!confettiOn()) return;
  const old = document.getElementById("confetti");
  if (old) old.remove();
  const cv = document.createElement("canvas");
  cv.id = "confetti";
  cv.setAttribute("aria-hidden", "true");
  cv.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:60";
  document.body.appendChild(cv);
  const dpr = Math.min(2, devicePixelRatio || 1),
    W = innerWidth,
    H = innerHeight;
  cv.width = W * dpr;
  cv.height = H * dpr;
  const g = cv.getContext("2d");
  g.scale(dpr, dpr);
  const css = getComputedStyle(document.documentElement),
    v = (n) => css.getPropertyValue(n).trim();
  const inks = ["--lav", "--butter", "--aqua", "--mauve", "--pista", "--sable", "--focus", "--rest"].map(v).filter(Boolean),
    ink = v("--ink") || "#1B1B1B";
  const pil = $("#pillow"),
    r = pil && pil.offsetParent ? pil.getBoundingClientRect() : null;
  const ox = r ? r.left + r.width / 2 : W / 2,
    // page défilée : le cadran est hors de l'écran, on part quand même d'un endroit visible
    oy = Math.min(H * 0.7, Math.max(H * 0.35, r ? r.top + r.height * 0.42 : 0));
  const P = Array.from({ length: W < 600 ? 46 : 70 }, () => {
    const a = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 0.95,
      sp = 6 + Math.random() * 9;
    return {
      x: ox + (Math.random() - 0.5) * 40,
      y: oy,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - 2,
      rot: Math.random() * 6.3,
      vr: (Math.random() - 0.5) * 0.35,
      flip: Math.random() * 6.3,
      vf: 0.12 + Math.random() * 0.18,
      c: inks[Math.floor(Math.random() * inks.length)],
      k: Math.random() < 0.5 ? "rect" : Math.random() < 0.6 ? "strip" : "dot",
      w: 7 + Math.random() * 5,
      h: 4 + Math.random() * 3,
    };
  });
  const t0 = performance.now(),
    LIFE = 2300;
  (function frame(now) {
    const t = now - t0;
    g.clearRect(0, 0, W, H);
    const fade = t > LIFE - 500 ? Math.max(0, (LIFE - t) / 500) : 1;
    g.globalAlpha = fade;
    g.lineWidth = 1.4;
    g.strokeStyle = ink;
    for (const p of P) {
      p.vx *= 0.985;
      p.vy = p.vy * 0.985 + 0.32;
      p.x += p.vx + Math.sin(p.flip) * 0.6;
      p.y += p.vy;
      p.rot += p.vr;
      p.flip += p.vf;
      g.save();
      g.translate(p.x, p.y);
      g.rotate(p.rot);
      g.scale(1, Math.cos(p.flip)); // le papier se retourne en tombant
      g.fillStyle = p.c;
      g.beginPath();
      if (p.k === "dot") g.arc(0, 0, p.h * 0.8, 0, 6.283);
      else if (p.k === "strip") g.rect(-p.w * 0.7, -1.6, p.w * 1.4, 3.2);
      else g.rect(-p.w / 2, -p.h / 2, p.w, p.h);
      g.fill();
      g.stroke();
      g.restore();
    }
    if (t < LIFE) requestAnimationFrame(frame);
    else cv.remove();
  })(t0);
}
