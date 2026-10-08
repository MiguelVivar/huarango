"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import { ejecutar, formatearValor, type Respuesta } from "@/lib/api";
import { FONDO, TEXTO, tintaDeToken } from "@/lib/tintas";
import type { Tinta } from "@/lib/contenido";

type Notas = { nota1: string; nota2: string; parcial: string; final: string };

const INICIALES: Notas = { nota1: "15", nota2: "14", parcial: "16", final: "17" };

function programa(n: Notas) {
  return `INICIO
continuar = 1;
MIENTRAS (continuar == 1) {
    nota1 = ${n.nota1};
    nota2 = ${n.nota2};
    parcial = ${n.parcial};
    final = ${n.final};
    promedio = (nota1 + nota2 + parcial + final) / 4;
    SI (promedio >= 11) {
        imprimir("APROBADO");
    }
    SINO {
        imprimir("DESAPROBADO");
    }
    continuar = 0;
}
FIN`;
}

const FASES: { tinta: Tinta; nombre: string; detalle: string }[] = [
  { tinta: "amarillo", nombre: "Léxico", detalle: "texto → tokens" },
  { tinta: "celeste", nombre: "Sintáctico", detalle: "tokens → árbol" },
  { tinta: "naranja", nombre: "Semántico", detalle: "variables y tipos" },
  { tinta: "verde", nombre: "Ejecución", detalle: "árbol → salida" },
];

export default function FuncionEnVivo() {
  const [notas, setNotas] = useState<Notas>(INICIALES);
  const [respuesta, setRespuesta] = useState<Respuesta | null>(null);
  const [encendidas, setEncendidas] = useState(0);
  const [error, setError] = useState(false);
  const temporizadores = useRef<number[]>([]);
  const codigo = useMemo(() => programa(notas), [notas]);

  useEffect(() => {
    const control = new AbortController();
    const espera = window.setTimeout(async () => {
      try {
        const r = await ejecutar(codigo, control.signal);
        if (control.signal.aborted) return;
        setRespuesta(r);
        setError(false);
        temporizadores.current.forEach(clearTimeout);
        const reducido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (reducido) {
          setEncendidas(4);
        } else {
          setEncendidas(0);
          temporizadores.current = [1, 2, 3, 4].map((n) => window.setTimeout(() => setEncendidas(n), n * 220));
        }
      } catch {
        if (!control.signal.aborted) setError(true);
      }
    }, 250);
    return () => {
      window.clearTimeout(espera);
      control.abort();
      temporizadores.current.forEach(clearTimeout);
    };
  }, [codigo]);

  const salida = respuesta?.salida[0];
  const aprobado = salida === "APROBADO";
  const promedio = respuesta?.variables?.promedio;
  const diagnostico = respuesta?.diagnosticos[0];
  const lineasCodigo = codigo.split("\n");

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-px bg-tinta-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div className="flex min-w-0 flex-col bg-tinta">
        <div className="grid grid-cols-2 gap-px bg-tinta-3 sm:grid-cols-4">
          {(Object.keys(INICIALES) as (keyof Notas)[]).map((campo) => (
            <label key={campo} className="flex flex-col gap-1 bg-tinta px-4 py-3">
              <span className="etiqueta text-[0.8125rem] text-humo-claro">{campo}</span>
              <input
                type="number"
                inputMode="numeric"
                min={0}
                max={20}
                value={notas[campo]}
                onChange={(e) => {
                  const valor = e.target.value.replace(/[^0-9]/g, "").slice(0, 2);
                  setNotas((n) => ({ ...n, [campo]: valor === "" ? "0" : String(Math.min(20, Number(valor))) }));
                  setRespuesta(null);
                  setEncendidas(0);
                  setError(false);
                }}
                className="w-full rounded-sm border-2 border-tinta-3 bg-tinta-2 px-2 py-1 font-codigo text-[1.5rem] text-celeste hover:border-humo"
                aria-label={`Valor de ${campo}`}
              />
            </label>
          ))}
        </div>
        <pre className="flex-1 overflow-x-auto bg-tinta-2 py-4 font-codigo text-[0.875rem] leading-[1.7] text-papel" aria-label="Programa del integrador">
          <code>
            {lineasCodigo.map((linea, i) => {
              const conNota = /nota1|nota2|parcial|final/.test(linea) && /= \d+;/.test(linea);
              return (
                <span key={i} className={`flex px-4 ${conNota ? "bg-tinta-3" : ""}`}>
                  <span aria-hidden className="mr-4 w-5 shrink-0 select-none text-right text-[#91869E]">{i + 1}</span>
                  <span className="whitespace-pre">{colorear(linea)}</span>
                </span>
              );
            })}
          </code>
        </pre>
      </div>

      <div className="flex min-w-0 flex-col bg-tinta">
        <ol className="grid grid-cols-2 gap-px bg-tinta-3 sm:grid-cols-4" aria-label="Fases del compilador">
          {FASES.map((f, i) => {
            const encendida = encendidas > i;
            return (
              <li key={f.nombre} className={`px-4 py-3 transition-colors duration-200 ${encendida ? FONDO[f.tinta] : "bg-tinta"}`}>
                <p className={`letra-cartel text-[1.5rem] leading-none ${encendida ? "text-tinta" : "text-humo-claro"}`}>{f.nombre}</p>
                <p className={`mt-1 text-[0.8125rem] ${encendida ? "text-tinta" : "text-humo-claro"}`}>{f.detalle}</p>
              </li>
            );
          })}
        </ol>

        <div className="grid flex-1 gap-px bg-tinta-3">
          <div className="bg-tinta px-5 py-4">
            <p className="etiqueta text-[0.8125rem] text-amarillo">
              {respuesta ? `${respuesta.tokens.length} tokens` : "Tokens"}
            </p>
            <div className="mt-2 flex flex-wrap gap-1" aria-hidden>
              {(respuesta?.tokens ?? []).slice(0, 16).map((t, i) => {
                const tinta = tintaDeToken(t.tipo);
                return (
                  <span key={i} className={`rounded-sm bg-tinta-2 px-1.5 py-0.5 font-codigo text-[0.75rem] ${tinta ? TEXTO[tinta] : "text-papel"}`}>
                    {t.tipo}
                  </span>
                );
              })}
              {respuesta && respuesta.tokens.length > 16 && (
                <span className="px-1.5 py-0.5 font-codigo text-[0.75rem] text-humo-claro">+{respuesta.tokens.length - 16} más</span>
              )}
            </div>
          </div>
          <div className="bg-tinta px-5 py-4">
            <p className="etiqueta text-[0.8125rem] text-celeste">Esquema del AST · línea 8</p>
            <p className="mt-1 text-[0.8125rem] text-humo-claro">La estructura no cambia al editar las notas.</p>
            <p className="mt-2 font-codigo text-[0.875rem] leading-relaxed text-papel">
              Asignacion(<span className="text-papel">promedio</span>,{" "}
              <span className="text-fucsia">/</span>(<span className="text-fucsia">+</span>(<span className="text-fucsia">+</span>(
              <span className="text-fucsia">+</span>(nota1, nota2), parcial), final), <span className="text-celeste">4</span>))
            </p>
          </div>
          <div className="bg-tinta px-5 py-4">
            <p className="etiqueta text-[0.8125rem] text-naranja">Variables al terminar</p>
            <p className="mt-2 font-codigo text-[0.9375rem] text-papel">
              promedio = <span className="text-celeste">{promedio ? formatearValor(promedio.valor, promedio.tipo) : "—"}</span>
            </p>
          </div>
          <div className={`px-5 py-5 transition-colors duration-200 ${encendidas >= 4 && salida ? (aprobado ? "bg-verde" : "bg-fucsia") : "bg-tinta"}`}>
            <p className={`etiqueta text-[0.8125rem] ${encendidas >= 4 && salida ? "text-tinta" : "text-verde"}`}>Salida</p>
            <p
              className={`letra-cartel mt-1 text-[clamp(2.75rem,7vw,5.5rem)] leading-[0.9] ${
                encendidas >= 4 && salida ? "text-tinta" : "text-humo-claro"
              }`}
              aria-live="polite"
            >
              {error ? "Sin conexión" : diagnostico ? "Error" : (salida ?? "…")}
            </p>
            {diagnostico && <p className="mt-2 text-cuerpo-sm text-papel">{diagnostico.mensaje}</p>}
            {error && <p className="mt-2 text-cuerpo-sm text-papel">Enciende el backend para ver la función en vivo.</p>}
          </div>
        </div>
      </div>
    </div>
  );
}

function colorear(linea: string) {
  const partes = linea.split(/("[^"]*"|\b(?:INICIO|FIN|MIENTRAS|SINO|SI|imprimir)\b|\b\d+\b|==|>=|[+/=])/g);
  return partes.map((p, i) => {
    if (!p) return null;
    let clase = "";
    if (/^".*"$/.test(p)) clase = "text-[#FF9A3D]";
    else if (/^(INICIO|FIN|MIENTRAS|SINO|SI)$/.test(p)) clase = "text-amarillo font-bold";
    else if (p === "imprimir") clase = "text-verde";
    else if (/^\d+$/.test(p)) clase = "text-celeste";
    else if (/^(==|>=|[+/=])$/.test(p)) clase = "text-[#FF5FA8]";
    return (
      <span key={i} className={clase}>
        {p}
      </span>
    );
  });
}
