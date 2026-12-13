/* ═══════════════════════════════════════════════════════════════════
   Extraído do index.html (Fase 2, lote final): lap.js
   Corpo das funções idêntico ao original (estado e referências vêm por import).
   ═══════════════════════════════════════════════════════════════════ */

import { abrirOverlay, fecharOverlay } from '../a11y.js';
import { sessionLabel } from '../../utils/dom.js';
import { fmtLapTime } from '../../utils/format.js';
import { t } from '../../i18n/index.js';
import { lapModalBody, lapModalOverlay, lapModalSubtitle, lapModalTitle } from '../refs.js';
import { renderLapsTable } from '../tables/laps.js';

export function openLapModal(d, sessionLabel){
  lapModalTitle.textContent = d.name;
  const parts = [];
  if (d.carType || d.carClass) parts.push(d.carType || d.carClass);
  if (sessionLabel) parts.push(sessionLabel);
  parts.push(t('common.bestLap')+': '+fmtLapTime(d.bestLap));
  parts.push((d.lapsCount||d.laps.length||0)+' voltas');
  lapModalSubtitle.textContent = parts.join(' · ');
  lapModalBody.innerHTML = '';
  lapModalBody.appendChild(renderLapsTable(d));
  document.body.style.overflow = 'hidden';
  abrirOverlay(lapModalOverlay, closeLapModal);
}

export function closeLapModal(){ fecharOverlay(lapModalOverlay); document.body.style.overflow = ''; }
