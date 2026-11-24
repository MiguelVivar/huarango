export type Tinta = "amarillo" | "celeste" | "naranja" | "verde" | "fucsia";

export type Ejemplo = {
  id: string;
  titulo: string;
  resumen: string;
  concepto: string;
  tinta: Tinta;
  codigo: string;
};

export type Paso = {
  id: string;
  acto: string;
  titulo: string;
  tinta: Tinta;
  explicacion: string[];
  reto: string;
  codigo: string;
  cumplido: (salida: string[]) => boolean;
};

const HOLA = 'INICIO\nimprimir("Hola, mundo");\nFIN\n';

const INTEGRADOR = `INICIO
continuar = 1;
MIENTRAS (continuar == 1) {
    nota1 = 15;
    nota2 = 14;
    parcial = 16;
    final = 17;
    promedio = (nota1 + nota2 + parcial + final) / 4;
    SI (promedio >= 11) {
        imprimir("APROBADO");
    }
    SINO {
        imprimir("DESAPROBADO");
    }
    continuar = 0;
}
FIN
`;

export const PASOS: Paso[] = [
  {
    id: "hola",
    acto: "Primer acto",
    titulo: "Hola, mundo",
    tinta: "amarillo",
    explicacion: [
      "Todo programa empieza con INICIO y termina con FIN.",
      "imprimir(...) muestra en la salida lo que pongas entre los paréntesis. El texto va entre comillas.",
      "Cada instrucción termina en punto y coma ;",
    ],
    reto: "Cambia el texto entre comillas por tu nombre y vuelve a ejecutar.",
    codigo: HOLA,
    cumplido: (salida) => salida.length > 0 && salida[0] !== "Hola, mundo",
  },
  {
    id: "variables",
    acto: "Segundo acto",
    titulo: "Variables y cuentas",
    tinta: "celeste",
    explicacion: [
      "Una variable guarda un valor con un nombre: nota1 = 15;",
      "Operaciones: + suma, - resta, * multiplica, / divide, // divide sin decimales, % da el residuo, ^ potencia y raiz(x) saca la raíz cuadrada.",
      "Primero se calcula ^, luego * / // %, al final + y -. Los paréntesis cambian el orden.",
    ],
    reto: "Agrega una tercera nota y calcula el promedio de las tres.",
    codigo:
      "INICIO\nnota1 = 15;\nnota2 = 14;\npromedio = (nota1 + nota2) / 2;\nimprimir(promedio);\n\nlado = 3;\narea = lado ^ 2;\nimprimir(area);\nimprimir(raiz(area));\nFIN\n",
    cumplido: (salida) => salida.length > 0,
  },
  {
    id: "decisiones",
    acto: "Tercer acto",
    titulo: "Decidir con SI y SINO",
    tinta: "naranja",
    explicacion: [
      "SI (condición) { ... } ejecuta el bloque solo cuando la condición es verdadera.",
      "SINO { ... } se ejecuta cuando es falsa. Es opcional.",
      "Para comparar: == igual, != diferente, > mayor, < menor, >= mayor o igual, <= menor o igual.",
    ],
    reto: "Cambia el promedio a 9.5 y comprueba qué camino toma el programa.",
    codigo:
      'INICIO\npromedio = 15.5;\nSI (promedio >= 11) {\n    imprimir("APROBADO");\n}\nSINO {\n    imprimir("DESAPROBADO");\n}\nFIN\n',
    cumplido: (salida) => salida.length > 0,
  },
  {
    id: "bucles",
    acto: "Cuarto acto",
    titulo: "Repetir con MIENTRAS",
    tinta: "verde",
    explicacion: [
      "MIENTRAS (condición) { ... } repite el bloque mientras la condición sea verdadera.",
      "Dentro del bloque algo tiene que cambiar para que el bucle termine. Si nunca termina, el compilador lo detiene.",
    ],
    reto: "Haz que cuente hasta 10 de dos en dos.",
    codigo:
      "INICIO\ncontador = 1;\nMIENTRAS (contador <= 5) {\n    imprimir(contador);\n    contador = contador + 1;\n}\nFIN\n",
    cumplido: (salida) => salida.length > 1,
  },
];

export const EJEMPLOS: Ejemplo[] = [
  {
    id: "integrador",
    titulo: "Proyecto integrador",
    resumen: "El programa de la consigna del 1er parcial. Calcula un promedio dentro de un MIENTRAS y decide si aprueba.",
    concepto: "MIENTRAS · SI/SINO · aritmética",
    tinta: "fucsia",
    codigo: INTEGRADOR,
  },
  {
    id: "integrador-desaprobado",
    titulo: "Proyecto integrador: desaprobado",
    resumen: "Caso oficial de la sección 8: notas 8, 10, 9 y 7; promedio 8.5. La decisión se interpreta desde el programa.",
    concepto: "MIENTRAS · SI/SINO · aritmética",
    tinta: "naranja",
    codigo: INTEGRADOR
      .replace("nota1 = 15;", "nota1 = 8;")
      .replace("nota2 = 14;", "nota2 = 10;")
      .replace("parcial = 16;", "parcial = 9;")
      .replace("final = 17;", "final = 7;"),
  },
  {
    id: "prueba-aritmetica",
    titulo: "Prueba 1: aritmética y asignaciones",
    resumen: "Asigna notas y calcula suma, promedio, división entera, residuo, potencia y resta. Mira cómo se pliegan en la optimización.",
    concepto: "asignaciones · + - * / // % ^",
    tinta: "celeste",
    codigo: "INICIO\n// Prueba 1: operaciones aritméticas y asignaciones\nnota1 = 15;\nnota2 = 14;\nparcial = 16;\nfinal = 17;\nsuma = nota1 + nota2 + parcial + final;\npromedio = suma / 4;\nentera = suma // 4;\nresto = suma % 4;\ncuadrado = entera ^ 2;\ndiferencia = parcial - final * 2;\nimprimir(suma);\nimprimir(promedio);\nimprimir(entera);\nimprimir(resto);\nimprimir(cuadrado);\nimprimir(diferencia);\nFIN\n",
  },
  {
    id: "prueba-si-sino",
    titulo: "Prueba 2: SI-SINO",
    resumen: "Dos alumnos en un MIENTRAS: un SI-SINO elige la nota y otro decide si aprueba. Genera etiquetas y saltos condicionales.",
    concepto: "SI · SINO · etiquetas",
    tinta: "naranja",
    codigo: "INICIO\n// Prueba 2: estructura SI-SINO con dos alumnos\nalumno = 1;\nMIENTRAS (alumno <= 2) {\n    SI (alumno == 1) {\n        nota = 16;\n    }\n    SINO {\n        nota = 9;\n    }\n    SI (nota >= 11) {\n        imprimir(\"APROBADO\");\n    }\n    SINO {\n        imprimir(\"DESAPROBADO\");\n    }\n    alumno = alumno + 1;\n}\nFIN\n",
  },
  {
    id: "prueba-constantes",
    titulo: "Prueba 3: plegado y propagación",
    resumen: "Los ejemplos de la guía: 10 + 5, a = 10; b = a + 5, 60 * 60 * 24 y el área de un círculo. Todo se calcula al compilar.",
    concepto: "plegado · propagación",
    tinta: "amarillo",
    codigo: "INICIO\n// Prueba 3: plegado y propagación de constantes\nx = 10 + 5;\na = 10;\nb = a + 5;\nsegundos = 60 * 60 * 24;\npi = 3.1416;\nradio = 5;\narea = pi * (radio ^ 2);\nimprimir(x);\nimprimir(b);\nimprimir(segundos);\nimprimir(area);\nFIN\n",
  },
  {
    id: "prueba-codigo-muerto",
    titulo: "Prueba 4: código muerto",
    resumen: "auxiliar = 100 * 0 nunca se usa, x * 1, x + 0 y x - 0 se simplifican y un SI (1 > 2) no se puede alcanzar.",
    concepto: "código muerto · inalcanzable",
    tinta: "verde",
    codigo: "INICIO\n// Prueba 4: código muerto, simplificación algebraica y código inalcanzable\ncontador = 1;\nMIENTRAS (contador <= 3) {\n    auxiliar = 100 * 0;\n    nota = contador * 1;\n    bono = nota + 0;\n    descuento = bono - 0;\n    nulo = contador * 0;\n    SI (1 > 2) {\n        imprimir(\"nunca se imprime\");\n    }\n    imprimir(descuento);\n    contador = contador + 1;\n}\nFIN\n",
  },
  {
    id: "prueba-semantica",
    titulo: "Prueba 5: errores semánticos",
    resumen: "Siete errores en una pasada: tipos incompatibles, texto en una suma, variables sin declarar o sin valor y registrar mal usado.",
    concepto: "análisis semántico",
    tinta: "fucsia",
    codigo: "INICIO\n// Prueba 5: errores semánticos\nnombre = \"Ana\";\nnota = 15;\nnombre = 20;\ntotal = nota + \"puntos\";\nimprimir(promedio);\nimprimir(bono);\nbono = 2;\nSI (nombre >= 11) {\n    imprimir(\"APROBADO\");\n}\nregistrar(nombre, 15.5, 20);\nFIN\n",
  },
  {
    id: "hola",
    titulo: "Hola, mundo",
    resumen: "La primera línea de cualquier programador. Una sola instrucción imprimir.",
    concepto: "imprimir",
    tinta: "amarillo",
    codigo: HOLA,
  },
  {
    id: "cuentas",
    titulo: "La calculadora",
    resumen: "Las ocho operaciones con su precedencia: suma, resta, multiplicación, división, división entera, residuo, potencia y raíz.",
    concepto: "+ - * / // % ^ raiz",
    tinta: "celeste",
    codigo:
      "INICIO\na = 12;\nb = 5;\nimprimir(a + b);\nimprimir(a - b);\nimprimir(a * b);\nimprimir(a / b);\nimprimir(a // b);\nimprimir(a % b);\nimprimir(2 ^ 3 ^ 2);\nimprimir(raiz(a * 3));\nimprimir((a + b) * 2);\nFIN\n",
  },
  {
    id: "tabla",
    titulo: "Tabla del 7",
    resumen: "Un MIENTRAS que recorre del 1 al 10 y multiplica en cada vuelta.",
    concepto: "MIENTRAS · contador",
    tinta: "verde",
    codigo:
      "INICIO\nn = 1;\nMIENTRAS (n <= 10) {\n    imprimir(7 * n);\n    n = n + 1;\n}\nFIN\n",
  },
  {
    id: "mayor",
    titulo: "El mayor de tres",
    resumen: "SI anidados que comparan tres números y se quedan con el más grande.",
    concepto: "SI · SINO anidados",
    tinta: "naranja",
    codigo:
      'INICIO\na = 18;\nb = 25;\nc = 21;\nmayor = a;\nSI (b > mayor) {\n    mayor = b;\n}\nSI (c > mayor) {\n    mayor = c;\n}\nimprimir("El mayor es:");\nimprimir(mayor);\nFIN\n',
  },
  {
    id: "registrar",
    titulo: "Registro de alumnos",
    resumen: "registrar(cadena, entero, decimal) agrega filas al panel Registros. Los tipos se respetan sin convertir.",
    concepto: "registrar",
    tinta: "celeste",
    codigo:
      'INICIO\nregistrar("Juan Perez", 20, 15.5);\nregistrar("Maria Lopez", 19, 17.8);\nregistrar("Ana Quispe", 21, 13.0);\nFIN\n',
  },
  {
    id: "suma",
    titulo: "Suma del 1 al 100",
    resumen: "Acumula en una variable dentro de un bucle. El resultado es 5050.",
    concepto: "MIENTRAS · acumulador",
    tinta: "verde",
    codigo:
      "INICIO\nsuma = 0;\ni = 1;\nMIENTRAS (i <= 100) {\n    suma = suma + i;\n    i = i + 1;\n}\nimprimir(suma);\nFIN\n",
  },
  {
    id: "error",
    titulo: "Encuentra el error",
    resumen: "A este programa le falta algo. Ejecútalo y lee lo que dice el compilador.",
    concepto: "diagnósticos",
    tinta: "fucsia",
    codigo:
      'INICIO\nnota = 15;\nSI (nota >= 11) {\n    imprimir("APROBADO")\n}\nFIN\n',
  },
];

export const PROGRAMA_INICIAL = HOLA;

export function buscarEjemplo(id: string | null) {
  return EJEMPLOS.find((e) => e.id === id);
}
