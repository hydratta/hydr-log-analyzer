/* ═══════════════════════════════════════════════════════════════════
   CORE: CLASSIFICAÇÃO (registros da sessão e marcação das voltas)
   Extraído do index.html (Fase 2, passo 6). Corpo das funções idêntico ao original.
   ═══════════════════════════════════════════════════════════════════ */

import { esc, fmtLapTime } from '../utils/format.js';
import { parseLapSeconds } from './statistics.js';
import { LAP_CLASS_META } from '../config.js';
import { t } from '../i18n/index.js';

export function computeSessionRecords(s){
  let bestLap = null, bestLapDriver = null;
  const bestSector = {s1:null, s2:null, s3:null};
  s.drivers.forEach(d=>{
    d.laps.forEach(l=>{
      if (l.pit) return;
      const t = parseLapSeconds(l);
      if (t!==null && (bestLap===null || t<bestLap)){ bestLap=t; bestLapDriver=d.name; }
      ['s1','s2','s3'].forEach(k=>{
        const v = parseFloat(l[k]);
        if (!isNaN(v) && v>0 && (bestSector[k]===null || v<bestSector[k])) bestSector[k]=v;
      });
    });
  });
  return {bestLap, bestLapDriver, bestSector};
}
export function driverPersonalRecords(d){
  let bestLap = null;
  const bestSector = {s1:null, s2:null, s3:null};
  d.laps.forEach(l=>{
    if (l.pit) return;
    const t = parseLapSeconds(l);
    if (t!==null && (bestLap===null || t<bestLap)) bestLap=t;
    ['s1','s2','s3'].forEach(k=>{
      const v = parseFloat(l[k]);
      if (!isNaN(v) && v>0 && (bestSector[k]===null || v<bestSector[k])) bestSector[k]=v;
    });
  });
  return {bestLap, bestSector};
}

export function classifyLapCell(l, isRace, records, personal){
  if (l.pit) return 'pit';
  const t = parseLapSeconds(l);
  if (t===null) return 'invalid';
  const isFirstLap = parseInt(l.num,10)===1;
  const skipRuleForFirstLap = isRace && isFirstLap;
  if (!skipRuleForFirstLap && records.bestLap!==null && t > records.bestLap*1.07) return 'bad';
  const isOverall = records.bestLap!==null && Math.abs(t-records.bestLap)<0.0005;
  const isPersonal = personal.bestLap!==null && Math.abs(t-personal.bestLap)<0.0005;
  if (isOverall) return 'record';
  if (isPersonal) return 'personal';
  return null;
}
export function classifySectorCell(val, key, records, personal){
  if (isNaN(val) || val<=0) return null;
  const isOverall = records.bestSector[key]!==null && Math.abs(val-records.bestSector[key])<0.0005;
  const isPersonal = personal.bestSector[key]!==null && Math.abs(val-personal.bestSector[key])<0.0005;
  if (isOverall) return 'record';
  if (isPersonal) return 'personal';
  return null;
}

export function computeTimeRetiredMap(s){
  const rows = s.drivers.map(d=>{
    const times = d.laps.map(parseLapSeconds).filter(t=>t!==null);
    // Contagem oficial do log (<Laps>). Voltas sem tempo no XML ("--.----") não podem reduzir a contagem.
    const official = parseInt(d.lapsCount, 10);
    const lapsCount = Number.isFinite(official) && official > 0 ? official : times.length;
    const avg = times.length ? times.reduce((a,b)=>a+b,0) / times.length : null;
    // Voltas sem tempo utilizável recebem a média das voltas do piloto, para o total não ficar subestimado
    const missing = Math.max(0, lapsCount - times.length);
    const total = avg !== null ? times.reduce((a,b)=>a+b,0) + missing * avg : null;
    return {
      pos: (d.position && d.position!==9999) ? d.position : null,
      name: d.name, total, lapsCount,
      status: d.status || 'None', dnfReason: d.dnfReason || ''
    };
  });
  const leaderRow = rows.find(r=>r.pos===1 && r.total!==null) || rows.find(r=>r.total!==null) || null;
  const leaderTotal = leaderRow ? leaderRow.total : null;
  const leaderLaps = leaderRow ? leaderRow.lapsCount : null;
  const map = new Map();
  rows.forEach(r=>{
    const isRetired = /dnf/i.test(r.status);
    const isDisqualified = /dq|dsq/i.test(r.status);
    if (isRetired || isDisqualified){
      const label = isDisqualified ? 'DSQ' : 'DNF';
      const reason = r.dnfReason && r.dnfReason !== 'DNF' ? ` · ${r.dnfReason}` : '';
      map.set(r.name, `<span style="color:var(--danger);font-weight:700;">${label}${esc(reason)}</span>`);
      return;
    }
    let html = '<span class="small">-</span>';
    if (r.total!==null && leaderTotal!==null){
      if (r===leaderRow){
        html = `<b style="color:var(--accent2)" data-tooltip="${t('cls.totalTip')}">${fmtLapTime(r.total)}</b>`;
          } else if (leaderLaps!==null && r.lapsCount < leaderLaps){
            const diff = leaderLaps - r.lapsCount;
            
            // Calcula a estimativa do delta ajustando as voltas a menos
            const d = s.drivers.find(x => x.name === r.name);
            let deltaAdjusted = 0;
            
            if (d && r.total && leaderTotal) {
                const avgLap = r.total / r.lapsCount; // Média de volta do piloto
                deltaAdjusted = (r.total + (diff * avgLap)) - leaderTotal; // Tempo projetado vs tempo do líder
            }

            let deltaStr = deltaAdjusted >= 0 ? `+${fmtLapTime(deltaAdjusted)}` : `-${fmtLapTime(Math.abs(deltaAdjusted))}`;
            
            // Exibe o delta e a indicação discreta de volta a menos
            html = `<span data-tooltip="Gap estimado na pista. Completou ${diff} volta(s) a menos.">
              ${deltaStr} <span style="font-size:11px;color:var(--muted);font-weight:normal;">(Lap -${diff})</span>
            </span>`;
          } else {
        const gap = r.total - leaderTotal;
        html = gap < 0.001
          ? '<b class="txt-accent2">Líder</b>'
          : `<span data-tooltip="Gap para o líder">+${fmtLapTime(gap)}</span>`;
      }
    }
    map.set(r.name, html);
  });
  return map;
}

/** Indica se o "piloto" é suporte (safety car, diretor, comissário) ou não correu voltas. */
export function isSupportDriver(d){
  if (!d) return false;
  const car = (d.carType||d.carClass||'').toLowerCase();
  if (/safety.?car|safetycar|pace.?car|director|diretor|official|comissar/i.test(car)) return true;
  if (d.laps && d.laps.length===0 && (!d.position || d.position===9999)) return true;
  return false;
}

/** Classe CSS da célula de volta a partir da chave (recorde, pessoal, ruim, inválida ou pit). */
export function cellClass(key){ return key && LAP_CLASS_META[key] ? LAP_CLASS_META[key].cls : ''; }
