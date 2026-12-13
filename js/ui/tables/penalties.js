/* ═══════════════════════════════════════════════════════════════════
   Extraído do index.html (Fase 2, lote final): penalties.js
   Corpo das funções idêntico ao original (estado e referências vêm por import).
   ═══════════════════════════════════════════════════════════════════ */

import { summarizePenalties } from '../../core/penalties.js';
import { esc, fmtRaceClock } from '../../utils/format.js';
import { t } from '../../i18n/index.js';

export function renderPenalties(s){
  const wrap = document.createElement('div');
  if (!s.penalties || !s.penalties.length){
    wrap.innerHTML = '<div class="empty">' + t('pen.none') + '</div>';
    return wrap;
  }
  const summaryRows = summarizePenalties(s);
  if (!summaryRows.length){
    wrap.innerHTML = '<div class="empty">' + t('pen.unrecognized') + '</div>';
    return wrap;
  }
  const card = document.createElement('div');
  card.className='chartCard';
  card.innerHTML = '<div class="chartTitle">' + t('pen.title') + '</div>' +
    '<span class="hint" style="display:block;margin-bottom:12px;">' + t('pen.hint') + '</span>';
  const table = document.createElement('table');
  table.className='incTable';
  table.innerHTML = `<thead><tr><th>${t('pen.th.time')}</th><th>${t('pen.th.driver')}</th><th>${t('pen.th.type')}</th><th>${t('pen.th.duration')}</th><th>${t('pen.th.status')}</th></tr></thead>`;
  const tbody = document.createElement('tbody');
  summaryRows.forEach(r=>{
    const statusMap = {
      applied:   {cls:'applied',   label:t('pen.applied')},
      served:    {cls:'served',    label:t('pen.served')},
      cancelled: {cls:'cancelled', label:t('pen.cancelled')}
    };
    const st = statusMap[r.status] || statusMap.applied;
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${fmtRaceClock(r.et)}</td>
      <td>${esc(r.driver)}</td>
      <td><span class="penTypePill">${esc(r.type)}</span></td>
      <td>${esc(r.duration)}</td>
      <td><span class="penStatusPill ${st.cls}">${st.label}</span></td>
    `;
    tbody.appendChild(tr);
  });
  table.appendChild(tbody);
  card.appendChild(table);
  wrap.appendChild(card);
  return wrap;
}
