"use client";

import { useEffect, useRef, useState } from "react";

export type GrupoIndice = { grupo: string; entradas: [string, string][] };

/**
 * Índice de la documentación que marca la sección en la que está el lector.
 * La sección activa es la última cuyo título ya pasó la franja superior de la ventana.
 */
export default function IndiceDocs({ grupos, movil = false }: { grupos: GrupoIndice[]; movil?: boolean }) {
  const ids = grupos.flatMap((g) => g.entradas.map(([id]) => id));
  const [activa, setActiva] = useState<string>(ids[0]);
  const nav = useRef<HTMLElement>(null);

  // El índice de escritorio tiene su propio scroll: al cambiar de sección, se mueve solo él (nunca la página)
  // para que la entrada activa quede a la vista, con una de contexto por encima.
  useEffect(() => {
    if (movil) return;
    const caja = nav.current?.parentElement;
    const enlace = nav.current?.querySelector<HTMLElement>('[aria-current="location"]');
    if (!caja || !enlace || caja.scrollHeight <= caja.clientHeight) return;
    // El aside es `relative`, así que offsetTop ya se mide desde su borde superior.
    const arriba = enlace.offsetTop;
    const margen = caja.clientHeight * 0.25;
    if (arriba < caja.scrollTop + margen || arriba + enlace.offsetHeight > caja.scrollTop + caja.clientHeight - margen) {
      caja.scrollTo({ top: arriba - caja.clientHeight / 3, behavior: "smooth" });
    }
  }, [activa, movil]);

  useEffect(() => {
    const secciones = ids.map((id) => document.getElementById(id)).filter((e): e is HTMLElement => !!e);
    let marco = 0;
    const calcular = () => {
      marco = 0;
      const limite = window.innerHeight * 0.3;
      let actual = secciones[0]?.id;
      for (const seccion of secciones) {
        if (seccion.getBoundingClientRect().top - limite <= 0) actual = seccion.id;
        else break;
      }
      // Al llegar al final de la página, la última sección queda activa aunque sea corta.
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
        actual = secciones[secciones.length - 1]?.id ?? actual;
      }
      if (actual) setActiva(actual);
    };
    const programar = () => {
      if (!marco) marco = window.requestAnimationFrame(calcular);
    };
    calcular();
    window.addEventListener("scroll", programar, { passive: true });
    window.addEventListener("resize", programar);
    window.addEventListener("hashchange", programar);
    return () => {
      window.removeEventListener("scroll", programar);
      window.removeEventListener("resize", programar);
      window.removeEventListener("hashchange", programar);
      if (marco) window.cancelAnimationFrame(marco);
    };
    // Los ids vienen de una constante del servidor: no cambian entre renders.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <nav ref={nav} aria-label={movil ? "Índice de documentación móvil" : "Índice de documentación"} className={movil ? "px-4 pb-2" : ""}>
      {grupos.map((g) => {
        const grupoActivo = g.entradas.some(([id]) => id === activa);
        return (
          <div key={g.grupo} className="mb-5 last:mb-0">
            <p className={`etiqueta mb-2 text-[0.8125rem] transition-colors ${grupoActivo ? "text-tinta" : "text-humo"}`}>{g.grupo}</p>
            <ul className="flex flex-col">
              {g.entradas.map(([id, texto]) => {
                const esActiva = id === activa;
                return (
                  <li key={id}>
                    <a
                      href={`#${id}`}
                      aria-current={esActiva ? "location" : undefined}
                      onClick={() => setActiva(id)}
                      className={`block border-l-4 py-1.5 pl-3 text-cuerpo-sm transition-colors duration-150 ${
                        esActiva
                          ? "border-celeste bg-papel-2 font-bold text-tinta"
                          : "border-papel-2 text-humo hover:border-humo hover:text-tinta"
                      }`}
                    >
                      {texto}
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </nav>
  );
}
