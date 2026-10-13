/*
 * Íconos del IDE, dibujados a 16 px en una cuadrícula de 1 px como los de VS Code.
 * Trazo de 1.25 px y esquinas rectas: el mismo lenguaje plano del cartel.
 */
import type { SVGProps } from "react";

type P = SVGProps<SVGSVGElement>;

function Base({ children, ...props }: P) {
  return (
    <svg aria-hidden viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.25} {...props}>
      {children}
    </svg>
  );
}

export const IconoArchivos = (p: P) => (
  <Base {...p}>
    <path d="M6.5 1.5h5l3 3v8h-8.5z" />
    <path d="M11.5 1.5v3h3" />
    <path d="M4.5 4.5h-3v10h9v-2" />
  </Base>
);

export const IconoBuscar = (p: P) => (
  <Base {...p}>
    <circle cx="9.5" cy="6.5" r="4.5" />
    <path d="M6.3 9.7 1.5 14.5" strokeWidth={1.6} />
  </Base>
);

export const IconoEjemplos = (p: P) => (
  <Base {...p}>
    <path d="M1.5 2.5h13v11h-13z" />
    <path d="M1.5 5.5h13" />
    <path d="M4 8.5l2 1.75L4 12M8 12h4" />
  </Base>
);

export const IconoAprende = (p: P) => (
  <Base {...p}>
    <path d="M.75 6 8 2.5 15.25 6 8 9.5z" />
    <path d="M3.5 7.4v4.1C5 13 6.5 13.5 8 13.5s3-.5 4.5-2V7.4M14.5 6.5v4.5" />
  </Base>
);

export const IconoDocs = (p: P) => (
  <Base {...p}>
    <path d="M8 3.5C6.5 2.3 4.2 2 1.5 2.3v10.5c2.7-.3 5 0 6.5 1.2 1.5-1.2 3.8-1.5 6.5-1.2V2.3C11.8 2 9.5 2.3 8 3.5zM8 3.5v10.5" />
  </Base>
);

export const IconoArbol = (p: P) => (
  <Base {...p}>
    <path d="M6 1.5h4v3H6zM1.5 11.5h4v3h-4zM10.5 11.5h4v3h-4zM8 4.5V8M3.5 11.5V8h9v3.5" />
  </Base>
);

export const IconoTextoArbol = (p: P) => (
  <Base {...p}>
    <path d="M1.5 2.5h6M4.5 6.5h7M4.5 10.5h6M7.5 14.5h7M2.5 2.5v4h2M5.5 6.5v8h2" />
  </Base>
);

export const IconoFlujo = (p: P) => (
  <Base {...p}>
    <path d="M4.5 1.5h7v3h-7zM8 4.5v2M8 6.5l3.5 3L8 12.5l-3.5-3zM8 12.5v2" />
  </Base>
);

export const IconoDerivacion = (p: P) => (
  <Base {...p}>
    <path d="M8 1.5v4M8 5.5 3 10.5M8 5.5l5 5M8 5.5v5" />
    <circle cx="8" cy="5.5" r="1" fill="currentColor" />
    <path d="M1.5 11.5h3v3h-3zM6.5 11.5h3v3h-3zM11.5 11.5h3v3h-3z" />
  </Base>
);

export const IconoEjecutar = (p: P) => (
  <svg aria-hidden viewBox="0 0 16 16" {...p}>
    <path d="M4 2.5v11l9-5.5z" fill="currentColor" />
  </svg>
);

export const IconoCerrar = (p: P) => (
  <Base {...p}>
    <path d="m4 4 8 8m0-8-8 8" />
  </Base>
);

export const IconoChevron = ({ abierto, ...p }: P & { abierto?: boolean }) => (
  <Base {...p} style={{ transform: abierto ? "rotate(90deg)" : undefined, transition: "transform 120ms" }}>
    <path d="m6 3.5 4.5 4.5L6 12.5" />
  </Base>
);

export const IconoMas = (p: P) => (
  <Base {...p}>
    <circle cx="3" cy="8" r=".9" fill="currentColor" stroke="none" />
    <circle cx="8" cy="8" r=".9" fill="currentColor" stroke="none" />
    <circle cx="13" cy="8" r=".9" fill="currentColor" stroke="none" />
  </Base>
);

export const IconoError = (p: P) => (
  <Base {...p}>
    <circle cx="8" cy="8" r="6.25" />
    <path d="m5.5 5.5 5 5m0-5-5 5" />
  </Base>
);

export const IconoOk = (p: P) => (
  <Base {...p}>
    <circle cx="8" cy="8" r="6.25" />
    <path d="m5 8.2 2 2 4-4.4" />
  </Base>
);

export const IconoBarraLateral = ({ activa, ...p }: P & { activa?: boolean }) => (
  <Base {...p}>
    <path d="M1.5 2.5h13v11h-13z" />
    <path d="M1.5 2.5h4.5v11H1.5z" fill={activa ? "currentColor" : "none"} />
  </Base>
);

export const IconoPanel = ({ activa, ...p }: P & { activa?: boolean }) => (
  <Base {...p}>
    <path d="M1.5 2.5h13v11h-13z" />
    <path d="M1.5 9h13v4.5h-13z" fill={activa ? "currentColor" : "none"} />
  </Base>
);

export const IconoBarraDerecha = ({ activa, ...p }: P & { activa?: boolean }) => (
  <Base {...p}>
    <path d="M1.5 2.5h13v11h-13z" />
    <path d="M10 2.5h4.5v11H10z" fill={activa ? "currentColor" : "none"} />
  </Base>
);

export const IconoMaximizar = ({ maximizado, ...p }: P & { maximizado?: boolean }) => (
  <Base {...p}>{maximizado ? <path d="m3.5 6 4.5 4.5L12.5 6" /> : <path d="m3.5 10 4.5-4.5 4.5 4.5" />}</Base>
);

export const IconoPantallaCompleta = ({ activa, ...p }: P & { activa?: boolean }) => (
  <Base {...p}>
    {activa ? (
      <path d="M6 1.5V6H1.5M10 1.5V6h4.5M6 14.5V10H1.5M10 14.5V10h4.5" />
    ) : (
      <path d="M1.5 6V1.5H6M14.5 6V1.5H10M1.5 10v4.5H6M14.5 10v4.5H10" />
    )}
  </Base>
);

export const IconoVentana = (p: P) => (
  <Base {...p}>
    <path d="M7 2.5H1.5v12h12V9" />
    <path d="M9.5 1.5h5v5M14.5 1.5 7.5 8.5" />
  </Base>
);

export const IconoLimpiar = (p: P) => (
  <Base {...p}>
    <circle cx="8" cy="8" r="6.25" />
    <path d="m3.6 12.4 8.8-8.8" />
  </Base>
);

export const IconoMenu = (p: P) => (
  <Base {...p}>
    <path d="M2 4h12M2 8h12M2 12h12" />
  </Base>
);

export const IconoCarpeta = ({ abierta, ...p }: P & { abierta?: boolean }) => (
  <svg aria-hidden viewBox="0 0 16 16" {...p}>
    {abierta ? (
      <path fill="currentColor" d="M1 3h5l1.5 1.5H14v2H3.2L1.6 13H1zm2.6 4.5H16L14 14H1.8z" />
    ) : (
      <path fill="currentColor" d="M1 3h5l1.5 1.5H15V13H1z" />
    )}
  </svg>
);

/** Ícono de archivo .hua: la «H» del logotipo sobre una hoja. */
export const IconoHua = (p: P) => (
  <svg aria-hidden viewBox="0 0 16 16" {...p}>
    <path fill="currentColor" d="M3.5 2.5h3.2v4.3h2.6V2.5h3.2v11H9.3V9.4H6.7v4.1H3.5z" />
  </svg>
);

export const IconoNuevoArchivo = (p: P) => (
  <svg aria-hidden viewBox="0 0 16 16" {...p}>
    <path fill="currentColor" d="M3 1h6l3 3v4h-1.5V5H8V2.5H4.5v11H8V15H3zm9 8h1.5v2.5H16V13h-2.5v2.5H12V13H9.5v-1.5H12z" />
  </svg>
);

export const IconoNuevaCarpeta = (p: P) => (
  <svg aria-hidden viewBox="0 0 16 16" {...p}>
    <path fill="currentColor" d="M1 3h5l1.5 1.5H15V8h-1.5V6H1.5v6.5H8V14H1zm11 6h1.5v2.5H16V13h-2.5v2.5H12V13H9.5v-1.5H12z" />
  </svg>
);

export const IconoImportar = (p: P) => (
  <svg aria-hidden viewBox="0 0 16 16" {...p}>
    <path fill="currentColor" d="M7.25 1h1.5v7.2l2.5-2.5 1.06 1.06L8 11.07 3.69 6.76 4.75 5.7l2.5 2.5zM2 12.5h12V15H2z" />
  </svg>
);

export const IconoDescargarZip = (p: P) => (
  <svg aria-hidden viewBox="0 0 16 16" {...p}>
    <path fill="currentColor" d="M2 2h12v2.5H2zm5.25 3.5h1.5v6.2l2.5-2.5 1.06 1.06L8 14.57l-4.31-4.31 1.06-1.06 2.5 2.5z" />
  </svg>
);

export const IconoContraer = (p: P) => (
  <svg aria-hidden viewBox="0 0 16 16" {...p}>
    <path fill="currentColor" d="M2 2h12v1.5H2zm0 10.5h12V14H2zM8 4.5l3.5 3.5-1.06 1.06L8 6.62 5.56 9.06 4.5 8z" />
  </svg>
);
