/* ═══════════════════════════════════════════════════════════════════
   CHARTS: PIT STOPS (tempo perdido nos boxes por piloto)
   Extraído do index.html (Fase 2, passo 16). Corpo da função idêntico ao original.
   ═══════════════════════════════════════════════════════════════════ */

import { computePitStops } from '../core/statistics.js';
import { isSupportDriver } from '../core/classification.js';
import { t } from '../i18n/index.js';
import { esc, fmtLapTime } from '../utils/format.js';

export function renderPitStops(s){
  const wrap = document.createElement('div');
  const finishers = s.drivers.filter(d => !isSupportDriver(d) && !/dnf|dq|dsq/i.test(d.status || '') && d.laps.length > 0);
  if (!finishers.length){
    wrap.innerHTML = '<div class="empty">' + t('pit.noEligible') + '</div>';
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
  card.innerHTML = '<div class="chartTitle">' + t('pit.title') + '</div>' +
    '<span class="hint" style="display:block;margin-bottom:12px;">' + t('pit.hint') + '</span>';

  if (!rows.length) {
    card.innerHTML += '<div class="empty">' + t('pit.none') + '</div>';
    wrap.appendChild(card);
    return wrap;
  }

  const table = document.createElement('table');
  table.className = 'incTable';
  table.innerHTML = `<thead><tr><th>${t('common.driver')}</th><th>${t('pit.th.stops')}</th><th>${t('pit.th.total')}</th><th>${t('pit.th.details')}</th></tr></thead>`;
  const tbody = document.createElement('tbody');

  rows.forEach(r => {
    const tr = document.createElement('tr');
    const detailHtml = r.stops.map(st => 
      `<span class="lapPill" style="margin-right:4px;" data-tooltip="${t('pit.lapTime', { t: fmtLapTime(st.time) })}">V${st.lap}: +${st.lost.toFixed(1)}s</span>`
    ).join('');
    
    tr.innerHTML = `
      <td><b>${esc(r.name)}</b></td>
      <td>${r.count}</td>
      <td><b class="txt-danger">+${fmtLapTime(r.totalLost)}</b></td>
      <td>${detailHtml}</td>
    `;
    tbody.appendChild(tr);
  });
  table.appendChild(tbody);
  card.appendChild(table);
  wrap.appendChild(card);
  return wrap;
}
