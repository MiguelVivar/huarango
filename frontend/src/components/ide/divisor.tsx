"use client";

import { useRef, useState } from "react";

type Props = {
  /** "vertical" separa columnas (se arrastra en X); "horizontal" separa filas (se arrastra en Y). */
  orientacion: "vertical" | "horizontal";
  valor: number;
  minimo: number;
  maximo: number;
  /** +1 si al arrastrar hacia la derecha/abajo el panel crece; -1 si encoge (panel a la derecha o abajo). */
  sentido: 1 | -1;
  alCambiar: (valor: number) => void;
  alRestaurar: () => void;
  etiqueta: string;
};

const PASO = 16;

/** Borde de 1 px entre zonas del IDE que se ensancha a 4 px amarillo al pasar o al enfocarlo, como un sash de VS Code. */
export default function Divisor({ orientacion, valor, minimo, maximo, sentido, alCambiar, alRestaurar, etiqueta }: Props) {
  const [arrastrando, setArrastrando] = useState(false);
  const inicio = useRef({ puntero: 0, valor: 0 });
  const vertical = orientacion === "vertical";
  const limitar = (v: number) => Math.round(Math.min(maximo, Math.max(minimo, v)));

  return (
    <div
      role="separator"
      aria-orientation={vertical ? "vertical" : "horizontal"}
      aria-label={etiqueta}
      aria-valuemin={minimo}
      aria-valuemax={maximo}
      aria-valuenow={Math.round(valor)}
      tabIndex={0}
      title="Arrastra para cambiar el tamaño · doble clic para restaurar"
      onPointerDown={(e) => {
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        inicio.current = { puntero: vertical ? e.clientX : e.clientY, valor };
        setArrastrando(true);
      }}
      onPointerMove={(e) => {
        if (!arrastrando) return;
        const delta = (vertical ? e.clientX : e.clientY) - inicio.current.puntero;
        alCambiar(limitar(inicio.current.valor + delta * sentido));
      }}
      onPointerUp={() => setArrastrando(false)}
      onPointerCancel={() => setArrastrando(false)}
      onDoubleClick={alRestaurar}
      onKeyDown={(e) => {
        const paso = e.shiftKey ? PASO * 4 : PASO;
        const crecer = vertical ? (e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0) : e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
        if (crecer === 0) return;
        e.preventDefault();
        alCambiar(limitar(valor + crecer * paso * sentido));
      }}
      className={`group relative z-20 shrink-0 touch-none outline-none ${vertical ? "-mx-[3px] w-[7px] cursor-col-resize" : "-my-[3px] h-[7px] cursor-row-resize"}`}
    >
      <span
        aria-hidden
        className={`absolute transition-[background-color,width,height] delay-75 duration-150 group-hover:bg-amarillo group-focus-visible:bg-amarillo ${
          vertical ? "inset-y-0 left-[3px] w-px group-hover:left-[1.5px] group-hover:w-1 group-focus-visible:left-[1.5px] group-focus-visible:w-1" : "inset-x-0 top-[3px] h-px group-hover:top-[1.5px] group-hover:h-1 group-focus-visible:top-[1.5px] group-focus-visible:h-1"
        } ${arrastrando ? (vertical ? "left-[1.5px] w-1 bg-amarillo" : "top-[1.5px] h-1 bg-amarillo") : "bg-tinta-3"}`}
      />
    </div>
  );
}
