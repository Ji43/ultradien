export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

/* Actions — une « série » cumule les blocs enchaînés sans vraie pause ; la défocalisation arrive au plus tard à 90 min de série */
export const touch = (o) => {
  o.upd = Date.now();
  return o;
};
