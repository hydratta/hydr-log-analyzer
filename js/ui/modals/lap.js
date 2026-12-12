/* ═══════════════════════════════════════════════════════════════════
   Extraído do index.html (Fase 2, lote final): lap.js
   Corpo das funções idêntico ao original (estado e referências vêm por import).
   ═══════════════════════════════════════════════════════════════════ */

import { sessionLabel } from '../../utils/dom.js';
import { fmtLapTime } from '../../utils/format.js';
import { lapModalBody, lapModalOverlay, lapModalSubtitle, lapModalTitle } from '../refs.js';
import { renderLapsTable } from '../tables/laps.js';

export function openLapModal(d, sessionLabel){
  lapModalTitle.textContent = d.name;
  const parts = [];
  if (d.carType || d.carClass) parts.push(d.carType || d.carClass);
  if (sessionLabel) parts.push(sessionLabel);
  parts.push('Melhor volta: '+fmtLapTime(d.bestLap));
  parts.push((d.lapsCount||d.laps.length||0)+' voltas');
  lapModalSubtitle.textContent = parts.join(' · ');
  lapModalBody.innerHTML = '';
  lapModalBody.appendChild(renderLapsTable(d));
  lapModalOverlay.classList.add('open');
  document.body.style.overflow = 'hidden';
}

export function closeLapModal(){ lapModalOverlay.classList.remove('open'); document.body.style.overflow = ''; }
