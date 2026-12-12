/* ═══════════════════════════════════════════════════════════════════
   CHARTS: PIT STOPS (tempo perdido nos boxes por piloto)
   Extraído do index.html (Fase 2, passo 16). Corpo da função idêntico ao original.
   ═══════════════════════════════════════════════════════════════════ */

import { computePitStops } from '../core/statistics.js';
import { isSupportDriver } from '../core/classification.js';
import { esc, fmtLapTime } from '../utils/format.js';

export function renderPitStops(s){
  const wrap = document.createElement('div');
  const finishers = s.drivers.filter(d => !isSupportDriver(d) && !/dnf|dq|dsq/i.test(d.status || '') && d.laps.length > 0);
  if (!finishers.length){
    wrap.innerHTML = '<div class="empty">Sem pilotos elegíveis com dados suficientes.</div>';
    return wrap;
  }

  const rows = finishers.map(d => {
    const pits = computePitStops(d);
    return {
      name: d.name,
      count: pits.length,
      totalLost: pits.reduce((a,b)=> a + b.lost, 0),
      stops: pits
    };
  }).filter(r => r.count > 0).sort((a,b)=> a.totalLost - b.totalLost);

  const card = document.createElement('div');
  card.className = 'chartCard';
  card.innerHTML = '<div class="chartTitle">⏱️ Tempo de Pit Stop</div>' +
    '<span class="hint" style="display:block;margin-bottom:12px;">Estimativa do tempo perdido em cada parada (Tempo da volta de pit - Média de voltas normais do piloto). <b style="color:var(--accent)">Ordenado por quem perdeu menos tempo total.</b></span>';

  if (!rows.length) {
    card.innerHTML += '<div class="empty">Nenhum pit stop registrado nesta sessão.</div>';
    wrap.appendChild(card);
    return wrap;
  }

  const table = document.createElement('table');
  table.className = 'incTable';
  table.innerHTML = `<thead><tr><th>Piloto</th><th>Paradas</th><th>Tempo Total Perdido</th><th>Detalhes</th></tr></thead>`;
  const tbody = document.createElement('tbody');

  rows.forEach(r => {
    const tr = document.createElement('tr');
    const detailHtml = r.stops.map(st => 
      `<span class="lapPill" style="margin-right:4px;" data-tooltip="Tempo da volta: ${fmtLapTime(st.time)}">V${st.lap}: +${st.lost.toFixed(1)}s</span>`
    ).join('');
    
    tr.innerHTML = `
      <td><b>${esc(r.name)}</b></td>
      <td>${r.count}</td>
      <td><b style="color:var(--danger)">+${fmtLapTime(r.totalLost)}</b></td>
      <td>${detailHtml}</td>
    `;
    tbody.appendChild(tr);
  });
  table.appendChild(tbody);
  card.appendChild(table);
  wrap.appendChild(card);
  return wrap;
}
