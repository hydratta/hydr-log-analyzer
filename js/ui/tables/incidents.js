/* ═══════════════════════════════════════════════════════════════════
   Extraído do index.html (Fase 2, lote final): incidents.js
   Corpo das funções idêntico ao original (estado e referências vêm por import).
   ═══════════════════════════════════════════════════════════════════ */

import { SEVERITY_THRESHOLDS } from '../../config.js';
import { severityClass, severityLabel } from '../../core/incidents.js';
import { text } from '../../utils/dom.js';
import { esc, fmtRaceClock } from '../../utils/format.js';
import { openSeverityModal } from '../modals/severity.js';

export function buildIncidentTimeline(s, incidents, activeLap){
  const wrap = document.createElement('div');
  wrap.className = 'chartCard incTimelineWrap';
  wrap.innerHTML = '<div class="chartTitle">📊 Incidentes por volta</div>';
  const withLap = incidents.filter(i=>i.lap!==null && i.lap!==undefined);
  if (!withLap.length){
    const msg = incidents.length === 0
      ? 'Nenhum incidente atende aos filtros atuais.'
      : (incidents.length === s.incidents.length
          ? 'Não foi possível estimar a volta dos incidentes desta sessão.'
          : 'Nenhum incidente dos filtros atuais tem volta identificada.');
    wrap.innerHTML += `<div class="empty">${msg}</div>`;
    return wrap;
  }
  const minLap = Math.min(...withLap.map(i=>i.lap));
  const maxLap = Math.max(...withLap.map(i=>i.lap));
  const perLap = {};
  for (let l=minLap; l<=maxLap; l++) perLap[l] = {leve:0, moderado:0, grave:0, total:0};
  withLap.forEach(i=>{
    const cls = severityClass(i.severity);
    perLap[i.lap][cls]++;
    perLap[i.lap].total++;
  });
  const maxCount = Math.max(...Object.values(perLap).map(v=>v.total), 1);
  const track = document.createElement('div');
  track.className = 'incTimelineTrack';
  for (let l=minLap; l<=maxLap; l++){
    const info = perLap[l];
    const bar = document.createElement('div');
    bar.className = 'incTimelineBar' + (activeLap === l ? ' active' : '');
    bar.dataset.lap = l;
    bar.tabIndex = 0;
    const heightPct = info.total ? Math.max(6, (info.total/maxCount)*100) : 0;
    const segs = [];
    if (info.grave) segs.push(`<div class="seg seg-grave" style="flex:${info.grave}"></div>`);
    if (info.moderado) segs.push(`<div class="seg seg-moderado" style="flex:${info.moderado}"></div>`);
    if (info.leve) segs.push(`<div class="seg seg-leve" style="flex:${info.leve}"></div>`);
    bar.innerHTML = `<div class="incTimelineBarInner" style="height:${heightPct}%;">${segs.join('')}</div>`;
    bar.setAttribute('data-tooltip', `Volta ${l}: ${info.total} incidente(s)\n${info.grave} grave · ${info.moderado} moderado · ${info.leve} leve`);
    track.appendChild(bar);
  }
  wrap.appendChild(track);
  const labels = document.createElement('div');
  labels.className = 'incTimelineLabels';
  labels.innerHTML = `<span>Volta ${minLap} (início)</span><span>Volta ${maxLap} (fim)</span>`;
  wrap.appendChild(labels);
  const hint = document.createElement('span');
  hint.className = 'hint';
  hint.style.cssText = 'display:block;margin-top:8px;';
  hint.textContent = 'O gráfico reflete os filtros ativos. Clique em uma volta para filtrar a tabela abaixo.';
  wrap.appendChild(hint);
  return wrap;
}

export function renderIncidents(s){
  const wrap = document.createElement('div');
  if (!s.incidents.length){
    wrap.innerHTML = '<div class="empty">Nenhum incidente registrado nesta sessão. 🎉</div>';
    return wrap;
  }

  // ---- métricas rápidas ----
  const graves = s.incidents.filter(i=>severityClass(i.severity)==='grave').length;
  const moderados = s.incidents.filter(i=>severityClass(i.severity)==='moderado').length;
  const leves = s.incidents.filter(i=>severityClass(i.severity)==='leve').length;
  const veiculoVeiculo = s.incidents.filter(i=>i.isVehicle).length;
  const contatoPista = s.incidents.length - veiculoVeiculo;
  const porPiloto = {};
  s.incidents.forEach(i=>{ if(i.driver){ porPiloto[i.driver] = (porPiloto[i.driver]||0)+1; } });
  const pilotoTop = Object.entries(porPiloto).sort((a,b)=>b[1]-a[1])[0];

  const th = SEVERITY_THRESHOLDS;
  const stats = document.createElement('div');
  stats.className='statGrid';
  stats.innerHTML = `
    <div class="statCard danger"><div class="label">Graves (≥${th.grave.toFixed(2)}) <button class="pencilBtn" data-edit-severity>✎</button></div><div class="value">${graves}</div></div>
    <div class="statCard warn"><div class="label">Moderados <button class="pencilBtn" data-edit-severity>✎</button></div><div class="value">${moderados}</div></div>
    <div class="statCard ok"><div class="label">Leves <button class="pencilBtn" data-edit-severity>✎</button></div><div class="value">${leves}</div></div>
    <div class="statCard"><div class="label">Veículo x Veículo</div><div class="value">${veiculoVeiculo}</div></div>
    <div class="statCard"><div class="label">Contato c/ pista</div><div class="value">${contatoPista}</div></div>
    <div class="statCard"><div class="label">Piloto mais envolvido</div><div class="value" style="font-size:15px">${pilotoTop ? esc(pilotoTop[0])+' ('+pilotoTop[1]+')' : '-'}</div></div>
  `;
  stats.querySelectorAll('[data-edit-severity]').forEach(btn=>{
    btn.addEventListener('click', (e)=>{ e.stopPropagation(); openSeverityModal(); });
  });
  wrap.appendChild(stats);

  // [FEATURE 3] Matriz de Conflitos
  const clashesMap = {};
  s.incidents.filter(i => i.isVehicle).forEach(i => {
    if (!i.driver || !i.targetLabel) return;
    const pair = [i.driver, i.targetLabel].sort();
    const key = pair.join('|');
    if (!clashesMap[key]) clashesMap[key] = { a: pair[0], b: pair[1], count: 0, severity: 0 };
    clashesMap[key].count++;
    clashesMap[key].severity = Math.max(clashesMap[key].severity, i.severity);
  });
  const topClashes = Object.values(clashesMap).sort((a,b)=> b.count - a.count).slice(0, 5);

  if (topClashes.length > 0) {
    const clashCard = document.createElement('div');
    clashCard.className = 'chartCard';
    clashCard.innerHTML = `<div class="chartTitle">💥 Matriz de Conflitos (Top 5 pares)</div>
      <span class="hint" style="display:block;margin-bottom:12px;">Pares de pilotos com mais contatos de "veículo x veículo".</span>`;
    
    const clashTable = document.createElement('table');
    clashTable.className = 'incTable';
    clashTable.innerHTML = `<thead><tr><th>Confronto</th><th>Contatos</th><th>Pior Severidade</th></tr></thead>`;
    const tbodyC = document.createElement('tbody');
    topClashes.forEach(c => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td><b>${esc(c.a)}</b> <span style="color:var(--muted)">vs</span> <b>${esc(c.b)}</b></td>
        <td><span class="lapPill">${c.count} toque${c.count > 1 ? 's' : ''}</span></td>
        <td><span class="sevPill ${severityClass(c.severity)}">${c.severity.toFixed(2)} · ${severityLabel(c.severity)}</span></td>
      `;
      tbodyC.appendChild(tr);
    });
    clashTable.appendChild(tbodyC);
    clashCard.appendChild(clashTable);
    wrap.appendChild(clashCard);
  }

  // ---- Container da timeline ----
  const timelineContainer = document.createElement('div');
  wrap.appendChild(timelineContainer);

  // ---- filtros ----
  const driversWithIncidents = Array.from(new Set(s.incidents.map(i=>i.driver).filter(Boolean))).sort();
  const filters = document.createElement('div');
  filters.className='incFilters';
  filters.innerHTML = `
    <input type="text" id="incSearch" placeholder="Buscar por piloto, alvo..." style="flex:1;min-width:200px;background:var(--bg2);border:1px solid var(--border);color:var(--text);padding:8px 12px;border-radius:2px;font-size:13px;">
    <div class="grp">
      <span class="lbl">Severidade</span>
      <div class="chipToggle active" data-sev="all">Todas</div>
      <div class="chipToggle" data-sev="grave">Graves</div>
      <div class="chipToggle" data-sev="moderado">Moderados</div>
      <div class="chipToggle" data-sev="leve">Leves</div>
    </div>
    <button class="sortBtn" id="incResetFilters" data-tooltip="Limpar todos os filtros">↺ Limpar filtros</button>
    <div class="grp">
      <span class="lbl">Tipo</span>
      <div class="chipToggle active" data-type="all">Todos</div>
      <div class="chipToggle" data-type="vehicle">Veículo x Veículo</div>
      <div class="chipToggle" data-type="track">Contato c/ pista</div>
    </div>
    <select class="driverFilterSelect" id="incDriverFilter">
      <option value="all">Todos os pilotos</option>
      ${driversWithIncidents.map(d=>`<option value="${esc(d)}">${esc(d)}</option>`).join('')}
    </select>
    <button class="sortBtn active" id="sortEt">⏱ Por tempo</button>
    <button class="sortBtn" id="sortSev">🔺 Por severidade</button>
  `;
  wrap.appendChild(filters);

  const countEl = document.createElement('div');
  countEl.className='incCount';
  wrap.appendChild(countEl);
  const tableWrap = document.createElement('div');
  tableWrap.className='logBox';
  wrap.appendChild(tableWrap);

  let sevFilter='all', typeFilter='all', driverFilter='all', sortMode='et', lapFilter='all';

  function getFilteredIncidents(includeLapFilter){
    const term = filters.querySelector('#incSearch').value.toLowerCase();
    return s.incidents.filter(i=>{
      if (sevFilter!=='all' && severityClass(i.severity)!==sevFilter) return false;
      if (typeFilter!=='all' && i.targetType!==typeFilter) return false;
      if (driverFilter!=='all' && i.driver!==driverFilter) return false;
      if (term && !i.raw.toLowerCase().includes(term)) return false;
      if (includeLapFilter && lapFilter!=='all' && i.lap!==lapFilter) return false;
      return true;
    });
  }
  function renderTimelineInto(container, incidents, activeLap){
    container.innerHTML = '';
    container.appendChild(buildIncidentTimeline(s, incidents, activeLap));
    container.querySelectorAll('.incTimelineBar').forEach(bar=>{
      bar.addEventListener('click', ()=>{
        const lapNum = parseInt(bar.dataset.lap,10);
        lapFilter = (lapFilter === lapNum) ? 'all' : lapNum;
        draw();
      });
    });
  }
  function draw(){
    let list = getFilteredIncidents(true);
    list = list.slice().sort((a,b)=> sortMode==='sev' ? (b.severity-a.severity) : (a.et-b.et));
    const timelineIncidents = getFilteredIncidents(false);
    renderTimelineInto(timelineContainer, timelineIncidents, lapFilter);
    countEl.textContent = lapFilter==='all'
      ? `${list.length} de ${s.incidents.length} incidentes exibidos`
      : `${list.length} de ${s.incidents.length} incidentes exibidos · filtrando pela Volta ${lapFilter}`;
    if (!list.length){
      tableWrap.innerHTML = '<div class="empty">Nenhum incidente encontrado com esses filtros.</div>';
      return;
    }
    const table = document.createElement('table');
    table.className='incTable';
    table.innerHTML = `<thead><tr><th>Tempo</th><th>Volta</th><th>Piloto</th><th>Tipo</th><th>Envolvido / Objeto</th><th>Severidade</th></tr></thead>`;
    const tbody = document.createElement('tbody');
    list.forEach(i=>{
      const tr = document.createElement('tr');
      const typeHtml = i.isVehicle
        ? `<span class="typePill">🚗 Veículo x Veículo</span>`
        : `<span class="typePill track">🧱 Contato c/ pista</span>`;
      const lapHtml = i.lap ? `<span class="lapPill">V${i.lap}</span>` : '<span class="small">-</span>';
      tr.innerHTML = `
        <td>${fmtRaceClock(i.et)}</td>
        <td>${lapHtml}</td>
        <td>${i.driver ? esc(i.driver) : '<span class="small">desconhecido</span>'}</td>
        <td>${typeHtml}</td>
        <td>${esc(i.targetLabel)}</td>
        <td><span class="sevPill ${severityClass(i.severity)}">${i.severity.toFixed(2)} · ${severityLabel(i.severity)}</span></td>
      `;
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    tableWrap.innerHTML='';
    tableWrap.appendChild(table);
  }
  filters.querySelectorAll('[data-sev]').forEach(ch=>{
    ch.addEventListener('click', ()=>{
      filters.querySelectorAll('[data-sev]').forEach(x=>x.classList.remove('active'));
      ch.classList.add('active');
      sevFilter = ch.getAttribute('data-sev');
      draw();
    });
  });
  filters.querySelectorAll('[data-type]').forEach(ch=>{
    ch.addEventListener('click', ()=>{
      filters.querySelectorAll('[data-type]').forEach(x=>x.classList.remove('active'));
      ch.classList.add('active');
      typeFilter = ch.getAttribute('data-type');
      draw();
    });
  });
  filters.querySelector('#incDriverFilter').addEventListener('change', (e)=>{ driverFilter = e.target.value; draw(); });
  filters.querySelector('#incSearch').addEventListener('input', draw);
  filters.querySelector('#sortEt').addEventListener('click', ()=>{
    sortMode='et';
    filters.querySelector('#sortEt').classList.add('active');
    filters.querySelector('#sortSev').classList.remove('active');
    draw();
  });
  filters.querySelector('#sortSev').addEventListener('click', ()=>{
    sortMode='sev';
    filters.querySelector('#sortSev').classList.add('active');
    filters.querySelector('#sortEt').classList.remove('active');
    draw();
  });
  filters.querySelector('#incResetFilters').addEventListener('click', ()=>{
    sevFilter = 'all'; typeFilter = 'all'; driverFilter = 'all'; lapFilter = 'all'; sortMode = 'et';
    filters.querySelector('#incSearch').value = '';
    filters.querySelectorAll('[data-sev]').forEach(x=>x.classList.toggle('active', x.getAttribute('data-sev') === 'all'));
    filters.querySelectorAll('[data-type]').forEach(x=>x.classList.toggle('active', x.getAttribute('data-type') === 'all'));
    filters.querySelector('#incDriverFilter').value = 'all';
    filters.querySelector('#sortEt').classList.add('active');
    filters.querySelector('#sortSev').classList.remove('active');
    draw();
  });
  draw();
  return wrap;
}
