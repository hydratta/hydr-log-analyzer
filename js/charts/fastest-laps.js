/* ═══════════════════════════════════════════════════════════════════
   CHARTS: VOLTAS MAIS RÁPIDAS (top 20 voltas e melhor volta por piloto)
   Extraído do index.html (Fase 2, passo 12). Corpo da função idêntico ao original.
   ═══════════════════════════════════════════════════════════════════ */

import { driverPersonalRecords } from '../core/classification.js';
import { parseLapSeconds } from '../core/statistics.js';
import { t } from '../i18n/index.js';
import { esc, fmtLapTime } from '../utils/format.js';

export function renderFastestLapsLists(s){
  const wrap = document.createElement('div');
  wrap.className='dualListGrid';
  const allLaps = [];
  s.drivers.forEach(d=>{
    d.laps.forEach(l=>{
      if (l.pit) return;
      const t = parseLapSeconds(l);
      if (t!==null) allLaps.push({driver:d.name, vehicle:d.carType||d.carClass||'-', time:t});
    });
  });
  allLaps.sort((a,b)=>a.time-b.time);
  const top20 = allLaps.slice(0,20);
  const fastest = top20.length ? top20[0].time : null;
  const card1 = document.createElement('div');
  card1.className='chartCard';
  card1.innerHTML = '<div class="chartTitle">' + t('fast.top20') + '</div>';
  if (!top20.length) card1.innerHTML += '<div class="empty">' + t('common.noLaps') + '</div>';
  else {
    const t1 = document.createElement('table');
    t1.className='incTable';
    t1.innerHTML = '<thead><tr><th>#</th><th>' + t('common.driver') + '</th><th>' + t('common.vehicle') + '</th><th>' + t('common.time') + '</th><th>Gap</th></tr></thead>';
    const tb1 = document.createElement('tbody');
    top20.forEach((r,i)=>{
      const gap = i===0 ? '-' : '+'+(r.time-fastest).toFixed(3);
      tb1.insertAdjacentHTML('beforeend', `<tr><td>${i+1}</td><td>${esc(r.driver)}</td><td class="small">${esc(r.vehicle)}</td><td>${fmtLapTime(r.time)}</td><td>${gap}</td></tr>`);
    });
    t1.appendChild(tb1); card1.appendChild(t1);
  }
  const perDriver = s.drivers.map(d=>{
    const personal = driverPersonalRecords(d);
    return personal.bestLap!==null ? {driver:d.name, vehicle:d.carType||d.carClass||'-', time:personal.bestLap} : null;
  }).filter(Boolean).sort((a,b)=>a.time-b.time);
  const fastest2 = perDriver.length ? perDriver[0].time : null;
  const card2 = document.createElement('div');
  card2.className='chartCard';
  card2.innerHTML = '<div class="chartTitle">' + t('fast.perDriver') + '</div>';
  if (!perDriver.length) card2.innerHTML += '<div class="empty">' + t('common.noLaps') + '</div>';
  else {
    const t2 = document.createElement('table');
    t2.className='incTable';
    t2.innerHTML = '<thead><tr><th>#</th><th>' + t('common.driver') + '</th><th>' + t('common.vehicle') + '</th><th>' + t('common.time') + '</th><th>Gap</th></tr></thead>';
    const tb2 = document.createElement('tbody');
    perDriver.forEach((r,i)=>{
      const gap = i===0 ? '-' : '+'+(r.time-fastest2).toFixed(3);
      tb2.insertAdjacentHTML('beforeend', `<tr><td>${i+1}</td><td>${esc(r.driver)}</td><td class="small">${esc(r.vehicle)}</td><td>${fmtLapTime(r.time)}</td><td>${gap}</td></tr>`);
    });
    t2.appendChild(tb2); card2.appendChild(t2);
  }
  wrap.appendChild(card1); wrap.appendChild(card2);
  return wrap;
}
