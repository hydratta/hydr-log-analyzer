/* ═══════════════════════════════════════════════════════════════════
   Extraído do index.html (Fase 2, lote final): laps.js
   Corpo das funções idêntico ao original (estado e referências vêm por import).
   ═══════════════════════════════════════════════════════════════════ */

import { parseLapSeconds } from '../../core/statistics.js';
import { t } from '../../i18n/index.js';
import { esc, fmtLapTime } from '../../utils/format.js';

export function renderLapsTable(d){
  const inner = document.createElement('div');
  inner.className='lapsInner highlightOn';
  if (!d.laps.length){ inner.innerHTML = '<span class="small">' + t('laps.noDetail') + '</span>'; return inner; }
  const bestLapVal = parseFloat(d.bestLap);
  let bestLapNum = null;
  if (!isNaN(bestLapVal)){
    let closestDiff = Infinity;
    d.laps.forEach(l=>{
      const tempo = parseLapSeconds(l);
      if (tempo===null) return;
      const diff = Math.abs(tempo - bestLapVal);
      if (diff < closestDiff){ closestDiff = diff; bestLapNum = l.num; }
    });
  }
  const sectorVals = {s1:[], s2:[], s3:[]};
  d.laps.forEach(l=>{
    ['s1','s2','s3'].forEach(k=>{
      const v = parseFloat(l[k]);
      if (!isNaN(v) && v>0) sectorVals[k].push(v);
    });
  });
  const bestSector = {
    s1: sectorVals.s1.length ? Math.min(...sectorVals.s1) : null,
    s2: sectorVals.s2.length ? Math.min(...sectorVals.s2) : null,
    s3: sectorVals.s3.length ? Math.min(...sectorVals.s3) : null
  };
  const idealLap = (bestSector.s1 && bestSector.s2 && bestSector.s3) ? (bestSector.s1 + bestSector.s2 + bestSector.s3) : null;
  const hint = document.createElement('span');
  hint.className='hint';
  hint.innerHTML = `${t('laps.legend')}` + 
    (idealLap ? `   ·   🟪 <b>${t('laps.ideal', { tempo: fmtLapTime(idealLap) })}</b>` : '');
  inner.appendChild(hint);
  const tabela = document.createElement('table');
  tabela.innerHTML = `<thead><tr><th>${t('laps.th.lap')}</th><th>${t('laps.th.pos')}</th><th>S1</th><th>S2</th><th>S3</th><th>${t('laps.th.time')}</th><th data-tooltip="${t('laps.th.fuelTip')}">${t('laps.th.fuel')}</th></tr></thead>`;
  const tb = document.createElement('tbody');
  d.laps.forEach(l=>{
    const tr = document.createElement('tr');
    if (bestLapNum!==null && l.num===bestLapNum) tr.classList.add('bestLapRow');
    const s1v = parseFloat(l.s1), s2v = parseFloat(l.s2), s3v = parseFloat(l.s3);
    const s1Class = (bestSector.s1!==null && !isNaN(s1v) && s1v===bestSector.s1) ? 'bestSector':'';
    const s2Class = (bestSector.s2!==null && !isNaN(s2v) && s2v===bestSector.s2) ? 'bestSector':'';
    const s3Class = (bestSector.s3!==null && !isNaN(s3v) && s3v===bestSector.s3) ? 'bestSector':'';
    const lapPosRaw = parseInt(l.pos,10);
    const lapPosDisplay = (!isNaN(lapPosRaw) && lapPosRaw>0 && lapPosRaw<=50) ? lapPosRaw : '-';
    tr.innerHTML = `
      <td>${l.num}${l.pit?'<span class="pitTag">PIT</span>':''}${l.control==='ai'?'<span class="pitTag" title="'+t('laps.ai.tip')+'">IA</span>':''}${l.control==='mixed'?'<span class="pitTag" title="'+t('laps.mixed.tip')+'">'+t('laps.mixed')+'</span>':''}</td>
      <td>${lapPosDisplay}</td>
      <td class="${s1Class}">${!isNaN(s1v)?fmtLapTime(s1v):'-'}</td>
      <td class="${s2Class}">${!isNaN(s2v)?fmtLapTime(s2v):'-'}</td>
      <td class="${s3Class}">${!isNaN(s3v)?fmtLapTime(s3v):'-'}</td>
      <td>${fmtLapTime(l.time)}</td>
      <td>${l.fuel !== null ? (l.fuel*100).toFixed(1)+'%' : '-'}</td>
    `;
    tb.appendChild(tr);
  });
  tabela.appendChild(tb);
  inner.appendChild(tabela);
  return inner;
}

export function aidsBadgesHtml(aids){
  if (!aids) return '<span class="aidTag none">' + t('laps.aids.noData') + '</span>';
  const tags = [];
  if (aids.tc!==null && aids.tc>0)  tags.push(`<span class="aidTag tc" data-tooltip="${t('laps.aid.tcTip', { n: aids.tc })}">TC${aids.tc}</span>`);
  if (aids.abs!==null && aids.abs>0) tags.push(`<span class="aidTag abs" data-tooltip="${t('laps.aid.absTip', { n: aids.abs })}">ABS${aids.abs}</span>`);
  if (aids.steering>0) tags.push(`<span class="aidTag stab" data-tooltip="${t('laps.aid.steerTip', { n: aids.steering })}">${t('laps.aid.dir')}${aids.steering}</span>`);
  if (aids.braking>0)  tags.push(`<span class="aidTag stab" data-tooltip="${t('laps.aid.brakeTip', { n: aids.braking })}">${t('laps.aid.freio')}${aids.braking}</span>`);
  if (aids.autoPit)    tags.push(`<span class="aidTag auto" data-tooltip="${t('laps.aid.apitTip')}">${t('laps.aid.apit')}</span>`);
  if (aids.stability) tags.push(`<span class="aidTag stab" data-tooltip="${t('laps.aid.stabTip')}">${t('laps.aid.estab')}</span>`);
  if (aids.autoShift) tags.push(`<span class="aidTag auto" data-tooltip="${t('laps.aid.gearTip')}">${t('laps.aid.gear')}</span>`);
  if (aids.opposite) tags.push(`<span class="aidTag stab" data-tooltip="${t('laps.aid.oppTip')}">${t('laps.aid.opp')}</span>`);
  if (aids.autoLift) tags.push(`<span class="aidTag auto" data-tooltip="${t('laps.aid.liftTip')}">${t('laps.aid.alift')}</span>`);
  if (aids.autoBlip) tags.push(`<span class="aidTag auto" data-tooltip="${t('laps.aid.blipTip')}">${t('laps.aid.ablip')}</span>`);
  if (aids.clutch)   tags.push(`<span class="aidTag auto" data-tooltip="${t('laps.aid.clutchTip')}">${t('laps.aid.clutch')}</span>`);
  if (!tags.length)  return '<span class="aidTag none">' + t('laps.aids.none') + '</span>';
  return '<div class="aidsBadges">'+tags.join('')+'</div>';
}

export function statusBadge(status){
  if (/finished/i.test(status)) return `<span class="badge ok">${esc(status)}</span>`;
  if (/dnf|dq|dsq/i.test(status)) return `<span class="badge dnf">${esc(status)}</span>`;
  return `<span class="badge none">${esc(status||'-')}</span>`;
}
