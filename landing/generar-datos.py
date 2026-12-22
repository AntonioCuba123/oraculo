# Regenera datos.js con la curva de demanda que calcula el simulador de ORACULO.
import json, subprocess
salida = subprocess.run(['node', 'motor/prezzio/src/cli.js', 'sweep', '19', '39', '--wtp', '20,45', '--cost', '16',
    '--runs', '100', '--seed', '1', '--json'], cwd='..', capture_output=True, text=True,
    encoding='utf-8', check=True).stdout
puntos = json.loads(salida[salida.index('{'):])['points']
curva = [[p['price'], round(p['pmfScore'] / 100, 6)] for p in puntos]
open('datos.js', 'w', encoding='utf-8', newline='\n').write('window.CURVA = ' + json.dumps(curva) + ';\n')
print(len(curva), 'precios')
