"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { ejecutar, type Opciones, type Respuesta } from "@/lib/api";

export function useEjecucion({ traza = false }: Opciones = {}) {
  const [respuesta, setRespuesta] = useState<Respuesta | null>(null);
  const [errorConexion, setErrorConexion] = useState<string | null>(null);
  const [ejecutando, setEjecutando] = useState(false);
  const actual = useRef(0);
  const abortador = useRef<AbortController | null>(null);

  useEffect(() => () => {
    actual.current += 1;
    abortador.current?.abort();
  }, []);

  /** `alFallar` recibe el mensaje si no se pudo hablar con el compilador (no se llama si se canceló). */
  const correr = useCallback(async (codigo: string, alFallar?: (mensaje: string) => void) => {
    abortador.current?.abort();
    const id = ++actual.current;
    const control = new AbortController();
    abortador.current = control;
    setEjecutando(true);
    setRespuesta(null);
    setErrorConexion(null);
    try {
      const resultado = await ejecutar(codigo, control.signal, { traza });
      if (id !== actual.current) return null;
      setRespuesta(resultado);
      return resultado;
    } catch {
      if (id !== actual.current || control.signal.aborted) return null;
      const mensaje = "No pude conectar con el compilador. Revisa que el backend esté encendido y vuelve a intentar.";
      setErrorConexion(mensaje);
      alFallar?.(mensaje);
      return null;
    } finally {
      if (id === actual.current) {
        abortador.current = null;
        setEjecutando(false);
      }
    }
  }, [traza]);

  const limpiar = useCallback(() => {
    actual.current += 1;
    abortador.current?.abort();
    abortador.current = null;
    setRespuesta(null);
    setErrorConexion(null);
    setEjecutando(false);
  }, []);

  return { respuesta, errorConexion, ejecutando, correr, limpiar };
}

export function leerLocal(clave: string) {
  try {
    return localStorage.getItem(clave);
  } catch {
    return null;
  }
}

export function guardarLocal(clave: string, valor: string) {
  try {
    localStorage.setItem(clave, valor);
  } catch {}
}

export function borrarLocal(clave: string) {
  try {
    localStorage.removeItem(clave);
  } catch {}
}
