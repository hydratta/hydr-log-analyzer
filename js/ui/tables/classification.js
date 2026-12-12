/* ═══════════════════════════════════════════════════════════════════
   Extraído do index.html (Fase 2, lote final): classification.js
   Corpo das funções idêntico ao original (estado e referências vêm por import).
   ═══════════════════════════════════════════════════════════════════ */

import { computeSessionRecords, computeTimeRetiredMap } from '../../core/classification.js';
import { computeConsistency, computeIdealLap, parseLapSeconds } from '../../core/statistics.js';
import { text } from '../../utils/dom.js';
import { esc, fmtLapTime } from '../../utils/format.js';
import { openLapModal } from '../modals/lap.js';
import { aidsBadgesHtml } from './laps.js';

export function renderClassification(s, fileIdx, si){
  const wrap = document.createElement('div');
  if (!s.drivers.length){
    wrap.innerHTML = '<div class="empty">Sem dados de classificação para esta sessão.</div>';
    return wrap;
  }
  const records = computeSessionRecords(s);
  const isRace = /race/i.test(s.tag);
  const timeRetiredMap = computeTimeRetiredMap(s);

  // Pré-calcular dados ordenáveis de cada piloto
  const rowData = s.drivers.map(d => {
    const hasPos = d.position && d.position !== 9999;
    const isRetired = /dnf|dq|dsq/i.test(d.status || '');
    const grid = parseInt(d.gridPos, 10);
    const up = (isRace && !isNaN(grid) && grid > 0 && hasPos && !isRetired) ? (grid - d.position) : null;
    const cons = computeConsistency(d);
    const idealLap = computeIdealLap(d);
    let led = null;
    if (isRace){
      led = d.laps.filter(l => parseInt(l.pos,10) === 1).length;
    }
    return {
      driver: d,
      position: hasPos ? d.position : 9999,
      up, upRaw: up,
      carNumber: parseInt(d.carNumber, 10) || 0,
      name: d.name,
      carType: d.carType || d.carClass || '',
      laps: parseInt(d.lapsCount, 10) || d.laps.length,
      totalTime: (()=>{ const times = d.laps.map(parseLapSeconds).filter(t => t !== null); return times.length ? times.reduce((a,b)=>a+b,0) : 99999; })(),
      bestLap: parseFloat(d.bestLap) || 99999,
      idealLap: idealLap || 99999,
      consistency: cons ? cons.pct : -1,
      led: led === null ? -1 : led,
      pits: parseInt(d.pitstops, 10) || 0,
      aids: d.aids
    };
  });

  let sortKey = 'position';
  let sortDir = 'asc';
  let search = '';

  const controls = document.createElement('div');
  controls.className = 'filterRow';
  controls.style.marginBottom = '12px';
  controls.innerHTML = `<input type="text" id="classSearch" placeholder="Buscar piloto...">`;
  wrap.appendChild(controls);

  const scrollWrap = document.createElement('div');
  scrollWrap.style.cssText = 'overflow-x:auto;';
  const table = document.createElement('table');
  table.className='classTable';
  const tbody = document.createElement('tbody');

  const headers = [
    {key:'position', label:'Pos', tip:'Posição final na sessão'},
    {key:'up', label:'Up', tip:'Posições ganhas (+) ou perdidas (-) vs grid (só em Race)'},
    {key:'carNumber', label:'No', tip:'Número do carro'},
    {key:'name', label:'Driver', tip:''},
    {key:'carType', label:'Vehicle', tip:'Categoria/veículo', opcional:true},
    {key:'laps', label:'Laps', tip:'Voltas completadas'},
    {key:'totalTime', label:'Time / Retired', tip:'Tempo total do líder, gap, ou status de abandono'},
    {key:'bestLap', label:'Best lap', tip:'Melhor volta'},
    {key:'idealLap', label:'Ideal', tip:'Volta Ideal (soma dos melhores setores individuais)', opcional:true},
    {key:'consistency', label:'Consistency', tip:'Consistência de ritmo', opcional:true},
    {key:'led', label:'Led', tip:'Voltas em 1º lugar (só em Race)', opcional:true},
    {key:'pits', label:'Pits', tip:'Número de pit stops', opcional:true},
    {key:'aids', label:'Aids', tip:'Assistências em uso'}
  ];

  function renderHeader(){
    const thead = document.createElement('thead');
    const tr = document.createElement('tr');
    headers.forEach(h => {
      const th = document.createElement('th');
      if (h.tip) th.setAttribute('data-tooltip', h.tip);
      th.className = 'sortable';
      if (h.opcional) th.classList.add('colOpcional');
      if (h.key === sortKey) th.classList.add(sortDir === 'asc' ? 'sort-asc' : 'sort-desc');
      th.textContent = h.label;
      th.tabIndex = 0;
      th.setAttribute('aria-sort', h.key === sortKey ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none');
      const ordenar = () => {
        if (sortKey === h.key){
          sortDir = sortDir === 'asc' ? 'desc' : 'asc';
        } else {
          sortKey = h.key;
          sortDir = 'asc';
        }
        renderTable();
        const novo = table.querySelector(`th[data-key="${h.key}"]`);
        if (novo) novo.focus();
      };
      th.dataset.key = h.key;
      th.onclick = ordenar;
      th.onkeydown = (e)=>{ if (e.key==='Enter' || e.key===' '){ e.preventDefault(); ordenar(); } };
      tr.appendChild(th);
    });
    thead.appendChild(tr);
    return thead;
  }

  function getSortValue(row, key){
    const v = row[key];
    if (v === null || v === undefined) return sortDir === 'asc' ? Infinity : -Infinity;
    if (typeof v === 'string') return v;
    return v;
  }

  function renderTable(){
    const sorted = rowData.slice().sort((a,b)=>{
      const va = getSortValue(a, sortKey);
      const vb = getSortValue(b, sortKey);
      let cmp;
      if (typeof va === 'string') cmp = va.localeCompare(vb);
      else cmp = (va < vb ? -1 : (va > vb ? 1 : 0));
      return sortDir === 'asc' ? cmp : -cmp;
    });
    const term = search.toLowerCase();
    const visible = term ? sorted.filter(r => r.name.toLowerCase().includes(term) || String(r.carNumber).includes(term)) : sorted;

    table.innerHTML = '';
    table.appendChild(renderHeader());
    tbody.innerHTML = '';

    visible.forEach((row, i)=>{
      const d = row.driver;
      const tr = document.createElement('tr');
      tr.className='driverRow';
      tr.tabIndex = 0;
      tr.setAttribute('role','button');
      tr.setAttribute('aria-haspopup','dialog');

      let posCell = row.position === 9999 ? '-' : row.position;
      if (row.position === 1) posCell = '🥇';
      else if (row.position === 2) posCell = '🥈';
      else if (row.position === 3) posCell = '🥉';

      let upHtml = '<span class="small">-</span>';
      if (row.up !== null){
        const tip = `Grid: P${parseInt(d.gridPos,10)} → Final: P${d.position}`;
        if (row.up > 0) upHtml = `<b style="color:var(--green)" data-tooltip="${tip}">+${row.up}</b>`;
        else if (row.up < 0) upHtml = `<b style="color:var(--danger)" data-tooltip="${tip}">${row.up}</b>`;
        else upHtml = `<span class="small" data-tooltip="${tip}">0</span>`;
      }

      const bestLapVal = parseFloat(d.bestLap);
      const isFastest = records.bestLap!==null && !isNaN(bestLapVal) && Math.abs(bestLapVal-records.bestLap)<0.0005;

      let consHtml = '<span class="small">-</span>';
      if (row.consistency >= 0){
        const color = row.consistency >= 95 ? 'var(--green)' : (row.consistency >= 85 ? 'var(--accent2)' : 'var(--danger)');
        consHtml = `<b style="color:${color}">${row.consistency.toFixed(1)}%</b>`;
      }

      let idealHtml = '<span class="small">-</span>';
      if (row.idealLap < 99999){
        const isBestIdeal = row.idealLap === Math.min(...rowData.map(r=>r.idealLap));
        idealHtml = `<b style="color:${isBestIdeal ? 'var(--purple)' : 'var(--text)'}">${fmtLapTime(row.idealLap)}</b>`;
      }

      let ledHtml = '<span class="small">-</span>';
      if (row.led >= 0 && row.led > 0) ledHtml = `<b>${row.led}</b>`;

      const timeRetiredHtml = timeRetiredMap.get(d.name) || '<span class="small">-</span>';
      const vehicleText = row.carType || '-';

      tr.innerHTML = `
        <td class="pos" data-tooltip="${row.position===9999?'-':'Posição '+row.position}">${posCell}</td>
        <td>${upHtml}</td>
        <td>${row.carNumber || '-'}</td>
        <td>${esc(d.name)}${d.isAI?' <span class="aidTag auto" data-tooltip="Piloto controlado pela IA (sessão offline)">IA</span>':''}${isFastest?' <span data-tooltip="Volta mais rápida da sessão">⭐</span>':''}</td>
        <td class="small">${esc(vehicleText)}</td>
        <td>${row.laps}</td>
        <td>${timeRetiredHtml}</td>
        <td>${fmtLapTime(d.bestLap)}</td>
        <td>${idealHtml}</td>
        <td>${consHtml}</td>
        <td>${ledHtml}</td>
        <td>${row.pits}</td>
        <td>${aidsBadgesHtml(row.aids)}</td>
      `;
      const openModal = ()=> openLapModal(d, s.label);
      headers.forEach((h, idx)=>{ if (h.opcional && tr.children[idx]) tr.children[idx].classList.add('colOpcional'); });
      tr.onclick = openModal;
      tr.onkeydown = (e)=>{ if (e.key==='Enter' || e.key===' '){ e.preventDefault(); openModal(); } };
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
  }

  controls.querySelector('#classSearch').addEventListener('input', e => {
    search = e.target.value;
    renderTable();
  });

  scrollWrap.appendChild(table);
  wrap.appendChild(scrollWrap);
  renderTable();
  return wrap;
}
