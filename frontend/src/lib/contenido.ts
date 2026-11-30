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
    id: "integrador-completo",
    titulo: "Proyecto integrador: todo junto",
    resumen: "Los cinco integrantes del grupo con nota ponderada, registrar, SI anidados, MIENTRAS, las ocho operaciones, plegado, propagación, código muerto e inalcanzable.",
    concepto: "todas las fases del compilador",
    tinta: "fucsia",
    codigo: "INICIO\n// Proyecto integrador del 2.º parcial: todo el lenguaje en un programa.\n// Los cinco integrantes del grupo, nota ponderada (30 % prácticas, 70 % examen),\n// registro de cada uno y un resumen del aula.\n/* Recorre todas las vistas: tokens, símbolos, semántico, código\n   intermedio, optimización, comparación y Python Bytecode. */\nalumno = 1;\naprobados = 0;\nsuma_promedios = 0;\nsuma_cuadrados = 0;\npeso_practicas = 3;\npeso_examen = 7;\npeso_total = peso_practicas + peso_examen;\nnota_maxima = 4 * 5;\nMIENTRAS (alumno <= 5) {\n    SI (alumno == 1) {\n        nombre = \"Cristian Gutierrez\";\n        edad = 20;\n        practicas = 16;\n        examen = 15;\n    }\n    SINO {\n        SI (alumno == 2) {\n            nombre = \"Mario Muñoz\";\n            edad = 21;\n            practicas = 14;\n            examen = 17;\n        }\n        SINO {\n            SI (alumno == 3) {\n                nombre = \"Juan Diego Pachas\";\n                edad = 20;\n                practicas = 18;\n                examen = 17;\n            }\n            SINO {\n                SI (alumno == 4) {\n                    nombre = \"Angielina Soto\";\n                    edad = 19;\n                    practicas = 17;\n                    examen = 19;\n                }\n                SINO {\n                    nombre = \"Miguel Vivar\";\n                    edad = 22;\n                    practicas = 9;\n                    examen = 10;\n                }\n            }\n        }\n    }\n    auxiliar = 100 * 0;                // código muerto: nadie lo usa\n    ajuste = examen * 1;               // simplificación: x * 1 → x\n    promedio = (practicas * peso_practicas + ajuste * peso_examen) / peso_total;\n    porcentaje = promedio * 100 / nota_maxima;\n    registrar(nombre, edad, promedio);\n    imprimir(nombre);\n    SI (promedio >= 11) {\n        imprimir(\"APROBADO\");\n        aprobados = aprobados + 1;\n    }\n    SINO {\n        imprimir(\"DESAPROBADO\");\n    }\n    imprimir(porcentaje);\n    SI (1 > 2) {\n        imprimir(\"código inalcanzable\");\n    }\n    suma_promedios = suma_promedios + promedio;\n    suma_cuadrados = suma_cuadrados + promedio ^ 2;\n    alumno = alumno + 1;\n}\nmedia = suma_promedios / 5;\nmedia_cuadratica = raiz(suma_cuadrados / 5);\nimprimir(\"Promedio del aula:\");\nimprimir(media);\nimprimir(\"Media cuadrática:\");\nimprimir(media_cuadratica);\nimprimir(\"Aprobados:\");\nimprimir(aprobados);\nSI (aprobados != 5) {\n    imprimir(\"Hay alumnos por reforzar\");\n}\nduracion = 135;\nimprimir(duracion // 60);\nimprimir(duracion % 60);\nFIN\n",
  },
  {
    id: "proyecto-mvc",
    titulo: "Proyecto MVC: sistema de notas",
    resumen: "Las tres capas en un solo programa: el MODELO guarda datos y reglas, el CONTROLADOR calcula promedios, estados y estadísticas, y la VISTA solo imprime y registra.",
    concepto: "MVC · modelo · vista · controlador",
    tinta: "celeste",
    codigo: "INICIO\n/* Sistema de notas de un aula, organizado en Modelo-Vista-Controlador.\n   Huarango no tiene funciones ni módulos: las tres capas son secciones\n   del mismo programa y cada una tiene una sola responsabilidad.\n     MODELO      guarda los datos y las reglas del curso; no imprime.\n     CONTROLADOR calcula y decide con los datos del modelo; no imprime.\n     VISTA       solo muestra lo que el controlador dejó preparado.\n   Cada vuelta del MIENTRAS atiende a un alumno: modelo → controlador → vista. */\n\n// ================= MODELO: reglas del curso =================\npeso_practica = 2;\npeso_parcial = 3;\npeso_final = 5;\npeso_total = peso_practica + peso_parcial + peso_final;\nnota_aprobatoria = 11;\nnota_sustitutorio = 8;\ntotal_alumnos = 5;          // los cinco integrantes del grupo\nmodo_depuracion = 0;        // con 1, la vista imprime el detalle de cada alumno\n\n// ================= CONTROLADOR: estado inicial del reporte =================\nalumno = 1;\naprobados = 0;\nsustitutorios = 0;\ndesaprobados = 0;\nsuma_promedios = 0.0;\nsuma_cuadrados = 0.0;\nmejor_nota = 0.0;\nmejor_nombre = \"\";\nmenor_nota = 20.0;\n\n// ================= VISTA: encabezado =================\nimprimir(\"REPORTE DE NOTAS · COMPILADORES 2026-II\");\nimprimir(\"--------------------------------------\");\n\n// ================= CONTROLADOR: un alumno por vuelta =================\nMIENTRAS (alumno <= total_alumnos) {\n    // ----- MODELO: registro del alumno actual -----\n    SI (alumno == 1) {\n        nombre = \"Cristian Gutierrez\";\n        edad = 20;\n        practica = 16;\n        parcial = 15;\n        final = 17;\n    }\n    SINO {\n        SI (alumno == 2) {\n            nombre = \"Mario Muñoz\";\n            edad = 21;\n            practica = 9;\n            parcial = 10;\n            final = 8;\n        }\n        SINO {\n            SI (alumno == 3) {\n                nombre = \"Juan Diego Pachas\";\n                edad = 20;\n                practica = 18;\n                parcial = 17;\n                final = 19;\n            }\n            SINO {\n                SI (alumno == 4) {\n                    nombre = \"Angielina Soto\";\n                    edad = 19;\n                    practica = 17;\n                    parcial = 18;\n                    final = 19;\n                }\n                SINO {\n                    nombre = \"Miguel Vivar\";\n                    edad = 22;\n                    practica = 6;\n                    parcial = 7;\n                    final = 5;\n                }\n            }\n        }\n    }\n\n    // ----- CONTROLADOR: promedio ponderado y decisión -----\n    promedio = (practica * peso_practica + parcial * peso_parcial + final * peso_final) / peso_total;\n    SI (promedio >= nota_aprobatoria) {\n        estado = \"APROBADO\";\n        aprobados = aprobados + 1;\n    }\n    SINO {\n        SI (promedio >= nota_sustitutorio) {\n            estado = \"VA A SUSTITUTORIO\";\n            sustitutorios = sustitutorios + 1;\n        }\n        SINO {\n            estado = \"DESAPROBADO\";\n            desaprobados = desaprobados + 1;\n        }\n    }\n    SI (promedio > mejor_nota) {\n        mejor_nota = promedio;\n        mejor_nombre = nombre;\n    }\n    SI (promedio < menor_nota) {\n        menor_nota = promedio;\n    }\n    suma_promedios = suma_promedios + promedio;\n    suma_cuadrados = suma_cuadrados + promedio ^ 2;\n\n    // ----- VISTA: fila del alumno -----\n    imprimir(nombre);\n    imprimir(promedio);\n    imprimir(estado);\n    registrar(nombre, edad, promedio);\n    // El optimizador propaga constantes por bloque básico: el MIENTRAS abre un\n    // bloque nuevo y aquí no sabe que modo_depuracion vale 0, así que conserva el SI.\n    SI (modo_depuracion == 1) {\n        imprimir(\"depuración: práctica, parcial y final\");\n        imprimir(practica);\n        imprimir(parcial);\n        imprimir(final);\n    }\n\n    // ----- CONTROLADOR: avanzar al siguiente alumno -----\n    alumno = alumno + 1;\n}\n\n// ================= CONTROLADOR: estadísticas del aula =================\nmedia = suma_promedios / total_alumnos;\ndesviacion = raiz(suma_cuadrados / total_alumnos - media ^ 2);\nrango = mejor_nota - menor_nota;\nporcentaje_aprobados = aprobados * 100 / total_alumnos;\nSI (aprobados == total_alumnos) {\n    mensaje = \"Todo el aula aprobó\";\n}\nSINO {\n    mensaje = \"Hay alumnos que necesitan reforzamiento\";\n}\n\n// ================= VISTA: resumen =================\nimprimir(\"--------------------------------------\");\nimprimir(\"Promedio del aula:\");\nimprimir(media);\nimprimir(\"Desviación estándar:\");\nimprimir(desviacion);\nimprimir(\"Mejor alumno:\");\nimprimir(mejor_nombre);\nimprimir(\"Rango de notas:\");\nimprimir(rango);\nimprimir(\"Aprobados, sustitutorio y desaprobados:\");\nimprimir(aprobados);\nimprimir(sustitutorios);\nimprimir(desaprobados);\nimprimir(\"Porcentaje de aprobados:\");\nimprimir(porcentaje_aprobados);\nimprimir(mensaje);\nFIN\n",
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
    codigo: "INICIO\n// Prueba 5: errores semánticos\nnombre = \"Miguel\";\nnota = 15;\nnombre = 20;\ntotal = nota + \"puntos\";\nimprimir(promedio);\nimprimir(bono);\nbono = 2;\nSI (nombre >= 11) {\n    imprimir(\"APROBADO\");\n}\nregistrar(nombre, 15.5, 20);\nFIN\n",
  },
  {
    id: "todos-los-errores",
    titulo: "Todos los errores, fase por fase",
    resumen: "Un error por fase: léxico, sintáctico, semántico, ejecución y límite. Corrige el que se marca, vuelve a ejecutar y aparece el de la fase siguiente.",
    concepto: "léxico · sintáctico · semántico · ejecución · límite",
    tinta: "fucsia",
    codigo: "INICIO\n// Todos los errores, fase por fase.\n// El compilador revisa el programa por fases y se detiene en la primera\n// que falla. Ejecuta, corrige solo el error marcado y vuelve a ejecutar:\n// aparecerá el error de la fase siguiente.\n//   1. Léxico: en «precio = 3.;» falta el dígito decimal; escribe 3.5\n//   2. Sintáctico: falta el ; al final de «cantidad = 4»\n//   3. Semántico: «\"4\"» es texto; multiplica por cantidad\n//   4. Ejecución: divisor vale 0; cámbialo por 2\n//   5. Límite: el MIENTRAS nunca termina; quita las // de «i = i + 1;»\nprecio = 3.;\ncantidad = 4\ntotal = precio * \"4\";\ndivisor = 0;\nimprimir(total / divisor);\ni = 1;\nMIENTRAS (i <= 3) {\n    imprimir(i);\n    // i = i + 1;\n}\nFIN\n",
  },
  {
    id: "temporales",
    titulo: "Temporales y cuádruplas",
    resumen: "La fórmula general de segundo grado: cada operación parcial recibe un temporal tN. Son 24 cuádruplas y el plegado deja 3.",
    concepto: "TAC · temporales · cuádruplas",
    tinta: "celeste",
    codigo: "INICIO\n// Temporales y cuádruplas: la fórmula general de segundo grado.\n// En «Código intermedio» cada operación parcial recibe un temporal tN\n// y se guarda como una cuádrupla (operador, arg1, arg2, resultado).\n// x² - 5x + 6 = 0 tiene raíces 3 y 2.\na = 1;\nb = -5;\nc = 6;\ndiscriminante = b ^ 2 - 4 * a * c;\nx1 = (-b + raiz(discriminante)) / (2 * a);\nx2 = (-b - raiz(discriminante)) / (2 * a);\nimprimir(discriminante);\nimprimir(x1);\nimprimir(x2);\nFIN\n",
  },
  {
    id: "codigo-muerto-cadena",
    titulo: "Código muerto en cadena",
    resumen: "triple nadie lo lee y al quitarlo muere doble; un SINO, un MIENTRAS y un SI que nunca se alcanzan. De 26 cuádruplas quedan 2.",
    concepto: "código muerto · inalcanzable",
    tinta: "verde",
    codigo: "INICIO\n// Código muerto en cadena y código inalcanzable.\n// Mira «Optimización»: cada técnica deja su lista de cuádruplas.\nbase = 8;\ndoble = base * 2;\ntriple = doble + base;      // nadie lee triple: muere, y después doble\nmensaje = \"borrador\";\nmensaje = \"final\";          // la primera asignación se sobrescribe\nmodo = 1;\nSI (modo == 1) {\n    imprimir(mensaje);\n}\nSINO {\n    imprimir(\"este SINO no se alcanza\");\n}\nMIENTRAS (2 < 1) {\n    imprimir(\"este MIENTRAS nunca entra\");\n}\nSI (base > 100) {\n    imprimir(\"tampoco este SI\");\n}\nimprimir(base);\nFIN\n",
  },
  {
    id: "bytecode",
    titulo: "Python Bytecode paso a paso",
    resumen: "Factorial de 5 con un MIENTRAS. Las etiquetas de las cuádruplas se vuelven bloques de un despachador y dis muestra el bytecode.",
    concepto: "Python Bytecode · dis",
    tinta: "amarillo",
    codigo: "INICIO\n// Python Bytecode: el generador recibe solo las cuádruplas optimizadas.\n// Cada etiqueta Ln se vuelve un bloque de un despachador\n// «while etiqueta != 'FIN'»; compile() produce el objeto de código\n// y dis muestra sus instrucciones. 5! = 120.\nn = 5;\nfactorial = 1;\nMIENTRAS (n > 1) {\n    factorial = factorial * n;\n    n = n - 1;\n}\nimprimir(factorial);\nFIN\n",
  },
  {
    id: "advertencias",
    titulo: "Advertencias semánticas",
    resumen: "El programa se ejecuta, pero el análisis semántico avisa de una variable que podría no tener valor y de otra que nunca se usa.",
    concepto: "análisis semántico · advertencias",
    tinta: "naranja",
    codigo: "INICIO\n// Advertencias semánticas: el programa se ejecuta, pero el análisis\n// semántico avisa de lo que podría fallar con otros datos.\nnota = 15;\nSI (nota >= 11) {\n    bono = 2;\n}\nsobrante = 7;\nimprimir(nota + bono);\nFIN\n",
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
    titulo: "Registro de los integrantes",
    resumen: "registrar(cadena, entero, decimal) agrega filas al panel Registros. Los tipos se respetan sin convertir.",
    concepto: "registrar",
    tinta: "celeste",
    codigo:
      'INICIO\nregistrar("Cristian Gutierrez", 20, 15.5);\nregistrar("Mario Muñoz", 21, 17.8);\nregistrar("Juan Diego Pachas", 20, 16.0);\nregistrar("Angielina Soto", 19, 18.5);\nregistrar("Miguel Vivar", 22, 13.0);\nFIN\n',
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
