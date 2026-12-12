/* ═══════════════════════════════════════════════════════════════════
   Extraído do index.html (Fase 2, lote final): penalties.js
   Corpo das funções idêntico ao original (estado e referências vêm por import).
   ═══════════════════════════════════════════════════════════════════ */

import { summarizePenalties } from '../../core/penalties.js';
import { esc, fmtRaceClock } from '../../utils/format.js';

export function renderPenalties(s){
  const wrap = document.createElement('div');
  if (!s.penalties || !s.penalties.length){
    wrap.innerHTML = '<div class="empty">Nenhuma penalidade registrada nesta sessão.</div>';
    return wrap;
  }
  const summaryRows = summarizePenalties(s);
  if (!summaryRows.length){
    wrap.innerHTML = '<div class="empty">Penalidades registradas mas não reconhecidas no formato esperado.</div>';
    return wrap;
  }
  const card = document.createElement('div');
  card.className='chartCard';
  card.innerHTML = '<div class="chartTitle">🚨 Penalidades aplicadas</div>' +
    '<span class="hint" style="display:block;margin-bottom:12px;">Detectadas pelo elemento <code>&lt;Penalty&gt;</code> do log. Status inferido cruzando "received" / "served" / remoção pelo fiscal.</span>';
  const table = document.createElement('table');
  table.className='incTable';
  table.innerHTML = `<thead><tr><th>Tempo</th><th>Piloto</th><th>Tipo</th><th>Duração</th><th>Status</th></tr></thead>`;
  const tbody = document.createElement('tbody');
  summaryRows.forEach(r=>{
    const statusMap = {
      applied:   {cls:'applied',   label:'⏳ Aplicada'},
      served:    {cls:'served',    label:'✓ Cumprida'},
      cancelled: {cls:'cancelled', label:'⊘ Anulada'}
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
