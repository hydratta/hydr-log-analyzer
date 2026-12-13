/* ═══════════════════════════════════════════════════════════════════
   Extraído do index.html (Fase 2, lote final): compare.js
   Corpo das funções idêntico ao original (estado e referências vêm por import).
   ═══════════════════════════════════════════════════════════════════ */

import { computeSessionRecords, isSupportDriver } from '../../core/classification.js';
import { abrirOverlay, fecharOverlay } from '../a11y.js';
import { computeConsistency, parseLapSeconds } from '../../core/statistics.js';
import { state } from '../../state.js';
import { esc, fmtLapTime } from '../../utils/format.js';
import { compareModalControls, compareModalGrid, compareModalOverlay, compareModalSubtitle } from '../refs.js';
import { aidsBadgesHtml } from '../tables/laps.js';
import { t } from '../../i18n/index.js';

export function openCompareModal(s){
  state.compareSession = s;
  compareModalSubtitle.textContent = 'Sessão: ' + s.label;
  const eligible = s.drivers.filter(d => !isSupportDriver(d));
  if (eligible.length < 2){
    compareModalControls.innerHTML = '<div class="empty">Esta sessão precisa ter pelo menos 2 pilotos competidores para comparar.</div>';
    compareModalGrid.innerHTML = '';
    document.body.style.overflow = 'hidden';
    abrirOverlay(compareModalOverlay, closeCompareModal);
    return;
  }
  const options = eligible.map(d => `<option value="${esc(d.name)}">${esc(d.name)}</option>`).join('');
  compareModalControls.innerHTML = `
    <select id="cmpSelA">${options}</select>
    <span class="vsBadge">VS</span>
    <select id="cmpSelB">${options}</select>
  `;
  const selA = document.getElementById('cmpSelA');
  const selB = document.getElementById('cmpSelB');
  if (eligible.length >= 2) selB.value = eligible[1].name;

  function renderComparison(){
    const nameA = selA.value, nameB = selB.value;
    const dA = eligible.find(d => d.name === nameA);
    const dB = eligible.find(d => d.name === nameB);
    compareModalGrid.innerHTML = '';
    compareModalGrid.appendChild(buildCompareColumn(dA, dB, s));
    compareModalGrid.appendChild(buildCompareColumn(dB, dA, s));
  }
  selA.onchange = renderComparison;
  selB.onchange = renderComparison;
  renderComparison();
  document.body.style.overflow = 'hidden';
  abrirOverlay(compareModalOverlay, closeCompareModal);
}

export function closeCompareModal(){ fecharOverlay(compareModalOverlay); document.body.style.overflow = ''; }

export function buildCompareColumn(d, other, s){
  const col = document.createElement('div');
  col.className = 'compareColumn';

  const totalA = d.laps.map(parseLapSeconds).filter(t => t !== null).reduce((a,b)=>a+b,0);
  const totalB = other.laps.map(parseLapSeconds).filter(t => t !== null).reduce((a,b)=>a+b,0);

  const consA = computeConsistency(d);
  const consB = computeConsistency(other);

  const paces = [d, other].map(x => {
    const times = x.laps.map(parseLapSeconds).filter(t => t !== null);
    return { name: x.name, avg: times.length ? times.reduce((a,b)=>a+b,0)/times.length : null };
  });
  const paceA = paces[0].avg, paceB = paces[1].avg;

  const records = computeSessionRecords(s);
  const bestLapA = parseFloat(d.bestLap);
  const bestLapB = parseFloat(other.bestLap);

  const ledA = d.laps.filter(l => parseInt(l.pos,10) === 1).length;
  const ledB = other.laps.filter(l => parseInt(l.pos,10) === 1).length;

  function row(label, valA, valB, format, preferLower){
    const r = document.createElement('div');
    r.className = 'compareRow';
    const lbl = document.createElement('div'); lbl.className = 'compareRowLabel'; lbl.textContent = label;
    const v = document.createElement('div'); v.className = 'compareRowValue';
    if (valA === null || valA === undefined || valA === '' || (typeof valA === 'number' && isNaN(valA))){
      v.textContent = '-';
    } else {
      v.textContent = format ? format(valA) : String(valA);
      if (valB !== null && valB !== undefined && !isNaN(valA) && !isNaN(valB) && valA !== valB && typeof valA === 'number'){
        v.classList.add(preferLower ? (valA < valB ? 'win' : 'lose') : (valA > valB ? 'win' : 'lose'));
      }
    }
    r.appendChild(lbl); r.appendChild(v);
    return r;
  }
  function sectionTitle(t){
    const el = document.createElement('div');
    el.className = 'compareSectionTitle'; el.textContent = t;
    return el;
  }

  const title = document.createElement('div'); title.className = 'compareColumnTitle'; title.textContent = d.name;
  col.appendChild(title);

  // Cabeçalho: posição, status
  col.appendChild(sectionTitle('Resultado'));
  col.appendChild(row('Posição final', d.position && d.position !== 9999 ? d.position : null, other.position && other.position !== 9999 ? other.position : null, v => 'P' + v, true));
  col.appendChild(row('Grid', parseInt(d.gridPos,10) || null, parseInt(other.gridPos,10) || null, v => 'P' + v, true));
  col.appendChild(row('Status', d.status, other.status, v => v));
  col.appendChild(row(t('common.laps'), parseInt(d.lapsCount,10) || d.laps.length, parseInt(other.lapsCount,10) || other.laps.length, v => String(v), false));

  // Ritmo
  col.appendChild(sectionTitle('Ritmo'));
  col.appendChild(row(t('common.bestLap'), bestLapA, bestLapB, v => fmtLapTime(v), true));
  col.appendChild(row('Pace médio', paceA, paceB, v => fmtLapTime(v), true));
  col.appendChild(row(t('cmp.total'), totalA || null, totalB || null, v => fmtLapTime(v), true));
  col.appendChild(row('Consistência', consA ? consA.pct : null, consB ? consB.pct : null, v => v.toFixed(1) + '%', false));
  col.appendChild(row(t('cmp.ledP1'), ledA, ledB, v => String(v), false));

  // Pits
  col.appendChild(sectionTitle('Pits'));
  col.appendChild(row('Paradas', parseInt(d.pitstops,10) || 0, parseInt(other.pitstops,10) || 0, v => String(v), true));

  // Aids
  col.appendChild(sectionTitle('Assistências'));
  const aidsRow = document.createElement('div');
  aidsRow.className = 'compareRow';
  const aidsLbl = document.createElement('div'); aidsLbl.className = 'compareRowLabel'; aidsLbl.textContent = 'Aids';
  const aidsVal = document.createElement('div'); aidsVal.className = 'compareRowValue'; aidsVal.style.textAlign = 'right';
  aidsVal.innerHTML = aidsBadgesHtml(d.aids);
  aidsRow.appendChild(aidsLbl); aidsRow.appendChild(aidsVal);
  col.appendChild(aidsRow);

  return col;
}
