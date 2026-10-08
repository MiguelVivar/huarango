"use client";

export default function BotonEjecutar({ alPulsar, ejecutando }: { alPulsar: () => void; ejecutando: boolean }) {
  return (
    <button
      type="button"
      onClick={alPulsar}
      disabled={ejecutando}
      className="etiqueta flex items-center gap-3 bg-verde px-5 py-3 text-tinta transition-colors duration-150 hover:bg-papel disabled:opacity-60"
    >
      <svg aria-hidden viewBox="0 0 12 14" className="size-3.5 fill-current">
        <path d="M0 0 12 7 0 14z" />
      </svg>
      {ejecutando ? "Ejecutando…" : "Ejecutar"}
      <kbd className="font-codigo text-[0.75rem] font-normal tracking-normal normal-case opacity-70">Ctrl+Enter</kbd>
    </button>
  );
}
