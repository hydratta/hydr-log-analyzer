/* ═══════════════════════════════════════════════════════════════════
   CHARTS: CONSISTÊNCIA DE RITMO (tabela de consistência por piloto)
   Extraído do index.html (Fase 2, passo 11). Corpo da função idêntico ao original.
   ═══════════════════════════════════════════════════════════════════ */

import { isSupportDriver } from '../core/classification.js';
import { computeConsistency } from '../core/statistics.js';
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
    ? `<div class="hint" style="display:block;margin-bottom:10px;padding:8px 12px;background:rgba(255,59,59,.08);border-left:2px solid var(--danger);">⚠️ ${excludedRetirees.length} piloto${excludedRetirees.length>1?'s':''} fora da análise (abandono/DQ): ` + excludedRetirees.map(d=>`<b style="color:var(--text)">${esc(d.name)}</b>`).join(', ') + '.</div>'
    : '';
  card.innerHTML = '<div class="chartTitle">📈 Consistência de ritmo</div>' +
    '<span class="hint" style="display:block;margin-bottom:10px;">Melhor volta vs. média das demais válidas. Ignora pit, 1ª volta e voltas >21s da melhor. <b style="color:var(--accent)">Só pilotos que cruzaram a bandeirada.</b></span>' +
    retireeNote;
  if (!rows.length){
    card.innerHTML += '<div class="empty">Nenhum piloto elegível com voltas suficientes.</div>';
    wrap.appendChild(card); return wrap;
  }
  rows.sort((a,b)=>b.pct-a.pct);
  const t = document.createElement('table');
  t.className='incTable';
  t.innerHTML = '<thead><tr><th>Piloto</th><th>Consistência</th><th>Melhor volta</th><th>Média (excl. melhor)</th><th>Voltas</th></tr></thead>';
  const tb = document.createElement('tbody');
  rows.forEach(r=>{
    const color = r.pct>=95 ? 'var(--green)' : (r.pct>=85 ? 'var(--accent2)' : 'var(--danger)');
    tb.insertAdjacentHTML('beforeend', `<tr><td>${esc(r.name)}</td><td><b style="color:${color}">${r.pct.toFixed(2)}%</b></td><td>${fmtLapTime(r.best)}</td><td>${fmtLapTime(r.avgNonBest)}</td><td>${r.count}</td></tr>`);
  });
  t.appendChild(tb); card.appendChild(t);
  wrap.appendChild(card); return wrap;
}
