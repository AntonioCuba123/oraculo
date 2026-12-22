// Costo fijo, punto de equilibrio y recurrencia de clientes (solo comando precio).
//
// Todo es opcional y lo da quien ejecuta: oraculo no trae valores. Lo calcula prezzio; aqui solo se muestra.
// Los resultados salen en el precio que maximiza la utilidad del primer periodo (best.profit) y,
// si hay recurrencia, tambien en el que maximiza la utilidad en el horizonte (best.lifetime).

const { money, f1 } = require('./formato');

const HORIZONTE_PREZZIO = 12; // meses; es el defecto documentado en la ayuda de prezzio, no un dato del usuario

// Lineas de supuestos que dio el usuario. Devuelve [] si no dio ninguno.
function lineasSupuestos(opts) {
  const L = [];
  if (opts['fixed-cost'] !== undefined) L.push(`- Costo fijo: ${money(Number(opts['fixed-cost']))}`);
  if (opts['market-size'] !== undefined) L.push(`- Clientes potenciales: ${opts['market-size']}`);
  if (opts.churn !== undefined) {
    L.push(`- Clientes que se van cada mes (churn): ${f1(Number(opts.churn) * 100)}%`);
    L.push(`- Horizonte: ${opts.horizon !== undefined ? `${opts.horizon} meses` : `${HORIZONTE_PREZZIO} meses (defecto de prezzio, no es dato tuyo)`}`);
  }
  if (opts.cac !== undefined) L.push(`- Costo de conseguir cada cliente (CAC): ${money(Number(opts.cac))}`);
  return L;
}

function lineasValorEnElTiempo(opts, lt, titulo) {
  const L = [titulo];
  L.push(`  Valor por comprador en el horizonte (LTV): ${money(lt.ltv)}; permanece ${f1(lt.expectedMonths)} meses en promedio`);
  L.push(`  Utilidad por cliente potencial en el horizonte: ${money(lt.profitPerCustomer)}`);
  if (opts.cac !== undefined) {
    const rel = lt.ltvToCac === null ? 'adquisicion gratis' : `LTV/CAC ${f1(lt.ltvToCac)}`;
    const pay = lt.paybackMonths === null ? 'no se recupera dentro del horizonte'
      : lt.paybackMonths === 0 ? 'se recupera en el primer periodo'
        : `se recupera en ${lt.paybackMonths} mes(es)`;
    L.push(`  CAC ${money(Number(opts.cac))}: ${rel}; ${pay}`);
  }
  if (opts['market-size'] !== undefined && lt.netProfit !== undefined) {
    L.push(`  Utilidad neta en el horizonte con ${opts['market-size']} clientes potenciales y el costo fijo: ${money(lt.netProfit)}`);
  }
  return L;
}

// Devuelve { lineas, avisos } para el reporte de precio. Si el usuario no dio nada de esto, no devuelve nada.
function resultados(opts, result) {
  const hayFijo = opts['fixed-cost'] !== undefined;
  const hayChurn = opts.churn !== undefined;
  if (!hayFijo && !hayChurn && opts['market-size'] === undefined) return { lineas: [], avisos: [] };
  const L = ['--- Costo fijo y recurrencia (supuestos tuyos, opcionales) ---'];
  const avisos = [];
  const p = result.best.profit;
  L.push(`En el precio que maximiza la utilidad (${money(p.price)}):`);

  if (hayFijo) {
    L.push(p.breakEvenUnits === null || p.breakEvenUnits === undefined
      ? '- Punto de equilibrio: no definido (con margen unitario no positivo no hay punto de equilibrio)'
      : `- Punto de equilibrio: ${p.breakEvenUnits} unidades para cubrir el costo fijo`);
  }
  if (opts['market-size'] !== undefined) {
    if (p.expectedBuyers !== undefined) {
      L.push(`- Compradores esperados: ${f1(p.expectedBuyers)} de ${opts['market-size']} clientes potenciales`);
    }
    if (hayFijo && p.expectedNetProfit !== undefined) {
      L.push(`- Utilidad neta esperada: ${money(p.expectedNetProfit)} (utilidad por cliente x clientes potenciales - costo fijo)`);
      L.push(`- ${p.breaksEven ? 'Cubre' : 'NO cubre'} el costo fijo; lo cubre en ${f1((p.probBreakEven || 0) * 100)}% de las cohortes simuladas`);
      if (!p.breaksEven) avisos.push('Con estos supuestos el precio que maximiza la utilidad no cubre el costo fijo.');
    }
  } else if (hayFijo) {
    avisos.push('Con --fixed-cost pero sin --market-size no se compara el punto de equilibrio con los compradores esperados: agrega --market-size.');
  }

  if (hayChurn) {
    if (p.lifetime) L.push(...lineasValorEnElTiempo(opts, p.lifetime, '- Con recurrencia:'));
    const b = result.best.lifetime;
    if (b && b.lifetime && Math.abs(b.price - p.price) > 1e-9) {
      L.push(`- El precio que maximiza la utilidad en el horizonte es otro: ${money(b.price)}`);
      L.push(...lineasValorEnElTiempo(opts, b.lifetime, `  En ${money(b.price)}:`));
    }
    if (opts.horizon === undefined) avisos.push(`El horizonte (${HORIZONTE_PREZZIO} meses) es el defecto de prezzio, no un dato tuyo: define --horizon.`);
    if (p.lifetime && p.lifetime.ltvToCac !== null && p.lifetime.ltvToCac !== undefined && p.lifetime.ltvToCac < 1) {
      avisos.push('LTV/CAC menor que 1: cada comprador cuesta mas de lo que devuelve en el horizonte.');
    }
  }

  L.push('Lectura: son resultados de la simulacion con tus supuestos; no predicen ventas. El umbral, la sensibilidad, el cruce y los escenarios de este reporte usan la utilidad por cliente del primer periodo, sin costo fijo ni recurrencia.');
  L.push('');
  return { lineas: L, avisos };
}

module.exports = { lineasSupuestos, resultados, HORIZONTE_PREZZIO };
