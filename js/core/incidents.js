/* ═══════════════════════════════════════════════════════════════════
   CORE: INCIDENTES (classificação de severidade)
   Extraído do index.html (Fase 2, passo 7). Corpo das funções idêntico ao original.
   ═══════════════════════════════════════════════════════════════════ */

import { SEVERITY_THRESHOLDS } from '../config.js';
import { t } from '../i18n/index.js';

/** Classe CSS da severidade ('leve', 'moderado' ou 'grave') a partir do valor 0 a 1. */
export function severityClass(sev){
  if (sev >= SEVERITY_THRESHOLDS.grave) return 'grave';
  if (sev >= SEVERITY_THRESHOLDS.moderado) return 'moderado';
  return 'leve';
}

/** Rótulo legível da severidade ('Leve', 'Moderado' ou 'Grave'). */
export function severityLabel(sev){
  if (sev >= SEVERITY_THRESHOLDS.grave) return t('inc.stat.grave');
  if (sev >= SEVERITY_THRESHOLDS.moderado) return t('inc.stat.moderado');
  return t('inc.stat.leve');
}
