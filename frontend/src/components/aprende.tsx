"use client";

import dynamic from "next/dynamic";
import { useCallback, useState } from "react";

import BotonEjecutar from "@/components/boton-ejecutar";
import Paneles from "@/components/paneles";
import Resultados from "@/components/resultados";
import { PASOS, type Paso } from "@/lib/contenido";
import { borrarLocal, guardarLocal, leerLocal, useEjecucion } from "@/lib/ejecucion";
import { FONDO, TEXTO } from "@/lib/tintas";

const EditorCodigo = dynamic(() => import("@/components/editor-codigo"), { ssr: false });

const CLAVE = "huarango:aprende:";

function leerCumplidos() {
  return new Set((leerLocal(CLAVE + "cumplidos") ?? "").split(",").filter(Boolean));
}

function pasoGuardado() {
  return PASOS.find((p) => p.id === leerLocal(CLAVE + "paso")) ?? PASOS[0];
}

export default function Aprende() {
  const [paso, setPaso] = useState<Paso>(pasoGuardado);
  const [codigo, setCodigo] = useState(() => leerLocal(CLAVE + paso.id) ?? paso.codigo);
  const [cumplidos, setCumplidos] = useState(leerCumplidos);
  const [logro, setLogro] = useState<string | null>(null);
  const { respuesta, errorConexion, ejecutando, correr, limpiar } = useEjecucion();
  const indice = PASOS.findIndex((p) => p.id === paso.id);
  const siguiente = PASOS[indice + 1];

  const elegir = (nuevo: Paso) => {
    setPaso(nuevo);
    setCodigo(leerLocal(CLAVE + nuevo.id) ?? nuevo.codigo);
    setLogro(null);
    limpiar();
    guardarLocal(CLAVE + "paso", nuevo.id);
  };

  const cambiar = (valor: string) => {
    setCodigo(valor);
    guardarLocal(CLAVE + paso.id, valor);
    limpiar();
    setLogro(null);
  };

  const ejecutarActual = useCallback(async () => {
    setLogro(null);
    const resultado = await correr(codigo);
    if (resultado?.exito && paso.cumplido(resultado.salida)) {
      setCumplidos((anteriores) => {
        const nuevos = new Set(anteriores).add(paso.id);
        guardarLocal(CLAVE + "cumplidos", [...nuevos].join(","));
        return nuevos;
      });
      setLogro(
        paso.id === "hola"
          ? "¡Lo lograste! Cambiaste el programa y la salida cambió."
          : siguiente
            ? `Acto superado. Sigue con: ${siguiente.titulo}.`
            : "Completaste los cuatro actos. Ya puedes escribir el programa del integrador.",
      );
    }
  }, [codigo, correr, paso, siguiente]);

  const restaurar = () => {
    cambiar(paso.codigo);
  };

  const borrarAprendizaje = () => {
    if (!window.confirm("¿Borrar el progreso y los borradores de los cuatro actos en este navegador?")) return;
    PASOS.forEach((p) => borrarLocal(CLAVE + p.id));
    borrarLocal(CLAVE + "cumplidos");
    borrarLocal(CLAVE + "paso");
    setCumplidos(new Set());
    setPaso(PASOS[0]);
    setCodigo(PASOS[0].codigo);
    setLogro(null);
    limpiar();
  };

  return (
    <Paneles id="aprende" iniciales={[24, 44, 32]} minimos={[300, 340, 300]} className="flex-1">
      <aside className="h-full min-h-0 overflow-y-auto bg-papel text-tinta">
        <nav aria-label="Actos" className="grid grid-cols-4 border-b-2 border-tinta">
          {PASOS.map((p, i) => {
            const activo = p.id === paso.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => elegir(p)}
                aria-current={activo ? "step" : undefined}
                aria-label={`${p.acto}: ${p.titulo}${cumplidos.has(p.id) ? " (completado)" : ""}`}
                className={`relative flex h-16 items-center justify-center border-r-2 border-tinta last:border-r-0 transition-colors ${
                  activo ? FONDO[p.tinta] : "bg-papel hover:bg-papel-2"
                }`}
              >
                <span className="letra-cartel text-[2rem] leading-none text-tinta">{i + 1}</span>
                {cumplidos.has(p.id) && (
                  <span aria-hidden className="absolute right-1.5 top-1 text-[0.875rem] font-bold text-tinta">
                    ✓
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="px-6 py-5 lg:py-7">
          <p className={`etiqueta text-[0.8125rem] ${paso.tinta === "amarillo" ? "text-humo" : TEXTO[paso.tinta]}`}>
            {paso.acto} de cuatro
          </p>
          <h1 className="letra-cartel mt-2 text-[2.75rem] leading-[0.9] text-tinta">{paso.titulo}</h1>
          <ul className="mt-4 flex flex-col gap-2 text-cuerpo text-tinta lg:mt-5 lg:gap-3">
            {paso.explicacion.map((linea) => (
              <li key={linea} className="flex gap-3">
                <span aria-hidden className={`mt-2.5 size-2 shrink-0 ${FONDO[paso.tinta]} outline-2 outline-tinta`} />
                {linea}
              </li>
            ))}
          </ul>
          <div className="mt-5 border-2 border-tinta lg:mt-7">
            <p className={`etiqueta px-4 py-2 text-tinta ${FONDO[paso.tinta]}`}>Tu reto</p>
            <p className="px-4 py-3 text-cuerpo text-tinta">{paso.reto}</p>
          </div>
          <div className="mt-5 flex flex-wrap gap-3 lg:mt-7">
            {siguiente && (
              <button
                type="button"
                onClick={() => elegir(siguiente)}
                className="etiqueta bg-tinta px-5 py-3 text-papel transition-colors hover:bg-fucsia hover:text-tinta"
              >
                Siguiente acto →
              </button>
            )}
            <button
              type="button"
              onClick={restaurar}
              className="etiqueta border-2 border-tinta px-5 py-3 text-tinta transition-colors hover:bg-papel-2"
            >
              Restaurar código
            </button>
          </div>
          <div className="mt-7 hidden lg:block">
            <p className="text-cuerpo-sm text-humo">Los ejercicios y el progreso se guardan solo en este navegador.</p>
            <button type="button" onClick={borrarAprendizaje} className="mt-2 text-cuerpo-sm text-humo underline decoration-2 underline-offset-4 hover:text-tinta">
              Borrar progreso y borradores de Aprende
            </button>
          </div>
        </div>
      </aside>

      <div className="flex h-[60dvh] min-h-[380px] flex-col bg-tinta-2 lg:h-full lg:min-h-0">
        <div className="flex items-center justify-between gap-3 border-b-2 border-tinta-3 bg-tinta px-4 py-2.5">
          <span className="truncate font-codigo text-cuerpo-sm text-humo-claro">{paso.id}.hua</span>
          <BotonEjecutar alPulsar={ejecutarActual} ejecutando={ejecutando} />
        </div>
        <div className="min-h-0 flex-1">
          <EditorCodigo
            key={paso.id}
            valor={codigo}
            diagnosticos={respuesta?.diagnosticos ?? []}
            alCambiar={cambiar}
            alEjecutar={ejecutarActual}
            enfocar={window.matchMedia("(min-width: 1024px)").matches}
          />
        </div>
      </div>

      <div className="flex min-h-[420px] flex-col border-t-2 border-tinta-3 lg:h-full lg:min-h-0 lg:border-t-0">
        <Resultados
          respuesta={respuesta}
          errorConexion={errorConexion}
          ejecutando={ejecutando}
          mensajeLogro={logro}
          archivo={`${paso.id}.hua`}
        />
        <div className="bg-papel px-6 py-5 text-humo lg:hidden">
          <p className="text-cuerpo-sm">Los ejercicios y el progreso se guardan solo en este navegador.</p>
          <button type="button" onClick={borrarAprendizaje} className="mt-2 text-cuerpo-sm underline decoration-2 underline-offset-4 hover:text-tinta">
            Borrar progreso y borradores de Aprende
          </button>
        </div>
      </div>
    </Paneles>
  );
}
