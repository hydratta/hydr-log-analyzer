/* ═══════════════════════════════════════════════════════════════════
   CHARTS: GRID DE VOLTAS DA CORRIDA (tabela de voltas de todos os pilotos)
   Extraído do index.html (Fase 2, passo 13). Corpo da função idêntico ao original.
   ═══════════════════════════════════════════════════════════════════ */

import { cellClass, classifyLapCell, classifySectorCell, computeSessionRecords, driverPersonalRecords } from '../core/classification.js';
import { t } from '../i18n/index.js';
import { esc, fmtLapTime } from '../utils/format.js';

export function renderRaceLapsGrid(s){
  const wrap = document.createElement('div');
  const records = computeSessionRecords(s);
  const isRace = /race/i.test(s.tag);
  const legend = document.createElement('div');
  legend.className='lapLegend';
  legend.innerHTML = `
    <span class="legendItem"><i class="sw lc-bad"></i>${t('rl.bad')}${isRace?t('rl.badRace'):''})</span>
    <span class="legendItem"><i class="sw lc-personal"></i>${t('rl.personal')}</span>
    <span class="legendItem"><i class="sw lc-record"></i>${t('rl.record')}</span>
    <span class="legendItem"><i class="sw lc-invalid"></i>${t('rl.invalid')}</span>
    <span class="legendItem"><i class="sw lc-pit"></i>${t('rl.pit')}</span>
  `;
  wrap.appendChild(legend);
  if (!s.drivers.length){ wrap.innerHTML += '<div class="empty">' + t('common.noData') + '</div>'; return wrap; }
  const container = document.createElement('div');
  container.className='raceLapsScroll';
  s.drivers.forEach(d=>{
    if (!d.laps.length) return;
    const personal = driverPersonalRecords(d);
    const block = document.createElement('div');
    block.className='raceLapsDriverBlock';
    block.innerHTML = `<div class="raceLapsDriverName">${esc(d.name)}</div>`;
    const tabela = document.createElement('table');
    tabela.className='raceLapsTable';
    tabela.innerHTML = '<thead><tr><th>' + t('rl.lap') + '</th><th>S1</th><th>S2</th><th>S3</th><th>' + t('common.time') + '</th></tr></thead>';
    const tb = document.createElement('tbody');
    d.laps.forEach(l=>{
      const tr = document.createElement('tr');
      const isPit = l.pit;
      const lapCls = classifyLapCell(l, isRace, records, personal);
      const s1v = parseFloat(l.s1), s2v = parseFloat(l.s2), s3v = parseFloat(l.s3);
      const s1Cls = isPit ? 'pit' : classifySectorCell(s1v,'s1',records,personal);
      const s2Cls = isPit ? 'pit' : classifySectorCell(s2v,'s2',records,personal);
      const s3Cls = isPit ? 'pit' : classifySectorCell(s3v,'s3',records,personal);
      tr.innerHTML = `
        <td>${l.num}${isPit?' (P)':''}</td>
        <td class="${cellClass(s1Cls)}">${!isNaN(s1v)?fmtLapTime(s1v):'-'}</td>
        <td class="${cellClass(s2Cls)}">${!isNaN(s2v)?fmtLapTime(s2v):'-'}</td>
        <td class="${cellClass(s3Cls)}">${!isNaN(s3v)?fmtLapTime(s3v):'-'}</td>
        <td class="${cellClass(lapCls)}">${fmtLapTime(l.time)}</td>
      `;
      tb.appendChild(tr);
    });
    tabela.appendChild(tb); block.appendChild(tabela); container.appendChild(block);
  });
  wrap.appendChild(container);
  return wrap;
}
