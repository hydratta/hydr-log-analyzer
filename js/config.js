/* ═══════════════════════════════════════════════════════════════════
   CONFIGURAÇÕES CONSTANTES DO APP
   Extraído do index.html (Fase 2, passo 4). Valores idênticos ao original.
   ═══════════════════════════════════════════════════════════════════ */

/* Limites de severidade dos incidentes (0 a 1).
   Mutável por design: o modal de severidade altera as propriedades deste mesmo objeto
   (Object.assign), porque variáveis importadas não podem ser reatribuídas. */
export const SEVERITY_THRESHOLDS = {moderado:0.30, grave:0.70};

/* Classes de cor das voltas (tabela de voltas e legenda). */
export const LAP_CLASS_META = {personal:{cls:'lc-personal'}, record:{cls:'lc-record'}, bad:{cls:'lc-bad'}, invalid:{cls:'lc-invalid'}, pit:{cls:'lc-pit'}};

/* Paleta de cores por piloto: 99 cores geradas por matiz (hue) espaçado pelo ângulo áureo. */
export const DRIVER_PALETTE = (function(){
  const arr = [];
  for (let i=0;i<99;i++){
    const hue = Math.round((i*137.508) % 360);
    const sat = 62 + (i%3)*12;
    const light = 48 + (i%4)*7;
    arr.push(`hsl(${hue},${sat}%,${light}%)`);
  }
  return arr;
})();

export function driverColorAt(idx){ return DRIVER_PALETTE[idx % DRIVER_PALETTE.length]; }
