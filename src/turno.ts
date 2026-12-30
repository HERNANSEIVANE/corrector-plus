// Una sola IA trabajando por vez: en una compu sin placa de video grande, dos modelos juntos se frenan entre sí.
export type Turn = <T>(run: () => Promise<T>, first?: boolean) => Promise<T>;

/** Cola de a uno. Con `first`, pasa adelante de los que todavía esperan (no corta al que ya empezó). */
export function createTurn(): Turn {
  const waiting: Array<() => void> = [];
  let busy = false;
  const next = () => {
    const go = waiting.shift();
    if (go) go();
    else busy = false;
  };
  return async (run, first = false) => {
    if (busy) await new Promise<void>((go) => (first ? waiting.unshift(go) : waiting.push(go)));
    else busy = true;
    try {
      return await run();
    } finally {
      next();
    }
  };
}
