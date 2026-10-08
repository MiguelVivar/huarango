/*
THESIS: Huarango se anuncia como un afiche chicha. El lenguaje es la estrella y el compilador el espectáculo. Rechaza el hero SaaS oscuro con captura de editor.
OWN-WORLD: bandas a sangre de tinta, papel y cinco flúor con rol fijo por fase. Letras Big Shoulders 900 con degradado amarillo→naranja→fucsia, esquinas rectas y estrellas de cinco puntas.
STORY: el principiante ve que puede escribir en español, cambia notas y mira al compilador decidir APROBADO; luego entra a Aprende o al Editor.
FIRST VIEWPORT: HUARANGO a todo el ancho; debajo, la promesa sobre una banda fucsia con dos acciones; la función en vivo asoma al pie.
FORM: cartel chicha (dirección asignada, posición 3 de la lista); escenificación de bandas apiladas; semilla edc3d80b.
*/
import Link from "next/link";

import Cabecera from "@/components/cabecera";
import CodigoResaltado from "@/components/codigo-resaltado";
import FuncionEnVivo from "@/components/funcion-en-vivo";
import Pie, { INTEGRANTES } from "@/components/pie";
import { Diagnostico } from "@/components/resultados";
import { EJEMPLOS, PASOS } from "@/lib/contenido";
import { FONDO } from "@/lib/tintas";

function Estrella({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className={`inline-block shrink-0 fill-current ${className}`}>
      <path d="M12 1.5 14.9 8.6 22.5 9.2 16.7 14.2 18.5 21.6 12 17.6 5.5 21.6 7.3 14.2 1.5 9.2 9.1 8.6z" />
    </svg>
  );
}

export default function Cartelera() {
  return (
    <div className="flex min-h-dvh flex-col">
      <Cabecera />

      <main className="flex-1">
        <section aria-labelledby="titulo-cartel" className="bg-tinta">
          <div className="contenedor pb-10 pt-10 md:pt-14">
            <p className="etiqueta flex flex-wrap items-center gap-x-3 gap-y-1 text-amarillo">
              <span>Gran estreno</span>
              <Estrella className="size-4 text-fucsia" />
              <span className="text-papel">Proyecto Integrador · Compiladores · UNSLG Ica</span>
            </p>
            <h1 id="titulo-cartel" className="letra-cartel degradado-chicha mt-4 text-cartel tracking-[-0.01em]">
              Huarango
            </h1>
            <p className="letra-cartel mt-4 max-w-[22ch] text-balance text-[clamp(1.75rem,4.2vw,3.5rem)] leading-[0.95] text-papel">
              El lenguaje para aprender a programar <span className="text-amarillo">en español</span>
            </p>
          </div>
        </section>

        <section className="bg-fucsia text-tinta">
          <div className="contenedor grid gap-8 py-10 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
            <p className="max-w-[56ch] text-[1.25rem] leading-snug font-bold">
              Escribe <code className="font-codigo">INICIO</code>, <code className="font-codigo">SI</code>,{" "}
              <code className="font-codigo">MIENTRAS</code> e <code className="font-codigo">imprimir</code>. Un compilador
              hecho con PLY lee tu programa, lo corta en tokens, arma su árbol y lo ejecuta. Si algo falla, te dice en qué
              línea y por qué.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href="/aprende" className="etiqueta bg-tinta px-6 py-4 text-papel transition-colors duration-150 hover:bg-amarillo hover:text-tinta">
                Escribir mi primer programa
              </Link>
              <Link
                href="/editor"
                className="etiqueta border-2 border-tinta px-6 py-[14px] text-tinta transition-colors duration-150 hover:bg-tinta hover:text-papel"
              >
                Abrir el editor
              </Link>
            </div>
          </div>
        </section>

        <section aria-labelledby="titulo-funcion" className="bg-tinta py-16 md:py-banda">
          <div className="contenedor">
            <div className="mb-10 grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)] md:items-end">
              <h2 id="titulo-funcion" className="letra-cartel degradado-frio text-titular">
                Función en vivo
              </h2>
              <p className="max-w-[48ch] text-cuerpo text-humo-claro">
                Este es el programa de la consigna del parcial, ejecutado de verdad por el compilador. Cambia las notas y mira
                cómo cada fase se enciende hasta decidir el resultado.
              </p>
            </div>
            <FuncionEnVivo />
          </div>
        </section>

        <section aria-labelledby="titulo-actos" className="bg-papel text-tinta">
          <div className="contenedor py-16 md:py-banda">
            <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
              <h2 id="titulo-actos" className="letra-cartel text-titular">
                Programa en cuatro actos
              </h2>
              <Link href="/aprende" className="etiqueta bg-tinta px-5 py-3 text-papel transition-colors hover:bg-fucsia hover:text-tinta">
                Empezar el recorrido →
              </Link>
            </div>
            <ol className="border-t-2 border-tinta">
              {PASOS.map((paso, i) => (
                <li key={paso.id}>
                  <Link
                    href="/aprende"
                    className="group grid grid-cols-[4.5rem_1fr] items-stretch border-b-2 border-tinta transition-colors hover:bg-papel-2 md:grid-cols-[7rem_minmax(0,1fr)_minmax(0,1.1fr)]"
                  >
                    <span className={`letra-cartel flex items-center justify-center text-[3.5rem] leading-none text-tinta md:text-[5rem] ${FONDO[paso.tinta]}`}>
                      {i + 1}
                    </span>
                    <span className="flex flex-col justify-center px-5 py-5">
                      <span className="etiqueta text-[0.8125rem] text-humo">{paso.acto}</span>
                      <span className="letra-cartel mt-1 text-[2rem] leading-none md:text-[2.5rem]">{paso.titulo}</span>
                    </span>
                    <span className="col-span-2 px-5 pb-5 text-cuerpo-sm text-humo md:col-span-1 md:flex md:items-center md:py-5">
                      {paso.explicacion[0]}
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section aria-labelledby="titulo-errores" className="bg-tinta">
          <div className="contenedor grid gap-10 py-16 md:py-banda lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-center">
            <div>
              <h2 id="titulo-errores" className="letra-cartel text-titular leading-[1.05] text-papel">
                Errores que <span className="degradado-chicha">enseñan</span>
              </h2>
              <p className="mt-5 max-w-[46ch] text-cuerpo text-humo-claro">
                Un compilador que solo dice «error de sintaxis» no ayuda a nadie que empieza. Huarango dice en qué fase falló,
                señala la línea y la columna en el editor, y sugiere la causa más probable.
              </p>
              <ul className="mt-6 flex flex-wrap gap-2">
                {(
                  [
                    ["amarillo", "Léxico"],
                    ["celeste", "Sintáctico"],
                    ["naranja", "Semántico"],
                    ["verde", "Ejecución"],
                    ["fucsia", "Límite"],
                  ] as const
                ).map(([tinta, nombre]) => (
                  <li key={nombre} className={`etiqueta px-3 py-1.5 text-[0.8125rem] text-tinta ${FONDO[tinta]}`}>
                    {nombre}
                  </li>
                ))}
              </ul>
            </div>
            <div className="flex flex-col gap-px bg-tinta-3">
              <CodigoResaltado codigo={'INICIO\nnota = 15;\nSI (nota >= 11) {\n    imprimir("APROBADO")\n}\nFIN'} marcarLinea={4} />
              <Diagnostico
                categoria="sintactico"
                mensaje="No se esperaba '}'. Falta ';' al final de la instrucción."
                linea={4}
                columna={25}
              />
            </div>
          </div>
        </section>

        <section aria-labelledby="titulo-repertorio" className="bg-naranja text-tinta">
          <div className="contenedor py-16 md:py-banda">
            <h2 id="titulo-repertorio" className="etiqueta flex items-center gap-3">
              <Estrella className="size-5" /> Repertorio de ejemplos <Estrella className="size-5" />
            </h2>
            <ul className="mt-6 flex flex-wrap items-baseline gap-x-5 gap-y-1">
              {EJEMPLOS.map((e, i) => (
                <li key={e.id} className="flex items-baseline gap-5">
                  <Link
                    href="/ejemplos"
                    className={`letra-cartel leading-[0.95] decoration-4 underline-offset-[6px] hover:underline ${
                      i === 0 ? "sombra-letra text-[clamp(2.75rem,7vw,5.5rem)]" : i < 3 ? "text-[clamp(2rem,4.5vw,3.5rem)]" : "text-[clamp(1.5rem,3vw,2.25rem)]"
                    }`}
                  >
                    {e.titulo}
                  </Link>
                  {i < EJEMPLOS.length - 1 && <Estrella className="size-4 self-center" />}
                </li>
              ))}
            </ul>
            <Link href="/ejemplos" className="etiqueta mt-10 inline-block bg-tinta px-5 py-3 text-papel transition-colors hover:bg-papel hover:text-tinta">
              Ver los {EJEMPLOS.length} ejemplos →
            </Link>
          </div>
        </section>

        <section aria-labelledby="titulo-creditos" className="bg-tinta">
          <div className="contenedor py-16 text-center md:py-banda">
            <p className="etiqueta text-amarillo">Presenta</p>
            <h2 id="titulo-creditos" className="letra-cartel mt-3 text-[clamp(2rem,5vw,3.75rem)] leading-[0.95] text-papel">
              Curso de Compiladores · VII ciclo
            </h2>
            <p className="mt-3 text-cuerpo text-humo-claro">
              Universidad Nacional San Luis Gonzaga · Facultad de Ingeniería de Sistemas · Ing. Freddy Gustavo Ventura Fernández
            </p>
            <p className="etiqueta mt-12 text-celeste">Con la participación de</p>
            <ul className="mx-auto mt-5 flex max-w-5xl flex-wrap items-center justify-center gap-x-5 gap-y-3">
              {INTEGRANTES.map((nombre, i) => (
                <li key={nombre} className="flex items-center gap-5">
                  <span className="letra-cartel degradado-chicha text-[clamp(1.5rem,3.2vw,2.5rem)] leading-none">{nombre}</span>
                  {i < INTEGRANTES.length - 1 && <Estrella className="size-4 text-verde" />}
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>

      <Pie />
    </div>
  );
}
