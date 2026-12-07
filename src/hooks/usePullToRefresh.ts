import { useEffect, useRef, useState } from "react";

const LIMITE = 80; // px puxados para disparar
const MAXIMO = 120; // px máximos de deslocamento visual

/**
 * Gesto de "puxar para baixo" no topo da página (celular).
 * Retorna quanto o usuário puxou (0..MAXIMO) para desenhar o indicador.
 */
export function usePullToRefresh(onRefresh: () => void, ativo: boolean) {
  const [puxado, setPuxado] = useState(0);
  const inicio = useRef<number | null>(null);
  const atual = useRef(0);
  const cb = useRef(onRefresh);
  cb.current = onRefresh;

  useEffect(() => {
    if (!ativo) return;

    const start = (e: TouchEvent) => {
      if (window.scrollY > 0 || e.touches.length !== 1) {
        inicio.current = null;
        return;
      }
      inicio.current = e.touches[0].clientY;
      atual.current = 0;
    };

    const move = (e: TouchEvent) => {
      if (inicio.current == null) return;
      const dy = e.touches[0].clientY - inicio.current;
      if (dy <= 0 || window.scrollY > 0) {
        if (atual.current !== 0) {
          atual.current = 0;
          setPuxado(0);
        }
        return;
      }
      // resistência: quanto mais puxa, menos anda
      const v = Math.min(MAXIMO, dy * 0.5);
      atual.current = v;
      setPuxado(v);
    };

    const end = () => {
      if (inicio.current == null) return;
      const disparar = atual.current >= LIMITE;
      inicio.current = null;
      atual.current = 0;
      setPuxado(0);
      if (disparar) setTimeout(() => cb.current(), 50);
    };

    window.addEventListener("touchstart", start, { passive: true });
    window.addEventListener("touchmove", move, { passive: true });
    window.addEventListener("touchend", end);
    window.addEventListener("touchcancel", end);
    return () => {
      window.removeEventListener("touchstart", start);
      window.removeEventListener("touchmove", move);
      window.removeEventListener("touchend", end);
      window.removeEventListener("touchcancel", end);
    };
  }, [ativo]);

  return { puxado, pronto: puxado >= LIMITE };
}
