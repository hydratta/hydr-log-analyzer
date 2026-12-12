/* ═══════════════════════════════════════════════════════════════════
   Extraído do index.html (Fase 2, lote final): laps.js
   Corpo das funções idêntico ao original (estado e referências vêm por import).
   ═══════════════════════════════════════════════════════════════════ */

import { parseLapSeconds } from '../../core/statistics.js';
import { esc, fmtLapTime } from '../../utils/format.js';

export function renderLapsTable(d){
  const inner = document.createElement('div');
  inner.className='lapsInner highlightOn';
  if (!d.laps.length){ inner.innerHTML = '<span class="small">Sem detalhamento de voltas.</span>'; return inner; }
  const bestLapVal = parseFloat(d.bestLap);
  let bestLapNum = null;
  if (!isNaN(bestLapVal)){
    let closestDiff = Infinity;
    d.laps.forEach(l=>{
      const t = parseLapSeconds(l);
      if (t===null) return;
      const diff = Math.abs(t - bestLapVal);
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
  hint.innerHTML = `🟣 volta mais rápida   ·   🟢 melhor setor individual` + 
    (idealLap ? `   ·   🟪 <b>Volta Ideal: ${fmtLapTime(idealLap)}</b>` : '');
  inner.appendChild(hint);
  const t = document.createElement('table');
  t.innerHTML = `<thead><tr><th>Volta</th><th>Pos.</th><th>S1</th><th>S2</th><th>S3</th><th>Tempo</th><th data-tooltip="Percentual do tanque restante">Combustível ⓘ</th></tr></thead>`;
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
      <td>${l.num}${l.pit==='1'?'<span class="pitTag">PIT</span>':''}${l.control==='ai'?'<span class="pitTag" title="Volta pilotada pela IA: não conta para recordes">IA</span>':''}${l.control==='mixed'?'<span class="pitTag" title="Volta com controle misto (piloto e IA): não conta para recordes">MISTO</span>':''}</td>
      <td>${lapPosDisplay}</td>
      <td class="${s1Class}">${!isNaN(s1v)?fmtLapTime(s1v):'-'}</td>
      <td class="${s2Class}">${!isNaN(s2v)?fmtLapTime(s2v):'-'}</td>
      <td class="${s3Class}">${!isNaN(s3v)?fmtLapTime(s3v):'-'}</td>
      <td>${fmtLapTime(l.time)}</td>
      <td>${l.fuel ? (parseFloat(l.fuel)*100).toFixed(1)+'%' : '-'}</td>
    `;
    tb.appendChild(tr);
  });
  t.appendChild(tb);
  inner.appendChild(t);
  return inner;
}

export function aidsBadgesHtml(aids){
  if (!aids) return '<span class="aidTag none">sem dados</span>';
  const tags = [];
  if (aids.tc!==null && aids.tc>0)  tags.push(`<span class="aidTag tc" data-tooltip="Tração nível ${aids.tc}">TC${aids.tc}</span>`);
  if (aids.abs!==null && aids.abs>0) tags.push(`<span class="aidTag abs" data-tooltip="ABS nível ${aids.abs}">ABS${aids.abs}</span>`);
  if (aids.steering>0) tags.push(`<span class="aidTag stab" data-tooltip="Ajuda de direção nível ${aids.steering}">DIR${aids.steering}</span>`);
  if (aids.braking>0)  tags.push(`<span class="aidTag stab" data-tooltip="Ajuda de frenagem nível ${aids.braking}">FREIO${aids.braking}</span>`);
  if (aids.autoPit)    tags.push(`<span class="aidTag auto" data-tooltip="Entrada automática nos boxes">APIT</span>`);
  if (aids.stability) tags.push(`<span class="aidTag stab" data-tooltip="Estabilidade">ESTAB</span>`);
  if (aids.autoShift) tags.push(`<span class="aidTag auto" data-tooltip="Câmbio automático">ACÂMBIO</span>`);
  if (aids.opposite) tags.push(`<span class="aidTag stab" data-tooltip="Correção de sobrevirada">OPOSTO</span>`);
  if (aids.autoLift) tags.push(`<span class="aidTag auto" data-tooltip="Lift automático">ALIFT</span>`);
  if (aids.autoBlip) tags.push(`<span class="aidTag auto" data-tooltip="Blip automático">ABLIP</span>`);
  if (aids.clutch)   tags.push(`<span class="aidTag auto" data-tooltip="Embreagem automática">EMBRG</span>`);
  if (!tags.length)  return '<span class="aidTag none">sem assist.</span>';
  return '<div class="aidsBadges">'+tags.join('')+'</div>';
}

export function statusBadge(status){
  if (/finished/i.test(status)) return `<span class="badge ok">${esc(status)}</span>`;
  if (/dnf|dq|dsq/i.test(status)) return `<span class="badge dnf">${esc(status)}</span>`;
  return `<span class="badge none">${esc(status||'-')}</span>`;
}
