/* ═══════════════════════════════════════════════════════════════════
   CHARTS: CONSISTÊNCIA DE RITMO (tabela de consistência por piloto)
   Extraído do index.html (Fase 2, passo 11). Corpo da função idêntico ao original.
   ═══════════════════════════════════════════════════════════════════ */

import { isSupportDriver } from '../core/classification.js';
import { computeConsistency } from '../core/statistics.js';
import { t, tn } from '../i18n/index.js';
import { esc, fmtLapTime } from '../utils/format.js';

export function renderConsistency(s){
  const wrap = document.createElement('div');
  const eligibleDrivers = s.drivers.filter(d => !isSupportDriver(d) && !/dnf|dq|dsq/i.test(d.status || ''));
  const excludedRetirees = s.drivers.filter(d => !isSupportDriver(d) && /dnf|dq|dsq/i.test(d.status || ''));
  const rows = eligibleDrivers.map(d=>{
    const c = computeConsistency(d);
    return c ? Object.assign({name:d.name}, c) : null;
  }).filter(Boolean);
  const card = document.createElement('div');
  card.className='chartCard';
  const retireeNote = excludedRetirees.length
    ? `<div class="hint" style="display:block;margin-bottom:10px;padding:8px 12px;background:rgba(255,59,59,.08);border-left:2px solid var(--danger);">⚠️ ${tn('cons.out', excludedRetirees.length)}: ` + excludedRetirees.map(d=>`<b class="txt-text">${esc(d.name)}</b>`).join(', ') + '.</div>'
    : '';
  card.innerHTML = '<div class="chartTitle">' + t('cons.title') + '</div>' +
    '<span class="hint" style="display:block;margin-bottom:10px;">' + t('cons.hint') + '</span>' +
    retireeNote;
  if (!rows.length){
    card.innerHTML += '<div class="empty">' + t('cons.none') + '</div>';
    wrap.appendChild(card); return wrap;
  }
  rows.sort((a,b)=>b.pct-a.pct);
  const tabela = document.createElement('table');
  tabela.className='incTable';
  tabela.innerHTML = '<thead><tr><th>' + t('common.driver') + '</th><th>' + t('cons.th.consist') + '</th><th>' + t('cons.th.best') + '</th><th>' + t('cons.th.avg') + '</th><th>' + t('cons.th.laps') + '</th></tr></thead>';
  const tb = document.createElement('tbody');
  rows.forEach(r=>{
    const color = r.pct>=95 ? 'var(--green)' : (r.pct>=85 ? 'var(--accent2)' : 'var(--danger)');
    tb.insertAdjacentHTML('beforeend', `<tr><td>${esc(r.name)}</td><td><b style="color:${color}">${r.pct.toFixed(2)}%</b></td><td>${fmtLapTime(r.best)}</td><td>${fmtLapTime(r.avgNonBest)}</td><td>${r.count}</td></tr>`);
  });
  tabela.appendChild(tb); card.appendChild(tabela);
  wrap.appendChild(card); return wrap;
}
