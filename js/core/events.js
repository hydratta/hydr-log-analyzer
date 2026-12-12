/* ═══════════════════════════════════════════════════════════════════
   CORE: AGRUPAMENTO DE ARQUIVOS POR EVENTO
   Funções puras (sem DOM): usadas pelo painel e pelos testes em tests/.
   Um "evento" é a rodada do campeonato (meta.trackEvent, ex.: "Rnd 08 - Sentul").
   ═══════════════════════════════════════════════════════════════════ */

import { sessionIsEmpty } from './achievements.js';

/** Nome do evento de um log. Sem TrackEvent, usa a pista; sem nada, 'Sem evento'. */
export function eventKey(log){
  const m = (log && log.meta) || {};
  const pista = [m.trackVenue, m.trackCourse].filter(Boolean).join(' · ');
  return (m.trackEvent || pista || 'Sem evento').trim();
}

/** Data/hora do log como dígitos ordenáveis (ex.: "2026/10/23 20:17:38" -> "20261023201738"). */
function stamp(log){
  const t = (log && log.meta && log.meta.timeString) || '';
  const digitos = t.replace(/\D/g, '');
  return digitos || '99999999999999'; // sem data: vai para o fim do evento
}

/** Log em que todas as sessões não têm voltas (restart abortado). Logs com erro não contam como vazios. */
export function isEmptyLog(log){
  return !!(log && !log.error && log.sessions && log.sessions.length && log.sessions.every(sessionIsEmpty));
}

/**
 * Ordena os logs por evento (na ordem em que cada evento aparece no tempo) e,
 * dentro de cada evento, por data/hora. Não altera o array original.
 */
export function sortLogsByEvent(logs){
  const primeiraData = {};
  logs.forEach(l => {
    const k = eventKey(l), s = stamp(l);
    if (!(k in primeiraData) || s < primeiraData[k]) primeiraData[k] = s;
  });
  return logs.slice().sort((a, b) => {
    const ka = eventKey(a), kb = eventKey(b);
    if (ka !== kb){
      const da = primeiraData[ka], db = primeiraData[kb];
      if (da !== db) return da < db ? -1 : 1;
      return ka.localeCompare(kb);
    }
    const sa = stamp(a), sb = stamp(b);
    return sa < sb ? -1 : (sa > sb ? 1 : 0);
  });
}
