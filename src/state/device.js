import { uid } from "../lib/ids.js";

export const DEVICE = (() => {
  try {
    let d = localStorage.getItem("ultradien.device");
    if (!d) {
      d = uid();
      localStorage.setItem("ultradien.device", d);
    }
    return d;
  } catch (e) {
    return "?";
  }
})();
