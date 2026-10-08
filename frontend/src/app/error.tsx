"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function ErrorDePagina({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="grid min-h-dvh place-items-center bg-tinta px-6 text-papel">
      <div className="max-w-xl">
        <p className="etiqueta text-fucsia">Algo falló en esta página</p>
        <h1 className="letra-cartel degradado-chicha mt-3 text-titular">Se cayó el telón</h1>
        <p className="mt-5 text-cuerpo text-humo-claro">
          Tu código está a salvo: se guarda en este navegador. Vuelve a intentarlo; si se repite, recarga la página.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => retry()}
            className="etiqueta bg-verde px-5 py-3 text-tinta transition-colors hover:bg-papel"
          >
            Reintentar
          </button>
          <Link href="/" className="etiqueta border-2 border-papel px-5 py-[10px] text-papel transition-colors hover:bg-papel hover:text-tinta">
            Ir al inicio
          </Link>
        </div>
      </div>
    </main>
  );
}
