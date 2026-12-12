/* ═══════════════════════════════════════════════════════════════════
   CORE: ESTATÍSTICAS DE VOLTAS
   Extraído do index.html (Fase 2, passo 5). Corpo das funções idêntico ao original.
   Funções puras: não acessam o DOM nem variáveis globais.
   ═══════════════════════════════════════════════════════════════════ */

/** Tempo da volta em segundos, ou null se inválido (vazio, negativo ou zero). */
export function parseLapSeconds(l){
  if (!l || l.time===undefined || l.time===null) return null;
  if (l.control === 'ai' || l.control === 'mixed') return null; // volta pilotada (total ou parcialmente) pela IA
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

/** Inclinação (regressão linear) dos tempos de volta: negativa = melhora, positiva = degradação. */
export function computeDegradation(times){
  if (times.length < 2) return 0;
  // Regressão linear simples: slope de tempo vs índice
  const n = times.length;
  const xs = times.map((_, i)=> i);
  const meanX = xs.reduce((a,b)=>a+b,0) / n;
  const meanY = times.reduce((a,b)=>a+b,0) / n;
  let num = 0, den = 0;
  for (let i=0; i<n; i++){
    num += (xs[i]-meanX)*(times[i]-meanY);
    den += (xs[i]-meanX)**2;
  }
  return den === 0 ? 0 : num/den;
}

/** Divide as voltas em stints (entre pit stops) e calcula melhor volta, média e degradação de cada um. */
export function computeStints(d){
  if (!d.laps.length) return [];
  const sorted = d.laps.slice().sort((a,b)=> parseInt(a.num,10) - parseInt(b.num,10));
  const stints = [];
  let currentStint = {laps: [], times: []};
  sorted.forEach(l => {
    currentStint.laps.push(l);
    const t = parseLapSeconds(l);
    if (t !== null) currentStint.times.push(t);
    if (l.pit === '1'){
      stints.push(currentStint);
      currentStint = {laps: [], times: []};
    }
  });
  if (currentStint.laps.length) stints.push(currentStint);
  return stints.map((st, i) => {
    const times = st.times;
    const usableForDeg = times.length >= 2
      ? (()=>{
          const best = Math.min(...times);
          return times.filter(t => t <= best * 1.15);
        })()
      : times;
    return {
      index: i + 1,
      fromLap: parseInt(st.laps[0].num, 10),
      toLap: parseInt(st.laps[st.laps.length - 1].num, 10),
      count: st.laps.length,
      best: times.length ? Math.min(...times) : null,
      avg: times.length ? times.reduce((a,b)=>a+b,0)/times.length : null,
      degradation: usableForDeg.length >= 2 ? computeDegradation(usableForDeg) : null
    };
  });
}

/** Paradas nos boxes por piloto: quantidade e tempo total perdido (voltas de pit). */
export function computePitStops(d) {
  const greenLaps = d.laps.filter(l => l.pit !== '1' && parseLapSeconds(l) !== null);
  if (!greenLaps.length) return [];
  const avgGreen = greenLaps.reduce((a,b)=> a + parseLapSeconds(b), 0) / greenLaps.length;
  
  const pits = [];
  d.laps.forEach(l => {
    if (l.pit === '1') {
      const t = parseLapSeconds(l);
      if (t !== null) {
        pits.push({
          lap: parseInt(l.num, 10),
          time: t,
          lost: Math.max(0, t - avgGreen)
        });
      }
    }
  });
  return pits;
}
