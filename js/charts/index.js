/* ═══════════════════════════════════════════════════════════════════
   Extraído do index.html (Fase 2, lote final): index.js
   Corpo das funções idêntico ao original (estado e referências vêm por import).
   ═══════════════════════════════════════════════════════════════════ */

import { t } from '../i18n/index.js';
import { state } from '../state.js';
import { renderAvgLapChart } from './avg-lap.js';
import { renderConsistency } from './consistency.js';
import { renderFastestLapsLists } from './fastest-laps.js';
import { renderFuelChart } from './fuel.js';
import { renderLapChart } from './lap-chart.js';
import { renderPitStops } from './pit-stops.js';
import { renderRaceGaps } from './race-gaps.js';
import { renderRaceLapsGrid } from './race-laps.js';
import { renderStints } from './stints.js';

export function renderCharts(s){
  const wrap = document.createElement('div');
  const nav = document.createElement('div');
  nav.className='subnav chartsNav';
  const panelsWrap = document.createElement('div');
  const defs = [
    {label:t('chart.avg'), fn: renderAvgLapChart},
    {label:'🎨 Race laps', fn: renderRaceLapsGrid},
    {label:t('chart.fastest'), fn: renderFastestLapsLists},
    {label:t('chart.cons'), fn: renderConsistency},
    {label:t('chart.progress'), fn: renderRaceGaps},
    {label:t('chart.lapTime'), fn: renderLapChart},
    {label:'🛞 Stints', fn: renderStints},
    {label:'⏱️ Pit Stops', fn: renderPitStops}, // <-- Adicionado aqui
    {label:t('chart.fuel'), fn: renderFuelChart}
  ];
  defs.forEach((def, i)=>{
    const b = document.createElement('button');
    b.textContent = def.label;
    b.className = i===0 ? 'active' : '';
    b.onclick = ()=>{
      state.activeState.chartTabIdx = i;
      nav.querySelectorAll(':scope > button').forEach((x,idx)=>x.classList.toggle('active', idx===i));
      panelsWrap.querySelectorAll(':scope > .chartsPanel').forEach((p,idx)=>p.classList.toggle('active', idx===i));
    };
    nav.appendChild(b);
    const panel = document.createElement('div');
    panel.className='chartsPanel'+(i===0?' active':'');
    panel.appendChild(def.fn(s));
    panelsWrap.appendChild(panel);
  });
  wrap.appendChild(nav); wrap.appendChild(panelsWrap);
  return wrap;
}
