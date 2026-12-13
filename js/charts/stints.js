/* ═══════════════════════════════════════════════════════════════════
   CHARTS: ESTÁGIOS (stints) DE PNEUS POR PILOTO, COM DEGRADAÇÃO
   Extraído do index.html (Fase 2, passo 15). Corpo da função idêntico ao original.
   ═══════════════════════════════════════════════════════════════════ */

import { computeStints } from '../core/statistics.js';
import { isSupportDriver } from '../core/classification.js';
import { t } from '../i18n/index.js';
import { esc, fmtLapTime } from '../utils/format.js';

export function renderStints(s){
  const wrap = document.createElement('div');
  const finishers = s.drivers.filter(d => !isSupportDriver(d) && !/dnf|dq|dsq/i.test(d.status || '') && d.laps.length > 0);
  if (!finishers.length){
    wrap.innerHTML = '<div class="empty">' + t('stint.none') + '</div>';
    return wrap;
  }
  const card = document.createElement('div');
  card.className = 'chartCard';
  card.innerHTML = '<div class="chartTitle">' + t('stint.title') + '</div>' +
    '<span class="hint" style="display:block;margin-bottom:12px;">' + t('stint.hint') + '</span>';

  finishers.forEach(d=>{
    const stints = computeStints(d);
    if (!stints.length) return;
    const block = document.createElement('div');
    block.className = 'stintBlock';
    const header = document.createElement('div');
    header.className = 'stintHeader';
    header.innerHTML = `<span>${esc(d.name)}</span><span style="font-size:11px;color:var(--muted);font-weight:400">${stints.length} ${stints.length>1?t('stint.words'):t('stint.word')}</span>`;
    block.appendChild(header);

    const hdrRow = document.createElement('div');
    hdrRow.className = 'stintRow';
    hdrRow.innerHTML = `
      <div class="hdr">${t('stint.th.stint')}</div>
      <div class="hdr">${t('stint.th.laps')}</div>
      <div class="hdr">${t('stint.th.n')}</div>
      <div class="hdr">${t('stint.th.best')}</div>
      <div class="hdr">${t('stint.th.avg')}</div>
      <div class="hdr">${t('stint.th.deg')}</div>
    `;
    block.appendChild(hdrRow);

    stints.forEach(st => {
      const row = document.createElement('div');
      row.className = 'stintRow';
      const degText = st.degradation === null ? '-' : `${st.degradation >= 0 ? '+' : ''}${st.degradation.toFixed(3)}${t('stint.perLap')}`;
      const degCls = st.degradation === null ? '' : (st.degradation < 0.05 ? 'degGood' : (st.degradation > 0.2 ? 'degBad' : ''));
      row.innerHTML = `
        <div class="stintName">S${st.index}</div>
        <div>V${st.fromLap} → V${st.toLap}</div>
        <div>${st.count}</div>
        <div>${st.best !== null ? fmtLapTime(st.best) : '-'}</div>
        <div>${st.avg !== null ? fmtLapTime(st.avg) : '-'}</div>
        <div class="${degCls}">${degText}</div>
      `;
      block.appendChild(row);
    });
    card.appendChild(block);
  });

  wrap.appendChild(card);
  return wrap;
}
