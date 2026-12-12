/* ═══════════════════════════════════════════════════════════════════
   CHARTS: TEMPO MÉDIO POR VOLTA (barras por piloto, com média geral de referência)
   Extraído do index.html (Fase 2, passo 14). Corpo da função idêntico ao original.
   ═══════════════════════════════════════════════════════════════════ */

import { isSupportDriver } from '../core/classification.js';
import { parseLapSeconds } from '../core/statistics.js';
import { esc, fmtLapTime } from '../utils/format.js';

export function renderAvgLapChart(s){
  const wrap = document.createElement('div');
  const isRetiree = d => /dnf|dq|dsq/i.test(d.status || '');
  const isNonCompetitor = d => isSupportDriver(d);
  const allRows = s.drivers.map(d=>{
    const times = d.laps.map(parseLapSeconds).filter(v=>v!==null);
    const avg = times.length ? times.reduce((a,b)=>a+b,0)/times.length : null;
    return {name: d.name, avg, count: times.length, isRetiree: isRetiree(d), isSupport: isNonCompetitor(d)};
  }).filter(r=>r.avg!==null && r.count>0);
  if (!allRows.length){
    wrap.innerHTML = '<div class="empty">Sem voltas cronometradas suficientes para gerar gráficos nesta sessão.</div>';
    return wrap;
  }
  allRows.sort((a,b)=>a.avg-b.avg);
  const maxAvg = Math.max(...allRows.map(r=>r.avg));
  const minAvg = Math.min(...allRows.map(r=>r.avg));
  const excluded = new Set();
  allRows.forEach(r => { if (r.isRetiree || r.isSupport) excluded.add(r.name); });
  const defaultExcluded = allRows.filter(r => r.isRetiree || r.isSupport);
  if (defaultExcluded.length){
    const note = document.createElement('div');
    note.style.cssText = 'margin-bottom:14px;padding:10px 14px;background:rgba(255,59,59,.08);border-left:2px solid var(--danger);border-radius:2px;font-size:12.5px;line-height:1.55;';
    const retirees = defaultExcluded.filter(r=>r.isRetiree && !r.isSupport);
    const supporters = defaultExcluded.filter(r=>r.isSupport);
    const parts = [];
    if (retirees.length) parts.push('🚫 <b style="color:var(--text)">Não cruzaram a bandeirada</b> (desmarcados por padrão): ' + retirees.map(r=>`<b style="color:var(--text)">${esc(r.name)}</b>`).join(', ') + '.');
    if (supporters.length) parts.push('🚗 <b style="color:var(--text)">Não competidores</b> (desmarcados por padrão): ' + supporters.map(r=>`<b style="color:var(--text)">${esc(r.name)}</b>`).join(', ') + '.');
    parts.push('<span style="color:var(--muted)">Clique no checkbox ao lado do nome para reincluir.</span>');
    note.innerHTML = parts.join('<br>');
    wrap.appendChild(note);
  }
  const summary = document.createElement('div');
  summary.className='statGrid';
  const card = document.createElement('div');
  card.className='chartCard';
  function draw(){
    const included = allRows.filter(r=>!excluded.has(r.name));
    let overallAvg = null;
    if (included.length){
      let totalTime=0, totalCount=0;
      included.forEach(r=>{ totalTime += r.avg*r.count; totalCount += r.count; });
      overallAvg = totalCount ? totalTime/totalCount : null;
    }
    if (!included.length){
      summary.innerHTML = '<div class="empty">Nenhum piloto marcado — selecione ao menos um na lista abaixo.</div>';
    } else {
      const sortedIncluded = included.slice().sort((a,b)=>a.avg-b.avg);
      summary.innerHTML = `
        <div class="statCard ok"><div class="label">Média geral (${included.length} de ${allRows.length} pilotos)</div><div class="value">${fmtLapTime(overallAvg)}</div></div>
        <div class="statCard"><div class="label">Ritmo mais forte</div><div class="value" style="font-size:15px">${esc(sortedIncluded[0].name)}</div></div>
        <div class="statCard"><div class="label">Ritmo mais fraco</div><div class="value" style="font-size:15px">${esc(sortedIncluded[sortedIncluded.length-1].name)}</div></div>
        <div class="statCard danger"><div class="label">Amplitude</div><div class="value">${fmtLapTime(sortedIncluded[sortedIncluded.length-1].avg-sortedIncluded[0].avg)}</div></div>
      `;
    }
    const refPct = (maxAvg===minAvg || overallAvg===null) ? null : 12 + ((overallAvg-minAvg)/(maxAvg-minAvg))*88;
    card.innerHTML = '<div class="chartTitle">⏱️ Tempo médio por volta</div>' +
      '<span class="hint" style="display:block;margin-bottom:12px;">Desmarque um piloto para excluí-lo do cálculo. Pilotos que <b>não cruzaram a bandeirada</b> já vêm desmarcados.' +
      (overallAvg!==null ? ` A linha <b style="color:var(--accent2)">amarela</b> marca a média geral (${fmtLapTime(overallAvg)}).` : '') +
      '</span>';
    const chartEl = document.createElement('div');
    chartEl.className='barChart';
    let rank = 0;
    allRows.forEach((r)=>{
      const isExcluded = excluded.has(r.name);
      if (!isExcluded) rank++;
      const pct = maxAvg===minAvg ? 100 : 12 + ((r.avg-minAvg)/(maxAvg-minAvg))*88;
      const diff = (overallAvg!==null && !isExcluded) ? r.avg-overallAvg : null;
      const diffText = diff===null ? '' : (diff<=0 ? ` · ${diff.toFixed(2)}s` : ` · +${diff.toFixed(2)}s`);
      const row = document.createElement('div');
      row.className = 'barRow'+(isExcluded?' excludedRow':'');
      row.innerHTML = `
        <label class="barCheck" data-tooltip="${isExcluded?'Incluir':'Excluir'}"><input type="checkbox" ${isExcluded?'':'checked'}></label>
        <div class="barLabel">${isExcluded?'—':rank}. ${esc(r.name)}</div>
        <div class="barTrack"><div class="barFill${(!isExcluded && rank===1)?' fastest':''}" style="width:${pct}%"></div>${refPct!==null?`<div class="barRefLine" style="left:${refPct}%" data-tooltip="Média geral: ${fmtLapTime(overallAvg)}"></div>`:''}</div>
        <div class="barValue">${fmtLapTime(r.avg)} <span class="small">(${r.count}v${diffText})</span></div>
      `;
      row.querySelector('input').addEventListener('change', (e)=>{
        if (e.target.checked) excluded.delete(r.name); else excluded.add(r.name);
        draw();
      });
      chartEl.appendChild(row);
    });
    card.appendChild(chartEl);
  }
  wrap.appendChild(summary); wrap.appendChild(card); draw();
  return wrap;
}
