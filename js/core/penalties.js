/* ═══════════════════════════════════════════════════════════════════
   CORE: PENALIDADES (resumo por piloto e status: aplicada, cumprida ou cancelada)
   Extraído do index.html (Fase 2, passo 8). Corpo da função idêntico ao original.
   ═══════════════════════════════════════════════════════════════════ */

/* [FEATURE 1] Resumo de penalidades por piloto */
export function summarizePenalties(s){
  if (!s.penalties || !s.penalties.length) return [];
  const byDriver = {};
  s.penalties.forEach(p => {
    if (!byDriver[p.driver]) byDriver[p.driver] = {received: [], served: [], cancelled: 0};
    if (p.action === 'received') byDriver[p.driver].received.push(p);
    else if (p.action === 'served') byDriver[p.driver].served.push(p);
  });
  s.chat.forEach(c => {
    const m = c.raw.match(/Drive Thru penalidade removida pelo fiscal do\s*:\s*(.+)/i);
    if (m){
      const driver = m[1].trim();
      if (byDriver[driver]) byDriver[driver].cancelled++;
    }
  });
  // Construir linhas: cada "received" gera uma linha com status
  const rows = [];
  Object.entries(byDriver).forEach(([driver, info])=>{
    info.received.forEach(rec => {
      const hasServed = info.served.some(sv => sv.type === rec.type);
      const status = info.cancelled > 0 ? 'cancelled' : (hasServed ? 'served' : 'applied');
      rows.push({
        et: rec.et, driver, type: rec.type,
        duration: rec.durationSec ? `${rec.durationSec}s` : (rec.durationLaps ? `${rec.durationLaps} voltas` : '-'),
        status
      });
    });
  });
  return rows.sort((a,b)=> a.et - b.et);
}
