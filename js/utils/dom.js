/* ═══════════════════════════════════════════════════════════════════
   UTILS: LEITURA DE XML E NOMES DE SESSÃO
   Extraído do index.html (Fase 2, passo 2). Corpo das funções idêntico ao original.
   ═══════════════════════════════════════════════════════════════════ */

/** Texto (trimado) do primeiro elemento `tag` dentro de `el`. Retorna '' se não existir. */
export function text(el, tag){ const n = el.getElementsByTagName(tag)[0]; return n ? n.textContent.trim() : ''; }

/** Número do primeiro elemento `tag` dentro de `el`. Retorna `def` (ou null) se inválido. */
export function num(el, tag, def){ const v = text(el, tag); const n = parseFloat(v); return isNaN(n) ? (def!==undefined?def:null) : n; }

/** Nome legível de uma sessão a partir da tag do XML (ex.: "Practice2" -> "Practice 2"). */
export function sessionLabel(tag){
  if (/^Practice(\d*)$/.test(tag)) { const m=tag.match(/\d+/); return 'Practice'+(m?' '+m[0]:''); }
  if (/^Qualify/i.test(tag)) return 'Qualifying';
  if (/^Warmup/i.test(tag)) return 'Warmup';
  if (/^Race/i.test(tag)) return 'Race';
  return tag;
}
