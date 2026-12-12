/* ═══════════════════════════════════════════════════════════════════
   CORE: ESTATÍSTICAS DE VOLTAS
   Extraído do index.html (Fase 2, passo 5). Corpo das funções idêntico ao original.
   Funções puras: não acessam o DOM nem variáveis globais.
   ═══════════════════════════════════════════════════════════════════ */

/** Tempo da volta em segundos, ou null se inválido (vazio, negativo ou zero). */
export function parseLapSeconds(l){
  if (!l || l.time===undefined || l.time===null) return null;
  if (typeof l.time === 'string' && l.time.indexOf('-')>=0) return null;
  const n = parseFloat(l.time);
  return (isNaN(n) || n<=0) ? null : n;
}

/** Volta ideal do piloto: soma dos melhores setores (S1+S2+S3), ignorando voltas de pit. */
export function computeIdealLap(d) {
  let minS1 = Infinity, minS2 = Infinity, minS3 = Infinity;
  d.laps.forEach(l => {
    if (l.pit === '1') return;
    const s1 = parseFloat(l.s1);
    const s2 = parseFloat(l.s2);
    const s3 = parseFloat(l.s3);
    if (!isNaN(s1) && s1 > 0) minS1 = Math.min(minS1, s1);
    if (!isNaN(s2) && s2 > 0) minS2 = Math.min(minS2, s2);
    if (!isNaN(s3) && s3 > 0) minS3 = Math.min(minS3, s3);
  });
  if (minS1 === Infinity || minS2 === Infinity || minS3 === Infinity) return null;
  return minS1 + minS2 + minS3;
}

/** Consistência de ritmo (0 a 100%) a partir das voltas úteis (até 21s acima da melhor). */
export function computeConsistency(d){
  const candidates = d.laps.filter(l => l.pit!=='1' && parseInt(l.num,10)!==1);
  const times = candidates.map(parseLapSeconds).filter(t=>t!==null);
  if (!times.length) return null;
  const best = Math.min(...times);
  const usable = times.filter(t => (t-best) <= 21);
  if (usable.length < 2) return null;
  const nonBest = usable.filter(t => t!==best);
  if (!nonBest.length) return {pct:100, best, avgNonBest:best, count:usable.length};
  const avgNonBest = nonBest.reduce((a,b)=>a+b,0)/nonBest.length;
  let pct = 100*(1-((avgNonBest-best)/best));
  pct = Math.max(0, Math.min(100, pct));
  return {pct, best, avgNonBest, count:usable.length};
}
