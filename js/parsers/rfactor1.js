/* ═══════════════════════════════════════════════════════════════════
   Extraído do index.html (Fase 2, lote): rfactor1.js
   Corpo das funções idêntico ao original.
   ═══════════════════════════════════════════════════════════════════ */

import { parseLapSeconds } from '../core/statistics.js';
import { num, sessionLabel, text } from '../utils/dom.js';

/** Normaliza nomes de pilotos: remove espaços extras (ex.: "Enrique  Hydratta" -> "Enrique Hydratta"). */
const normName = s => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();

/** Número real, ou null se vazio/inválido. */
const numOrNull = s => { const n = parseFloat(s); return isNaN(n) ? null : n; };
/** Inteiro real, ou null se vazio/inválido. */
const intOrNull = s => { const n = parseInt(s, 10); return isNaN(n) ? null : n; };
/** Flag '1'/'0' do rFactor -> true/false; vazio ou outro valor -> null. */
const flagOrNull = s => (s === '1' ? true : (s === '0' ? false : null));

export function parseIncidentText(raw){
  const m = raw.match(/^(.*?)\((\d+)\)\s+reported contact\s+\(([\d.]+)\)\s+with\s+(.*)$/i);
  if (!m) return {driver: null, driverNum: null, severity: 0, targetType:'other', targetLabel: raw, isVehicle:false};
  const vMatch = m[4].match(/^another vehicle\s+(.*?)\((\d+)\)\s*$/i);
  if (vMatch) return {
    driver: normName(m[1]), driverNum: m[2], severity: parseFloat(m[3]),
    targetType:'vehicle', targetLabel: normName(vMatch[1]), targetNum: vMatch[2], isVehicle:true
  };
  return {
    driver: normName(m[1]), driverNum: m[2], severity: parseFloat(m[3]),
    targetType:'track', targetLabel: m[4].trim(), isVehicle:false
  };
}

export function parsePenaltyText(raw){
  const mRec = raw.match(/^(.+?)\s+received\s+(.+?)\s+penalty,\s*(\d+)s,\s*(\d+)laps\.\s*Result:\s*penalties=(\d+)/i);
  if (mRec) return {
    driver: normName(mRec[1]), action: 'received', type: mRec[2].trim(),
    durationSec: parseInt(mRec[3],10) || 0, durationLaps: parseInt(mRec[4],10) || 0,
    remainingPenalties: parseInt(mRec[5],10)
  };
  const mSrv = raw.match(/^(.+?)\s+served\s+(?:(\d+)(?:st|nd|rd|th)\s+)?(.+?)\s+penalty,\s*result:\s*penalties=(\d+)/i);
  if (mSrv) return {
    driver: normName(mSrv[1]), action: 'served', type: mSrv[3].trim(),
    servedCount: mSrv[2] ? parseInt(mSrv[2],10) : 1,
    remainingPenalties: parseInt(mSrv[4],10)
  };
  return null;
}

export function parseScoreText(raw){
  const m = raw.match(/^(.+?)\((\d+)\)\s+lap=(\d+)\s+point=(\d+)\s+t=(-?[\d.]+)\s+et=([\d.]+)/);
  if (!m) return null;
  return {
    driver: normName(m[1]), carNum: m[2],
    lap: parseInt(m[3],10), point: parseInt(m[4],10),
    t: parseFloat(m[5]), et: parseFloat(m[6])
  };
}

export function parseStream(streamEl){
  const chat=[], incidents=[], scores=[], penalties=[];
  if (!streamEl) return {chat, incidents, scores, penalties};
  for (const node of streamEl.children){
    const et = parseFloat(node.getAttribute('et'));
    const raw = node.textContent.trim();
    if (node.tagName === 'Chat'){
      let type='chat';
      if (/entrou no jogo/i.test(raw)) type='join';
      else if (/abandonou o jogo|saiu do jogo|left the (game|server)/i.test(raw)) type='leave';
      chat.push({et, raw: raw.replace(/ {2,}/g, ' '), type});
    } else if (node.tagName === 'Incident'){
      incidents.push(Object.assign({et, raw}, parseIncidentText(raw)));
    } else if (node.tagName === 'Score'){
      const parsed = parseScoreText(raw);
      if (parsed) { parsed.et = et; parsed.raw = raw; scores.push(parsed); }
    } else if (node.tagName === 'Penalty'){
      const parsed = parsePenaltyText(raw);
      if (parsed) { parsed.et = et; parsed.raw = raw; penalties.push(parsed); }
    }
  }
  chat.sort((a,b)=> a.et - b.et);
  incidents.sort((a,b)=> a.et - b.et);
  return {chat, incidents, scores, penalties};
}

export function computeDriverLapStarts(d){
  if (d._lapStartsCache) return d._lapStartsCache;
  const sorted = d.laps.slice().sort((a,b)=>(parseInt(a.num,10)||0)-(parseInt(b.num,10)||0));
  const starts = [];
  for (let i=0; i<sorted.length; i++){
    const reported = parseFloat(sorted[i].et);
    const prevStart = i>0 ? starts[i-1] : 0;
    if (!isNaN(reported) && (i===0 || reported >= prevStart)) starts.push(reported);
    else {
      // Aqui conta a duração real da volta, mesmo se pilotada pela IA (por isso ignora o controle).
      const prevLapTime = i>0 ? parseLapSeconds({ ...sorted[i-1], control: 'player' }) : null;
      starts.push(prevStart + (prevLapTime!==null ? prevLapTime : 90));
    }
  }
  d._lapStartsCache = {sorted, starts};
  return d._lapStartsCache;
}

export function estimateLapHeuristic(driverName, et, drivers){
  if (!driverName || et===null || et===undefined || isNaN(et)) return null;
  const d = drivers.find(x => x.name === driverName);
  if (!d || !d.laps.length) return null;
  const {sorted, starts} = computeDriverLapStarts(d);
  for (let i=0; i<sorted.length; i++){
    const nextStart = (i+1<sorted.length) ? starts[i+1] : Infinity;
    if (et < nextStart || i===sorted.length-1) return parseInt(sorted[i].num,10);
  }
  return parseInt(sorted[0].num,10);
}

export function buildScoreLapTable(scores){
  const table = {};
  scores.forEach(s => {
    if (!s.driver) return;
    if (!table[s.driver]) table[s.driver] = [];
    table[s.driver].push({lap: s.lap, et: s.et});
  });
  Object.values(table).forEach(arr => arr.sort((a,b)=> a.et - b.et));
  return table;
}

export function estimateLapFromScores(driverName, et, scoreTable){
  const rows = scoreTable[driverName];
  if (!rows || !rows.length) return null;
  let best = null;
  for (const r of rows){
    if (r.et <= et) best = r;
    else break;
  }
  return (best ? best.lap : rows[0].lap);
}

export function computeSessionStartEt(s){
  const candidates = [];
  s.drivers.forEach(d=>{
    if (!d.laps.length) return;
    const {starts} = computeDriverLapStarts(d);
    if (starts.length) candidates.push(starts[0]);
  });
  if (!candidates.length) return 0;
  candidates.sort((a,b)=>a-b);
  const mid = Math.floor(candidates.length/2);
  return candidates.length%2 ? candidates[mid] : (candidates[mid-1]+candidates[mid])/2;
}

export function enrichIncidentsWithLaps(session){
  session.raceStartEt = computeSessionStartEt(session);
  const scoreTable = buildScoreLapTable(session.scores || []);
  session.incidents.forEach(inc=>{
    let lap = estimateLapFromScores(inc.driver, inc.et, scoreTable);
    let source = 'score';
    if (lap === null){
      lap = estimateLapHeuristic(inc.driver, inc.et, session.drivers);
      source = 'heuristic';
    }
    inc.lap = lap;
    inc.lapSource = (lap !== null) ? source : null;
  });
}

export function parseDriver(driverEl){
  const laps = [];
  for (const lapEl of driverEl.getElementsByTagName('Lap')){
    laps.push({
      num: intOrNull(lapEl.getAttribute('num')), pos: intOrNull(lapEl.getAttribute('p')),
      et: numOrNull(lapEl.getAttribute('et')),
      s1: numOrNull(lapEl.getAttribute('s1')), s2: numOrNull(lapEl.getAttribute('s2')), s3: numOrNull(lapEl.getAttribute('s3')),
      fuel: numOrNull(lapEl.getAttribute('fuel')), pit: lapEl.getAttribute('pit') === '1',
      time: numOrNull(lapEl.textContent)
    });
  }
  // Controle por volta (ControlAndAids startLap/endLap): 'player' | 'ai' | 'mixed' | 'unknown'.
  // Voltas da IA ou mistas não contam para recordes (ver parseLapSeconds).
  const controlRanges = [];
  for (const el of driverEl.getElementsByTagName('ControlAndAids')){
    const start = parseInt(el.getAttribute('startLap'), 10);
    const end = parseInt(el.getAttribute('endLap'), 10);
    const head = (el.textContent.split(',')[0] || '').trim();
    const type = /^AIControl/i.test(head) ? 'ai' : /^MixedControl/i.test(head) ? 'mixed' : /^PlayerControl/i.test(head) ? 'player' : 'unknown';
    if (!isNaN(start) && !isNaN(end)) controlRanges.push({start, end, type});
  }
  laps.forEach(l => {
    const n = parseInt(l.num, 10);
    const r = controlRanges.find(c => n >= c.start && n <= c.end);
    l.control = r ? r.type : 'unknown';
  });
  const isNotDriverLap = l => l.control === 'ai' || l.control === 'mixed';

  // Melhor volta: se a do rFactor foi pilotada pela IA (ou mista), recalcula só com voltas do piloto.
  let bestLap = numOrNull(text(driverEl,'BestLapTime'));
  if (bestLap !== null && laps.some(l => isNotDriverLap(l) && l.time !== null && Math.abs(l.time - bestLap) < 0.0005)){
    const own = laps.filter(l => !isNotDriverLap(l) && l.time !== null && l.time > 0).map(l => l.time);
    bestLap = own.length ? Math.min(...own) : null;
  }

  // Tempo oficial de chegada (só existe em corridas terminadas) e fim da última volta
  // (horário da sessão: et da última volta + seu tempo), usado como estimativa quando não há FinishTime.
  const finishTime = numOrNull(text(driverEl,'FinishTime'));
  const sortedLaps = laps.slice().sort((a,b) => (a.num||0) - (b.num||0));
  const lastLap = sortedLaps[sortedLaps.length - 1];
  let lastLapEnd = null;
  if (lastLap){
    const valid = laps.map(l => l.time).filter(v => v !== null && v > 0);
    const avg = valid.length ? valid.reduce((a,b)=>a+b,0) / valid.length : null;
    const lapT = (lastLap.time !== null && lastLap.time > 0) ? lastLap.time : avg;
    if (lastLap.et !== null && lapT !== null) lastLapEnd = lastLap.et + lapT;
  }

  const posRaw = text(driverEl,'Position');
  return {
    finishTime,
    lastLapEnd,
    name: normName(text(driverEl,'Name')) || '(sem nome)',
    isAI: text(driverEl,'isPlayer') === '0', // pilotos da IA (sessões offline)
    carType: text(driverEl,'CarType'), carClass: text(driverEl,'CarClass'),
    carNumber: text(driverEl,'CarNumber'), team: text(driverEl,'TeamName'),
    gridPos: intOrNull(text(driverEl,'GridPos')),
    position: posRaw ? parseInt(posRaw,10) : 9999,
    classPosition: intOrNull(text(driverEl,'ClassPosition')),
    points: intOrNull(text(driverEl,'Points')),
    bestLap,
    lapsCount: intOrNull(text(driverEl,'Laps')),
    pitstops: intOrNull(text(driverEl,'Pitstops')) || 0,
    status: text(driverEl,'FinishStatus') || 'None',
    dnfReason: text(driverEl,'DNFReason'),
    aids: parseControlAndAids(driverEl),
    laps
  };
}

export function parseControlAndAids(driverEl){
  const entries = driverEl.getElementsByTagName('ControlAndAids');
  const active = {tc:null, abs:null, stability:false, autoShift:false, clutch:false, autoBlip:false, autoLift:false, opposite:false,
                  steering:null, braking:null, autoPit:false};
  for (const el of entries){
    const raw = el.textContent;
    const tcM = raw.match(/TC=(\d+)/);  if (tcM) active.tc = Math.max(active.tc||0, parseInt(tcM[1]));
    const absM = raw.match(/ABS=(\d+)/); if (absM) active.abs = Math.max(active.abs||0, parseInt(absM[1]));
    const stM = raw.match(/Stability=(\d+)/); if (stM) active.stability = true;
    if (/AutoShift/i.test(raw)) active.autoShift = true;
    if (/\bClutch\b/i.test(raw)) active.clutch = true;
    if (/AutoBlip/i.test(raw)) active.autoBlip = true;
    if (/AutoLift/i.test(raw)) active.autoLift = true;
    if (/Opposite/i.test(raw)) active.opposite = true;
    const steerM = raw.match(/Steering=(\d+)/); if (steerM) active.steering = Math.max(active.steering||0, parseInt(steerM[1], 10));
    const brakeM = raw.match(/Braking=(\d+)/);  if (brakeM) active.braking = Math.max(active.braking||0, parseInt(brakeM[1], 10));
    if (/AutoPit/i.test(raw)) active.autoPit = true;
  }
  return entries.length ? active : null;
}

export function parseSession(tag, sessionEl){
  const streamEl = sessionEl.getElementsByTagName('Stream')[0];
  const {chat, incidents, scores, penalties} = parseStream(streamEl);
  const drivers = [];
  for (const child of sessionEl.children){
    if (child.tagName === 'Driver') drivers.push(parseDriver(child));
  }
  drivers.sort((a,b)=> (a.position||9999) - (b.position||9999));
  const session = {
    tag, label: sessionLabel(tag),
    dateTime: text(sessionEl,'TimeString'),
    minutes: intOrNull(text(sessionEl,'Minutes')),
    lapsPlanned: intOrNull(text(sessionEl,'Laps')),
    chat, incidents, scores, penalties, drivers
  };
  enrichIncidentsWithLaps(session);
  return session;
}

export function parseLogXML(xmlText, fileName){
  const parser = new DOMParser();
  const xml = parser.parseFromString(xmlText, 'application/xml');
  if (xml.getElementsByTagName('parsererror').length) return {error:'Não foi possível interpretar este arquivo XML.', fileName};
  const rr = xml.getElementsByTagName('RaceResults')[0];
  if (!rr) return {error:'Estrutura de log rFactor não encontrada (tag <RaceResults> ausente).', fileName};
  const meta = {
    serverName: text(rr,'ServerName'), playerFile: text(rr,'PlayerFile'),
    timeString: text(rr,'TimeString'), mod: text(rr,'Mod'),
    trackVenue: text(rr,'TrackVenue'), trackCourse: text(rr,'TrackCourse'),
    trackEvent: text(rr,'TrackEvent'), trackLength: numOrNull(text(rr,'TrackLength')),
    raceLaps: intOrNull(text(rr,'RaceLaps')), vehiclesAllowed: text(rr,'VehiclesAllowed'),
    gameVersion: text(rr,'GameVersion'),
    fixedSetups: flagOrNull(text(rr,'FixedSetups')), fixedUpgrades: flagOrNull(text(rr,'FixedUpgrades')),
    mechFailRate: numOrNull(text(rr,'MechFailRate')), damageMult: numOrNull(text(rr,'DamageMult')),
    fuelMult: numOrNull(text(rr,'FuelMult')), tireMult: numOrNull(text(rr,'TireMult'))
  };
  const sessions = [];
  const knownMeta = ['Setting','ServerName','PlayerFile','DateTime','TimeString','Mod','Season',
    'TrackVenue','TrackCourse','TrackEvent','TrackLength','GameVersion','Dedicated','ConnectionType',
    'RaceLaps','RaceTime','MechFailRate','DamageMult','FuelMult','TireMult','VehiclesAllowed',
    'ParcFerme','FixedSetups','FreeSettings','FixedUpgrades'];
  for (const child of rr.children){
    if (knownMeta.indexOf(child.tagName) === -1){
      try { sessions.push(parseSession(child.tagName, child)); }
      catch(err){
        console.error('Erro ao interpretar sessão', child.tagName, err);
        sessions.push({tag:child.tagName, label:sessionLabel(child.tagName)+' (erro)',
          dateTime:'', minutes:null, lapsPlanned:null, chat:[], incidents:[], scores:[], penalties:[], drivers:[],
          parseError:(err&&err.message)||String(err)});
      }
    }
  }
  return {fileName, meta, sessions};
}
