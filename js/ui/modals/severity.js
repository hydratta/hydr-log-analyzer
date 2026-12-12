/* ═══════════════════════════════════════════════════════════════════
   Extraído do index.html (Fase 2, lote final): severity.js
   Corpo das funções idêntico ao original (estado e referências vêm por import).
   ═══════════════════════════════════════════════════════════════════ */

import { SEVERITY_THRESHOLDS } from '../../config.js';
import { severityModalOverlay, sevGraveInput, sevModeradoInput } from '../refs.js';

export function openSeverityModal(){
  sevModeradoInput.value = SEVERITY_THRESHOLDS.moderado.toFixed(2);
  sevGraveInput.value = SEVERITY_THRESHOLDS.grave.toFixed(2);
  severityModalOverlay.classList.add('open');
}

export function closeSeverityModal(){ severityModalOverlay.classList.remove('open'); }
