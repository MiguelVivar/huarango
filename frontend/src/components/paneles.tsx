"use client";

import { Children, useCallback, useEffect, useRef, useState, type ReactNode } from "react";

import { guardarLocal, leerLocal } from "@/lib/ejecucion";

type Props = {
  /** Clave en localStorage para recordar los tamaños de este grupo. */
  id: string;
  /** Tamaños iniciales en porcentaje; deben sumar 100. */
  iniciales: number[];
  /** Tamaño mínimo de cada panel en píxeles. */
  minimos: number[];
  /** Por debajo de este ancho los paneles se apilan y no se redimensionan. */
  apilarDebajoDe?: number;
  className?: string;
  children: ReactNode;
};

const PASO_TECLADO = 2;

function leerTamanos(id: string, iniciales: number[]) {
  const guardados = leerLocal(`huarango:paneles:${id}`);
  if (!guardados) return iniciales;
  try {
    const valores = JSON.parse(guardados);
    if (
      Array.isArray(valores) &&
      valores.length === iniciales.length &&
      valores.every((v) => typeof v === "number" && v > 0) &&
      Math.abs(valores.reduce((a, b) => a + b, 0) - 100) < 0.5
    ) {
      return valores as number[];
    }
  } catch {}
  return iniciales;
}

/**
 * Paneles horizontales redimensionables con arrastre, teclado (flechas, Inicio/Fin) y doble clic para restaurar.
 * Los tamaños se guardan por grupo en este navegador.
 */
export default function Paneles({ id, iniciales, minimos, apilarDebajoDe = 1024, className = "", children }: Props) {
  const hijos = Children.toArray(children);
  const contenedor = useRef<HTMLDivElement>(null);
  const [tamanos, setTamanos] = useState(() => leerTamanos(id, iniciales));
  const [apilado, setApilado] = useState(() => window.innerWidth < apilarDebajoDe);
  const [arrastrando, setArrastrando] = useState<number | null>(null);

  useEffect(() => {
    const consulta = window.matchMedia(`(max-width: ${apilarDebajoDe - 1}px)`);
    const actualizar = () => setApilado(consulta.matches);
    actualizar();
    consulta.addEventListener("change", actualizar);
    return () => consulta.removeEventListener("change", actualizar);
  }, [apilarDebajoDe]);

  const ajustar = useCallback(
    (divisor: number, deltaPorcentaje: number) => {
      setTamanos((actuales) => {
        const ancho = contenedor.current?.getBoundingClientRect().width ?? 1;
        const minA = (minimos[divisor] / ancho) * 100;
        const minB = (minimos[divisor + 1] / ancho) * 100;
        const par = actuales[divisor] + actuales[divisor + 1];
        const a = Math.min(Math.max(actuales[divisor] + deltaPorcentaje, minA), par - minB);
        const nuevos = [...actuales];
        nuevos[divisor] = a;
        nuevos[divisor + 1] = par - a;
        return nuevos;
      });
    },
    [minimos],
  );

  useEffect(() => {
    guardarLocal(`huarango:paneles:${id}`, JSON.stringify(tamanos));
  }, [id, tamanos]);

  const empezarArrastre = (divisor: number) => (evento: React.PointerEvent<HTMLDivElement>) => {
    evento.preventDefault();
    const objetivo = evento.currentTarget;
    objetivo.setPointerCapture(evento.pointerId);
    setArrastrando(divisor);
    let ultimo = evento.clientX;
    const mover = (e: PointerEvent) => {
      const ancho = contenedor.current?.getBoundingClientRect().width ?? 1;
      ajustar(divisor, ((e.clientX - ultimo) / ancho) * 100);
      ultimo = e.clientX;
    };
    const soltar = () => {
      setArrastrando(null);
      objetivo.removeEventListener("pointermove", mover);
      objetivo.removeEventListener("pointerup", soltar);
      objetivo.removeEventListener("pointercancel", soltar);
    };
    objetivo.addEventListener("pointermove", mover);
    objetivo.addEventListener("pointerup", soltar);
    objetivo.addEventListener("pointercancel", soltar);
  };

  const teclado = (divisor: number) => (evento: React.KeyboardEvent<HTMLDivElement>) => {
    const paso = evento.shiftKey ? PASO_TECLADO * 5 : PASO_TECLADO;
    if (evento.key === "ArrowLeft") ajustar(divisor, -paso);
    else if (evento.key === "ArrowRight") ajustar(divisor, paso);
    else if (evento.key === "Home") ajustar(divisor, -100);
    else if (evento.key === "End") ajustar(divisor, 100);
    else return;
    evento.preventDefault();
  };

  const restaurar = (divisor: number) => () => {
    setTamanos((actuales) => {
      const nuevos = [...actuales];
      const par = actuales[divisor] + actuales[divisor + 1];
      const proporcion = iniciales[divisor] / (iniciales[divisor] + iniciales[divisor + 1]);
      nuevos[divisor] = par * proporcion;
      nuevos[divisor + 1] = par - nuevos[divisor];
      return nuevos;
    });
  };

  if (apilado) {
    return <div className={`grid min-h-0 grid-cols-[minmax(0,1fr)] ${className}`}>{hijos}</div>;
  }

  return (
    <div
      ref={contenedor}
      className={`flex min-h-0 min-w-0 ${arrastrando !== null ? "cursor-col-resize select-none" : ""} ${className}`}
    >
      {hijos.map((hijo, i) => (
        <div key={i} className="contents">
          <div className="flex min-h-0 min-w-0 flex-col" style={{ flexBasis: `${tamanos[i]}%`, flexGrow: 0, flexShrink: 0 }}>
            {hijo}
          </div>
          {i < hijos.length - 1 && (
            <div
              role="separator"
              aria-orientation="vertical"
              aria-label="Cambiar el ancho de los paneles"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(tamanos[i])}
              tabIndex={0}
              title="Arrastra para cambiar el ancho · doble clic para restaurar"
              onPointerDown={empezarArrastre(i)}
              onKeyDown={teclado(i)}
              onDoubleClick={restaurar(i)}
              className={`group relative z-10 -mx-1 w-2 shrink-0 cursor-col-resize touch-none outline-none ${
                arrastrando === i ? "bg-amarillo/0" : ""
              }`}
            >
              <span
                aria-hidden
                className={`absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 transition-colors duration-150 group-hover:w-1 group-hover:bg-amarillo group-focus-visible:w-1 group-focus-visible:bg-amarillo ${
                  arrastrando === i ? "w-1 bg-amarillo" : "bg-tinta-3"
                }`}
              />
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
