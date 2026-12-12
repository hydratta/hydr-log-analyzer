/* ═══════════════════════════════════════════════════════════════════
   UTILS: FORMATAÇÃO (funções puras, sem DOM)
   Extraído do index.html (Fase 2, passo 1). Corpo das funções idêntico ao original.
   ═══════════════════════════════════════════════════════════════════ */

/** Escapa texto para uso seguro dentro de HTML. */
export function esc(str){
  return String(str == null ? '' : str)
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;').replace(/'/g,'&#39;');
}

/** Converte "2026/12/11 10:20:30" (ou variações) para "11/12/2026 - 10:20:30". */
export function fmtDateTime(str){
  if (!str) return '-';
  const m = str.match(/^(\d{4})[\/\-](\d{2})[\/\-](\d{2})[ T](\d{2}):(\d{2}):(\d{2})/);
  if (!m) return str;
  return `${m[3]}/${m[2]}/${m[1]} - ${m[4]}:${m[5]}:${m[6]}`;
}

/** Segundos -> "m:ss" (relógio de corrida sem sinal). */
export function fmtClock(sec){
  if (sec===null||sec===undefined||isNaN(sec)) return '--:--';
  sec = Math.max(0, Math.floor(sec));
  return Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');
}

/** Segundos -> "m:ss" com sinal de menos quando negativo. */
export function fmtRaceClock(sec){
  if (sec===null||sec===undefined||isNaN(sec)) return '--:--';
  const neg = sec < 0;
  const abs = Math.floor(Math.abs(sec));
  return (neg?'-':'') + Math.floor(abs/60)+':'+String(abs%60).padStart(2,'0');
}

/** Tempo de volta (segundos) -> "m:ss.mmm" ou "s.mmm". Retorna '-' se inválido. */
export function fmtLapTime(t){
  if (t===null||t===undefined) return '-';
  if (typeof t === 'string' && t.indexOf('-')>=0) return '-';
  const n = parseFloat(t);
  if (isNaN(n) || n<0) return '-';
  const m = Math.floor(n/60), s = (n - m*60);
  return (m>0 ? m+':'+s.toFixed(3).padStart(6,'0') : n.toFixed(3));
}
