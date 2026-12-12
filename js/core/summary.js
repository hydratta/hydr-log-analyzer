/* ═══════════════════════════════════════════════════════════════════
   CORE: RESUMO DA SESSÃO (texto dos destaques, a partir dos dados normalizados)
   Extraído do index.html (Fase 2, passo 10). Corpo da função idêntico ao original.
   ═══════════════════════════════════════════════════════════════════ */

import { classifyLapCell, computeSessionRecords, driverPersonalRecords, isSupportDriver } from './classification.js';
import { computeConsistency, parseLapSeconds } from './statistics.js';
import { detectAchievements, detectSessionEvents, sessionIsEmpty } from './achievements.js';
import { esc, fmtLapTime, fmtRaceClock } from '../utils/format.js';
import { severityClass } from './incidents.js';
import { summarizePenalties } from './penalties.js';

/* ═══════════════════════════════════════════════════════════════════
   RESUMO DA SESSÃO (com achievements e penalidades)
   ═══════════════════════════════════════════════════════════════════ */
export function generateSessionSummary(s, excluded){
  excluded = excluded || new Set();
  const insights = [];
  const isRace = /race/i.test(s.tag);

  const competitors = s.drivers.filter(d => !isSupportDriver(d) && !excluded.has(d.name));
  if (!competitors.length) return [];

  const isRetiredStatus = st => /dnf|dq|dsq/i.test(st || '');
  const finishers = competitors.filter(d => !isRetiredStatus(d.status));
  const retirees  = competitors.filter(d =>  isRetiredStatus(d.status));
  const finisherNames = new Set(finishers.map(d => d.name));

  // [FEATURE 15] Restarts / aborts
  const events = detectSessionEvents(s);
  if (events.length){
    insights.push({
      icon:'🔄', sev:'warn', title:`${events.length} evento${events.length>1?'s':''} de reinício/avanço`,
      detail: events.map(ev => `<b>${ev.label}</b> em ${fmtRaceClock(ev.et)}`).join(' · ') +
        '. A análise pode não refletir a corrida "oficial".'
    });
  }
  if (sessionIsEmpty(s)){
    insights.push({ icon:'⚠️', sev:'danger', title:'Sessão sem dados',
      detail:'Nenhum piloto completou voltas. Provavelmente um log de restart abortado.' });
  }

  // [FEATURE 13] Achievements (só com finalizadores)
  const achievements = detectAchievements(s);
  if (achievements.length){
    const detail = achievements.map(a =>
      `<b>${esc(a.driver)}</b>: ${a.items.map(it => `<span class="achievementBadge ${it.cls}">${it.label}</span>`).join(' ')}`
    ).join('<br>');
    insights.push({ icon:'🏆', sev:'ok', title:'Conquistas da corrida', detail });
  }

  // [FEATURE 1] Penalidades
  const penalties = summarizePenalties(s);
  if (penalties.length){
    const applied = penalties.filter(p => p.status === 'applied').length;
    const served = penalties.filter(p => p.status === 'served').length;
    const cancelled = penalties.filter(p => p.status === 'cancelled').length;
    const byDriver = {};
    penalties.forEach(p => { byDriver[p.driver] = (byDriver[p.driver] || 0) + 1; });
    const top = Object.entries(byDriver).sort((a,b)=>b[1]-a[1]).slice(0, 3);
    insights.push({
      icon:'🚨', sev: applied > 0 ? 'danger' : 'warn',
      title:`${penalties.length} penalidade${penalties.length>1?'s':''} aplicada${penalties.length>1?'s':''}`,
      detail: `<b>${applied}</b> pendente${applied!==1?'s':''} · <b>${served}</b> cumprida${served!==1?'s':''} · <b>${cancelled}</b> anulada${cancelled!==1?'s':''}. ` +
        `Mais penalizados: ${top.map(e => `<b>${esc(e[0])}</b> (${e[1]})`).join(' · ')}.`
    });
  }

  if (!finishers.length){
    if (retirees.length){
      insights.push({
        icon:'🛑', sev:'danger',
        title:`${retirees.length} abandono${retirees.length > 1 ? 's' : ''}`,
        detail: retirees.map(d => `<b>${esc(d.name)}</b>`).join(', ') + ' — nenhum piloto cruzou a bandeirada.'
      });
    }
    return insights;
  }

  const filteredSession = Object.assign({}, s, {drivers: finishers});
  const records = computeSessionRecords(filteredSession);
  const incidents = s.incidents.filter(i => i.driver && finisherNames.has(i.driver));

  const totals = finishers.map(d => {
    const times = d.laps.map(parseLapSeconds).filter(t => t !== null);
    const total = times.length ? times.reduce((a,b)=>a+b,0) : null;
    return {name: d.name, pos: (d.position && d.position !== 9999) ? d.position : null, total, laps: times.length};
  }).filter(r => r.total !== null).sort((a,b)=> (a.pos||999) - (b.pos||999));
  const leader = totals[0];

  // Vencedor + margem
  if (isRace){
    const winner = finishers.find(d => d.position === 1);
    if (winner){
      const wLaps = winner.lapsCount || winner.laps.length;
      const p2 = totals.find(t => t.pos === 2);
      let margin = '';
      if (leader && p2 && leader.laps === p2.laps && p2.name !== leader.name){
        const diff = p2.total - leader.total;
        margin = ` Margem de <b>${fmtLapTime(diff)}${diff < 60 ? 's' : ''}</b> sobre <b>${esc(p2.name)}</b> (P2).`;
      }
      insights.push({
        icon:'🏆', sev:'ok', title:'Vencedor da corrida',
        detail: `<b>${esc(winner.name)}</b> cruzou a linha em primeiro${wLaps ? ` completando <b>${wLaps}</b> voltas` : ''}.${margin}`
      });
    }
    const podium = finishers.filter(d => d.position >= 1 && d.position <= 3).sort((a,b)=> a.position - b.position);
    if (podium.length === 3){
      const icons = ['🥇','🥈','🥉'];
      const podiumText = podium.map((d, i) => {
        const t = totals.find(r => r.name === d.name);
        let gapText = '—';
        if (i > 0 && leader && t && t.laps === leader.laps) gapText = `+${fmtLapTime(t.total - leader.total)}`;
        return `${icons[i]} <b>${esc(d.name)}</b> <span style="color:var(--muted)">(${gapText})</span>`;
      }).join(' · ');
      insights.push({ icon:'🏅', sev:'ok', title:'Pódio completo', detail: podiumText + '.' });
    }
  }

  // Melhor volta
  if (records.bestLap !== null){
    const owner = finishers.find(d => {
      const bl = parseFloat(d.bestLap);
      return !isNaN(bl) && Math.abs(bl - records.bestLap) < 0.0005;
    });
    const ownerName = owner ? owner.name : records.bestLapDriver;
    insights.push({
      icon:'⭐', sev:'ok', title:'Melhor volta da sessão',
      detail: `<b>${esc(ownerName)}</b> cravou <b>${fmtLapTime(records.bestLap)}</b>.` +
        (records.bestSector.s1 !== null ? ` Setores: S1 ${fmtLapTime(records.bestSector.s1)} · S2 ${records.bestSector.s2!==null?fmtLapTime(records.bestSector.s2):'-'} · S3 ${records.bestSector.s3!==null?fmtLapTime(records.bestSector.s3):'-'}` : '')
    });
  }

  // Top 5 voltas
  {
    const allLaps = [];
    finishers.forEach(d => {
      d.laps.forEach(l => {
        if (l.pit === '1') return;
        const t = parseLapSeconds(l);
        if (t !== null) allLaps.push({driver: d.name, time: t});
      });
    });
    allLaps.sort((a,b)=> a.time - b.time);
    const top = allLaps.slice(0, 5);
    if (top.length >= 3){
      const fastest = top[0].time;
      insights.push({
        icon:'⚡', sev:'info', title:'Top 5 voltas mais rápidas',
        detail: top.map((r, i) => `<b>${esc(r.driver)}</b> ${fmtLapTime(r.time)}${i === 0 ? '' : ` <span style="color:var(--muted)">(+${(r.time - fastest).toFixed(3)})</span>`}`).join(' · ') + '.'
      });
    }
  }

  // Setores
  if (records.bestSector.s1 !== null){
    const owners = {s1: null, s2: null, s3: null};
    finishers.forEach(d => {
      d.laps.forEach(l => {
        ['s1','s2','s3'].forEach(k => {
          const v = parseFloat(l[k]);
          if (!isNaN(v) && v > 0 && records.bestSector[k] !== null && Math.abs(v - records.bestSector[k]) < 0.0005) owners[k] = d.name;
        });
      });
    });
    const parts = [];
    if (owners.s1) parts.push(`S1: <b>${esc(owners.s1)}</b> (${fmtLapTime(records.bestSector.s1)})`);
    if (owners.s2) parts.push(`S2: <b>${esc(owners.s2)}</b> (${fmtLapTime(records.bestSector.s2)})`);
    if (owners.s3) parts.push(`S3: <b>${esc(owners.s3)}</b> (${fmtLapTime(records.bestSector.s3)})`);
    if (parts.length) insights.push({ icon:'🥉', sev:'ok', title:'Donos dos melhores setores', detail: parts.join(' · ') + '.' });
  }

  // Pace
  {
    const paces = finishers.map(d => {
      const times = d.laps.map(parseLapSeconds).filter(t => t !== null);
      const avg = times.length ? times.reduce((a,b)=>a+b,0) / times.length : null;
      return avg !== null ? {name: d.name, avg} : null;
    }).filter(Boolean).sort((a,b)=> a.avg - b.avg);
    if (paces.length >= 2){
      const fastest = paces[0], slowest = paces[paces.length - 1];
      insights.push({
        icon:'🏎️', sev:'info', title:'Ritmo médio (pace)',
        detail: `Mais rápido: <b>${esc(fastest.name)}</b> (${fmtLapTime(fastest.avg)}) · Mais lento: <b>${esc(slowest.name)}</b> (${fmtLapTime(slowest.avg)}). Amplitude de <b>${fmtLapTime(slowest.avg - fastest.avg)}</b>.`
      });
    }
  }

  // Consistência
  const consRows = finishers.map(d => { const c = computeConsistency(d); return c ? Object.assign({name: d.name}, c) : null; }).filter(Boolean);
  if (consRows.length >= 2){
    consRows.sort((a,b)=> b.pct - a.pct);
    const best = consRows[0], worst = consRows[consRows.length - 1];
    insights.push({
      icon:'📈', sev:'ok', title:'Piloto mais consistente',
      detail: `<b>${esc(best.name)}</b> com <b>${best.pct.toFixed(1)}%</b> — melhor volta ${fmtLapTime(best.best)}, média ${fmtLapTime(best.avgNonBest)}.`
    });
    if (worst.pct < 85 && worst.name !== best.name){
      insights.push({
        icon:'📉', sev:'warn', title:'Piloto menos consistente',
        detail: `<b>${esc(worst.name)}</b> com <b>${worst.pct.toFixed(1)}%</b> — ritmo irregular.`
      });
    }
    const acima90 = consRows.filter(c => c.pct >= 90).length;
    const entre85_90 = consRows.filter(c => c.pct >= 85 && c.pct < 90).length;
    const abaixo85 = consRows.filter(c => c.pct < 85).length;
    const parts = [`<b>${acima90}</b> acima de 90%`];
    if (entre85_90) parts.push(`<b>${entre85_90}</b> entre 85–90%`);
    if (abaixo85) parts.push(`<b>${abaixo85}</b> abaixo de 85%`);
    insights.push({ icon:'🎯', sev:'info', title:'Distribuição de consistência', detail: parts.join(' · ') + ` (de ${consRows.length} finalizadores).` });
  }

  // Taxa de conclusão
  {
    const total = finishers.length + retirees.length;
    if (total >= 2){
      const pct = (finishers.length / total) * 100;
      insights.push({
        icon:'✅', sev: pct >= 80 ? 'ok' : (pct >= 60 ? 'info' : 'warn'),
        title:'Taxa de conclusão',
        detail: `<b>${finishers.length}</b> de <b>${total}</b> competidores cruzaram a bandeirada (<b>${pct.toFixed(0)}%</b>).`
      });
    }
  }

  // Abandonos
  if (retirees.length){
    const list = retirees.slice(0, 10).map(d => {
      const laps = d.lapsCount || d.laps.length || 0;
      const stLbl = /dq|dsq/i.test(d.status) ? 'DSQ' : 'DNF';
      const lapInfo = laps ? ` · ${laps} volta${laps > 1 ? 's' : ''}` : '';
      return `<b>${esc(d.name)}</b> <span style="color:var(--muted)">(${stLbl}${lapInfo})</span>`;
    }).join(', ');
    insights.push({
      icon:'🛑', sev:'danger',
      title:`${retirees.length} abandono${retirees.length > 1 ? 's' : ''} / desclassificaç${retirees.length > 1 ? 'ões' : 'ão'}`,
      detail: list + (retirees.length > 10 ? ` e mais ${retirees.length - 10}...` : '.')
    });
  }

  // Incidentes
  const totalInc = incidents.length;
  if (totalInc){
    const graves = incidents.filter(i => severityClass(i.severity) === 'grave').length;
    const moderados = incidents.filter(i => severityClass(i.severity) === 'moderado').length;
    const leves = totalInc - graves - moderados;
    insights.push({
      icon:'⚠️', sev: graves > 0 ? 'danger' : (moderados > 0 ? 'warn' : 'info'),
      title:`${totalInc} incidente${totalInc > 1 ? 's' : ''} entre finalizadores`,
      detail:`<b>${graves}</b> grave${graves !== 1 ? 's' : ''} · <b>${moderados}</b> moderado${moderados !== 1 ? 's' : ''} · <b>${leves}</b> leve${leves !== 1 ? 's' : ''}.`
    });
  } else if (finishers.length){
    insights.push({ icon:'🎉', sev:'ok', title:'Sessão sem incidentes', detail:'Nenhum incidente entre os finalizadores.' });
  }

  // Pilotos mais envolvidos
  if (totalInc){
    const porPiloto = {};
    incidents.forEach(i => { if (i.driver) porPiloto[i.driver] = (porPiloto[i.driver] || 0) + 1; });
    const top3 = Object.entries(porPiloto).sort((a,b)=> b[1] - a[1]).slice(0, 3);
    if (top3.length && top3[0][1] >= 2){
      insights.push({
        icon:'👤', sev: top3[0][1] >= 5 ? 'danger' : 'warn',
        title:'Pilotos mais envolvidos em incidentes',
        detail: top3.map(e => `<b>${esc(e[0])}</b> (${e[1]})`).join(' · ') + '.'
      });
    }
  }

  // Veículo vs pista
  if (totalInc){
    const vv = incidents.filter(i => i.isVehicle).length;
    const pt = totalInc - vv;
    if (vv > 0){
      insights.push({
        icon:'💥', sev: vv > totalInc * 0.5 ? 'warn' : 'info',
        title:'Contatos veículo × veículo',
        detail:`<b>${vv}</b> contato${vv > 1 ? 's' : ''} entre carros e <b>${pt}</b> contato${pt > 1 ? 's' : ''} com pista/objeto.`
      });
    }
  }

  // Voltas com mais ocorrências
  if (totalInc){
    const porVolta = {};
    incidents.forEach(i => { if (i.lap != null) porVolta[i.lap] = (porVolta[i.lap] || 0) + 1; });
    const top2 = Object.entries(porVolta).sort((a,b)=> b[1] - a[1]).slice(0, 2);
    if (top2.length && Number(top2[0][1]) >= 3){
      insights.push({
        icon:'🔥', sev:'warn', title:'Voltas com mais ocorrências',
        detail: top2.map(e => `V${e[0]}: <b>${e[1]}</b>`).join(' · ') + ' — possível ponto de tensão.'
      });
    }
  }

  // Corrida limpa
  if (finishers.length >= 3 && totalInc > 0){
    const clean = finishers.filter(d => !incidents.some(i => i.driver === d.name));
    if (clean.length && clean.length < finishers.length){
      const list = clean.length <= 5
        ? clean.map(d => `<b>${esc(d.name)}</b>`).join(', ')
        : `<b>${clean.slice(0, 4).map(d => esc(d.name)).join('</b>, <b>')}</b> e mais ${clean.length - 4}`;
      insights.push({
        icon:'🎯', sev:'ok', title:'Pilotos com corrida limpa',
        detail: list + ` — ${clean.length} finalizador${clean.length > 1 ? 'es' : ''} sem incidentes registrados.`
      });
    }
  }

  // Pit stops
  {
    const pitData = finishers.map(d => ({name: d.name, pits: parseInt(d.pitstops, 10) || 0}));
    if (pitData.length >= 2){
      const avgPits = pitData.reduce((a,b)=> a + b.pits, 0) / pitData.length;
      const maxPit = pitData.reduce((a,b)=> b.pits > a.pits ? b : a);
      const zeroPit = pitData.filter(d => d.pits === 0);
      if (maxPit.pits >= 2 && maxPit.pits >= avgPits + 1.5){
        insights.push({
          icon:'🔧', sev:'info', title:'Pit stop fora do padrão',
          detail:`<b>${esc(maxPit.name)}</b> fez <b>${maxPit.pits}</b> paradas (média: ${avgPits.toFixed(1)}).`
        });
      }
      if (isRace && zeroPit.length >= 2 && zeroPit.length <= finishers.length * 0.3){
        insights.push({ icon:'⛽', sev:'info', title:'Pilotos sem pit stop',
          detail: zeroPit.map(d => `<b>${esc(d.name)}</b>`).join(', ') + '.' });
      }
    }
  }

  // Remontadas / quedas
  if (isRace){
    const remontadas = [], perdas = [];
    finishers.forEach(d => {
      const grid = parseInt(d.gridPos, 10);
      const final = (d.position && d.position !== 9999) ? d.position : null;
      if (!isNaN(grid) && grid > 0 && final !== null){
        const delta = grid - final;
        if (delta >= 5)  remontadas.push({name: d.name, grid, final, delta});
        if (delta <= -5) perdas.push({name: d.name, grid, final, delta: -delta});
      }
    });
    remontadas.sort((a,b)=> b.delta - a.delta);
    perdas.sort((a,b)=> b.delta - a.delta);
    if (remontadas.length){
      insights.push({ icon:'🚀', sev:'ok', title:`Remontada${remontadas.length > 1 ? 's' : ''} de destaque`,
        detail: remontadas.slice(0, 3).map(r => `<b>${esc(r.name)}</b>: P${r.grid} → P${r.final} (+${r.delta})`).join(' · ') + '.' });
    }
    if (perdas.length){
      insights.push({ icon:'📉', sev:'warn', title:`Queda${perdas.length > 1 ? 's' : ''} de posição`,
        detail: perdas.slice(0, 3).map(r => `<b>${esc(r.name)}</b>: P${r.grid} → P${r.final} (-${r.delta})`).join(' · ') + '.' });
    }
  }

  // Disputas <2s
  {
    const close = [];
    for (let i = 0; i < totals.length - 1; i++){
      if (totals[i].laps !== totals[i+1].laps) continue;
      const diff = totals[i+1].total - totals[i].total;
      if (diff >= 0) close.push({a: totals[i], b: totals[i+1], diff});
    }
    close.sort((a,b)=> a.diff - b.diff);
    const under2s = close.filter(c => c.diff < 2);
    if (under2s.length){
      insights.push({ icon:'⚔️', sev:'ok',
        title:`${under2s.length} disputa${under2s.length > 1 ? 's' : ''} com menos de 2s`,
        detail: under2s.slice(0, 3).map(c => `P${c.a.pos} <b>${esc(c.a.name)}</b> vs P${c.b.pos} <b>${esc(c.b.name)}</b>: ${c.diff.toFixed(3)}s`).join(' · ') });
    } else if (close.length){
      const c = close[0];
      insights.push({ icon:'⚔️', sev:'ok', title:'Duelo mais acirrado',
        detail: `P${c.a.pos} <b>${esc(c.a.name)}</b> e P${c.b.pos} <b>${esc(c.b.name)}</b> separados por <b>${c.diff.toFixed(3)}s</b>.` });
    }
  }

  // Voltas >107%
  {
    let badCount = 0;
    const badDrivers = {};
    finishers.forEach(d => {
      const personal = driverPersonalRecords(d);
      d.laps.forEach(l => {
        if (classifyLapCell(l, isRace, records, personal) === 'bad'){
          badCount++;
          badDrivers[d.name] = (badDrivers[d.name] || 0) + 1;
        }
      });
    });
    if (badCount > 0){
      const topBad = Object.entries(badDrivers).sort((a,b)=> b[1] - a[1]).slice(0, 3).map(e => `<b>${esc(e[0])}</b> (${e[1]})`).join(', ');
      insights.push({
        icon:'🐌', sev:'warn',
        title:`${badCount} volta${badCount > 1 ? 's' : ''} acima de 107%`,
        detail:`Pilotos com mais ocorrências: ${topBad}.`
      });
    }
  }

  // Chat com contestações
  {
    const reclamacoes = s.chat.filter(c => c.type === 'chat' && /reclam|falta|acidente|batida|toque|irregul|penalt|puniç|bandeira|violaç|burr|absurd/i.test(c.raw));
    if (reclamacoes.length >= 2){
      insights.push({
        icon:'💬', sev:'warn',
        title:`${reclamacoes.length} mensagem${reclamacoes.length > 1 ? 'ns' : ''} de contestação no chat`,
        detail:'Pilotos comentaram sobre incidentes ou irregularidades.'
      });
    }
  }

  return insights;
}
