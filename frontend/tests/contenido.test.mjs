import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import { buscarEjemplo } from '../src/lib/contenido.ts';

test('el caso desaprobado oficial está disponible sin alterar el integrador aprobado', () => {
  const aprobado = buscarEjemplo('integrador');
  const desaprobado = buscarEjemplo('integrador-desaprobado');
  assert.ok(aprobado);
  assert.ok(desaprobado);
  assert.match(desaprobado.resumen, /sección 8/);
  for (const [nombre, valor] of [['nota1', 8], ['nota2', 10], ['parcial', 9], ['final', 7]]) {
    assert.ok(desaprobado.codigo.includes(`${nombre} = ${valor};`));
  }
  assert.ok(aprobado.codigo.includes('nota1 = 15;'));
  assert.ok(aprobado.codigo.includes('final = 17;'));
  for (const programa of [aprobado.codigo, desaprobado.codigo]) {
    assert.match(programa, /^INICIO\n/);
    assert.ok(programa.includes('MIENTRAS (continuar == 1)'));
    assert.ok(programa.includes('SI (promedio >= 11)'));
    assert.ok(programa.includes('SINO'));
    assert.ok(programa.includes('continuar = 0;'));
    assert.match(programa, /FIN\n?$/);
  }
});

test('las cinco pruebas obligatorias del 2.º parcial son idénticas a los archivos de ejemplos/', () => {
  const pruebas = {
    'prueba-aritmetica': '09-aritmetica-asignaciones.hua',
    'prueba-si-sino': '10-si-sino.hua',
    'prueba-constantes': '11-plegado-propagacion.hua',
    'prueba-codigo-muerto': '12-codigo-muerto.hua',
    'prueba-semantica': '13-errores-semanticos.hua',
  };
  for (const [id, archivo] of Object.entries(pruebas)) {
    const ejemplo = buscarEjemplo(id);
    assert.ok(ejemplo, id);
    const texto = readFileSync(new URL(`../../ejemplos/${archivo}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
    assert.equal(ejemplo.codigo, texto, archivo);
  }
});
