// Junta las llamadas seguidas en una por cuadro de pantalla: la primera corre en el momento y las que
// lleguen antes del próximo cuadro se resumen en una sola al final. Para lo que mide o repinta al escribir
// o al desplazar la página (medir obliga al navegador a recalcular todo).
export function porCuadro(win: Window | null | undefined, fn: () => void): { (): void; cancel(): void } {
  let waiting = false;
  let again = false;
  let id = 0;
  const raf = win && typeof win.requestAnimationFrame === 'function' ? win.requestAnimationFrame.bind(win) : null;
  const run = () => {
    if (!raf) return fn();
    if (waiting) {
      again = true;
      return;
    }
    waiting = true;
    fn();
    id = raf(() => {
      waiting = false;
      if (again) {
        again = false;
        run();
      }
    });
  };
  run.cancel = () => {
    if (id && win?.cancelAnimationFrame) win.cancelAnimationFrame(id);
    waiting = false;
    again = false;
  };
  return run;
}
