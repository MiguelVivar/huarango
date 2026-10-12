"""Contrato del helper de demo; ejecutar con python -m unittest discover -s scripts."""
import argparse
import contextlib
import io
import json
import unittest
from unittest.mock import patch

import demo


class TestDemo(unittest.TestCase):
    def test_puerto_rechaza_valores_fuera_de_rango(self):
        for puerto in ('0', '65536', '-1'):
            with self.subTest(puerto=puerto), self.assertRaises(argparse.ArgumentTypeError):
                demo.puerto_valido(puerto)
        self.assertEqual(demo.puerto_valido('3210'), 3210)

    def test_compose_limita_operacion_al_proyecto_elegido(self):
        args = argparse.Namespace(puerto=3210, proyecto='huarango-entrega')
        with patch('demo.subprocess.run') as ejecutar:
            demo.compose(args, ['down'])
        llamada = ejecutar.call_args
        self.assertEqual(llamada.args[0][-3:], ['-p', 'huarango-entrega', 'down'])
        self.assertEqual(llamada.kwargs['env']['PUERTO'], '3210')
        self.assertTrue(llamada.kwargs['check'])

    def test_consultar_envia_codigo_utf8_y_timeout(self):
        payload = {'codigo': 'INICIO\nimprimir("Perú");\nFIN'}
        with patch('demo.urllib.request.urlopen') as abrir:
            abrir.return_value.__enter__.return_value.read.return_value = b'{"exito":true}'
            self.assertEqual(demo.consultar(3210, '/api/ejecutar', payload), {'exito': True})
        solicitud = abrir.call_args.args[0]
        self.assertEqual(solicitud.full_url, 'http://127.0.0.1:3210/api/ejecutar')
        self.assertEqual(json.loads(solicitud.data), payload)
        self.assertEqual(abrir.call_args.kwargs['timeout'], 15)

    def test_verificacion_rechaza_salud_invalida(self):
        with patch('demo.consultar', return_value={'estado': 'otro'}), self.assertRaises(RuntimeError):
            demo.verificar(3210)

    def test_arranque_sin_build_no_descarga(self):
        with patch('sys.argv', ['demo.py', 'iniciar', '--sin-build']), patch('demo.compose') as compose, \
                patch('demo.verificar'), contextlib.redirect_stdout(io.StringIO()):
            demo.main()
        opciones = compose.call_args.args[1]
        self.assertIn('--no-build', opciones)
        self.assertIn('--pull', opciones)
        self.assertEqual(opciones[opciones.index('--pull') + 1], 'never')
        self.assertNotIn('--build', opciones)

    def test_detener_no_toca_otros_proyectos(self):
        with patch('sys.argv', ['demo.py', 'detener']), patch('demo.compose') as compose:
            demo.main()
        self.assertEqual(compose.call_args.args[0].proyecto, 'huarango-entrega')
        self.assertEqual(compose.call_args.args[1], ['down'])


if __name__ == '__main__':
    unittest.main()
