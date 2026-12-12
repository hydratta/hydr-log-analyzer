/* ═══════════════════════════════════════════════════════════════════
   Extraído do index.html (Fase 2, lote final): session-comparison.js
   Corpo das funções idêntico ao original (estado e referências vêm por import).
   ═══════════════════════════════════════════════════════════════════ */

import { isSupportDriver } from '../core/classification.js';
import { esc, fmtLapTime } from '../utils/format.js';

export function renderSessionComparison(sessions){
  const wrap = document.createElement('div');
  if (sessions.length < 2){
    wrap.innerHTML = '<div class="empty">É necessário ter pelo menos 2 sessões no arquivo para comparar.</div>';
    return wrap;
  }
  // União de pilotos de todas as sessões (excluindo safety cars)
  const allNames = new Set();
  sessions.forEach(s => s.drivers.forEach(d => { if (!isSupportDriver(d)) allNames.add(d.name); }));
  const names = Array.from(allNames).sort();

  const card = document.createElement('div');
  card.className='chartCard';
  card.innerHTML = '<div class="chartTitle">🔀 Comparação entre sessões</div>' +
    '<span class="hint" style="display:block;margin-bottom:12px;">Melhor volta e posição final de cada piloto em cada sessão. Células vazias = piloto não participou (ou não completou a sessão).</span>';

  const scrollWrap = document.createElement('div');
  scrollWrap.style.cssText = 'overflow-x:auto;';
  const table = document.createElement('table');
  table.className = 'cmpSessionTable';
  const thead = document.createElement('thead');
  const headerTr = document.createElement('tr');
  headerTr.innerHTML = '<th>Piloto</th>' + sessions.map(s => `<th>${esc(s.label)}</th>`).join('');
  thead.appendChild(headerTr);
  table.appendChild(thead);

  const tbody = document.createElement('tbody');
  names.forEach(name => {
    const tr = document.createElement('tr');
    let html = `<td>${esc(name)}</td>`;
    sessions.forEach(s => {
      const d = s.drivers.find(x => x.name === name);
      if (!d){
        html += '<td class="cmpCell" style="color:var(--muted)">-</td>';
        return;
      }
      const bl = parseFloat(d.bestLap);
      const pos = (d.position && d.position !== 9999) ? d.position : null;
      const isDnf = /dnf|dq|dsq/i.test(d.status || '');
      const posStr = pos !== null ? `<span class="cmpPos">P${pos}</span>` : '';
      const timeStr = !isNaN(bl) ? `<span class="cmpTime">${fmtLapTime(bl)}</span>` : '';
      const dnfStr = isDnf ? ' <span style="color:var(--danger);font-size:10px">DNF</span>' : '';
      html += `<td class="cmpCell">${posStr}${timeStr}${dnfStr}</td>`;
    });
    tr.innerHTML = html;
    tbody.appendChild(tr);
  });
  table.appendChild(tbody);
  scrollWrap.appendChild(table);
  card.appendChild(scrollWrap);
  wrap.appendChild(card);
  return wrap;
}
