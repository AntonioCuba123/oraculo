// La voz de ORACULO (--voz): un resumen corto, con su estilo, escrito en pantalla y leido en voz alta
// con la voz que ya trae la computadora. No cambia ninguna cifra ni decide: solo como se dicen.

const fs = require('fs');
const childProcess = require('child_process');

const sinTildes = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[\u00bf\u00a1]/g, '');
const soles = (v) => {
  const [entero, centimos] = Math.abs(v).toFixed(2).split('.');
  return `${v < 0 ? 'menos ' : ''}${entero} soles${centimos === '00' ? '' : ` con ${Number(centimos)}`}`;
};

function frasesPrecio({ precio, neta }) {
  return [`Con lo que me contaste, el precio que más deja es ${soles(precio)}.`,
    ...(neta === undefined ? [] : [neta < 0 ? `Aun así, perderías ${soles(-neta)} al mes.` : `Te quedarían ${soles(neta)} al mes.`]),
    'Pero eso salió de tus números. Dime: ¿los sabes, o los supones?'];
}

// e: { compraron, personas, minimo, precio, supuestos, primero, replicas, concluyente }
function frasesExperimento(e) {
  if (e.compraron === undefined) {
    return [`Me diste ${e.supuestos} ${e.supuestos === 1 ? 'supuesto' : 'supuestos'}.${e.primero ? ` El que más pesa: ${e.primero.toLowerCase()}.` : ''}`,
      `Tu regla: que compren al menos ${e.minimo} de ${e.personas} a ${soles(e.precio)}.`,
      'Escríbela antes de probar, y no la muevas.'];
  }
  const cumple = e.compraron >= e.minimo;
  return [`Compraron ${e.compraron} de ${e.personas}. Tu regla pedía ${e.minimo}: ${cumple ? 'se cumple' : 'no se cumple'}.`,
    ...(e.concluyente ? [] : ['Ojo: con esta muestra, todavía no es concluyente.']),
    ...(e.replicas === null || e.replicas === undefined ? [] : [`Con lo aprendido, llegas a tu meta en ${e.replicas} de cada 100 réplicas.`]),
    cumple ? 'Buena señal. No la confundas con certeza.' : 'No muevas la regla para que te dé la razón.',
    'La decisión es tuya.'];
}

const enWsl = () => process.platform === 'linux' && /microsoft/i.test(fs.existsSync('/proc/version') ? fs.readFileSync('/proc/version', 'utf8') : '');

// Voz de varon en espanol (en Windows, Raul) a 1.2x. Si no la hay, se usa la que haya en espanol.
const VELOCIDAD = 1.2;

// El texto viaja en base64 por la entrada estandar: nunca forma parte del comando.
const GUION_WINDOWS = `
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null = [Windows.Media.SpeechSynthesis.SpeechSynthesizer,Windows.Media.SpeechSynthesis,ContentType=WindowsRuntime]
$texto = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String([Console]::In.ReadLine()))
$voz = New-Object Windows.Media.SpeechSynthesis.SpeechSynthesizer
$es = @([Windows.Media.SpeechSynthesis.SpeechSynthesizer]::AllVoices | Where-Object { $_.Language -like 'es*' })
$varon = @($es | Where-Object { $_.Gender -eq 'Male' })
if ($varon.Count) { $voz.Voice = $varon[0] } elseif ($es.Count) { $voz.Voice = $es[0]; Write-Output 'SIN_VARON' } else { Write-Output 'SIN_ESPANOL' }
$voz.Options.SpeakingRate = ${VELOCIDAD}
$comoTarea = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.IsGenericMethod -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -like 'IAsyncOperation*' })[0]
$tarea = $comoTarea.MakeGenericMethod([Windows.Media.SpeechSynthesis.SpeechSynthesisStream]).Invoke($null, @($voz.SynthesizeTextToStreamAsync($texto)))
$tarea.Wait()
$audio = [System.IO.WindowsRuntimeStreamExtensions]::AsStreamForRead($tarea.Result)
(New-Object System.Media.SoundPlayer $audio).PlaySync()
`;

const AVISOS = {
  SIN_VARON: 'No hay voz de varon en espanol: se uso otra. Agregala en Configuracion > Hora e idioma > Voz.',
  SIN_ESPANOL: 'Windows no tiene una voz en espanol: agregala en Configuracion > Hora e idioma > Voz.'
};

// Devuelve un aviso si no pudo hablar bien; undefined si todo salio bien. Nunca hace fallar el comando.
function hablar(texto, ejecutar = childProcess.execFileSync) {
  const opciones = { encoding: 'utf8', timeout: 90000, stdio: ['pipe', 'pipe', 'ignore'] };
  if (process.platform === 'win32' || enWsl()) {
    try {
      const salida = ejecutar('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', GUION_WINDOWS],
        { ...opciones, input: `${Buffer.from(texto, 'utf8').toString('base64')}\n` });
      return AVISOS[String(salida).trim()];
    } catch (e) {
      return 'No pude reproducir la voz en esta computadora.';
    }
  }
  const programas = process.platform === 'darwin'
    ? [['say', ['-v', 'Juan', '-r', '210']], ['say', ['-r', '210']]]
    : [['spd-say', ['--wait', '-l', 'es', '-t', 'male1', '-r', '20']], ['espeak-ng', ['-v', 'es', '-s', '210']], ['espeak', ['-v', 'es', '-s', '210']]];
  for (const [programa, args] of programas) {
    try {
      ejecutar(programa, [...args, texto], opciones);
      return undefined;
    } catch (e) { /* se prueba el siguiente */ }
  }
  return process.platform === 'darwin' ? 'No pude reproducir la voz en esta computadora.' : 'Para oir la voz en Linux instala espeak-ng.';
}

// Las frases quedan pendientes hasta que el reporte este en pantalla.
let pendientes;
const preparar = (frases) => { pendientes = frases; };
function soltar(decir = hablar) {
  if (!pendientes) return;
  const frases = pendientes;
  pendientes = undefined;
  console.log(['', '--- El oraculo dice ---', ...frases.map((f) => `  ${sinTildes(f)}`)].join('\n'));
  const aviso = decir(frases.join(' '));
  if (aviso) console.log(`(${aviso})`);
}

module.exports = { frasesPrecio, frasesExperimento, hablar, preparar, soltar, soles };
