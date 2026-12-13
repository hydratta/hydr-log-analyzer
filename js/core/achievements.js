/* ═══════════════════════════════════════════════════════════════════
   CORE: CONQUISTAS, EVENTOS DA SESSÃO E RESTARTS
   Extraído do index.html (Fase 2, passo 9). Corpo das funções idêntico ao original.
   ═══════════════════════════════════════════════════════════════════ */

import { computeSessionRecords, isSupportDriver } from './classification.js';
import { t } from '../i18n/index.js';


export function detectSessionEvents(s){
  const events = [];
  s.chat.forEach(c => {
    if (/restart warmup/i.test(c.raw)) events.push({type:'restart', label:'Restart Warmup', et: c.et});
    else if (/restart race/i.test(c.raw)) events.push({type:'restart', label:'Restart Race', et: c.et});
    else if (/advance to next session/i.test(c.raw)) events.push({type:'advance', label:'Sessão avançada manualmente', et: c.et});
  });
  return events;
}
export function sessionIsEmpty(s){
  return s.drivers.length > 0 && s.drivers.every(d => (parseInt(d.lapsCount, 10) || d.laps.length) === 0);
}

/* [FEATURE 13] Conquistas */
export function detectAchievements(s){
  const isRace = /race/i.test(s.tag);
  if (!isRace) return [];
  const finishers = s.drivers.filter(d => !isSupportDriver(d) && !/dnf|dq|dsq/i.test(d.status || ''));
  if (!finishers.length) return [];
  const records = computeSessionRecords(s);
  const achievements = [];
  const totalDrivers = s.drivers.length;
  finishers.forEach(d => {
    const items = [];
    const pos = d.position;
    const grid = parseInt(d.gridPos, 10);
    const bl = parseFloat(d.bestLap);
    const hasFastestLap = records.bestLap !== null && !isNaN(bl) && Math.abs(bl - records.bestLap) < 0.0005;
    const ledAll = (()=>{
      if (!d.laps.length) return false;
      let count = 0;
      for (const l of d.laps){ if (parseInt(l.pos,10) === 1) count++; }
      return count === d.laps.length && d.laps.length > 3;
    })();
    if (pos === 1 && grid === 1 && hasFastestLap && ledAll){
      items.push({label:'🏆 Grand Chelem', cls:'gold'});
    } else if (pos === 1 && grid === 1 && hasFastestLap){
      items.push({label:'🎩 Hat-trick (pole + win + VL)', cls:'gold'});
    }
    if (pos === 1 && grid === 1) items.push({label:'🏁 Pole to win', cls:''});
    else if (pos === 1) items.push({label:'🥇 Vitória', cls:''});
    if (hasFastestLap && pos !== 1) items.push({label:t('ach.fastest'), cls:''});
    if (grid === totalDrivers && pos && pos <= 5) items.push({label:'🚀 Remontada da última fila', cls:'gold'});
    if (items.length){
      achievements.push({driver: d.name, items});
    }
  });
  return achievements;
}
