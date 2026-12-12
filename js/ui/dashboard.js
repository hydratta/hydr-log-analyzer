/* ═══════════════════════════════════════════════════════════════════
   Extraído do index.html (Fase 2, lote final): dashboard.js
   Corpo das funções idêntico ao original (estado e referências vêm por import).
   ═══════════════════════════════════════════════════════════════════ */

import { renderCharts } from '../charts/index.js';
import { detectSessionEvents, sessionIsEmpty } from '../core/achievements.js';
import { eventKey, isEmptyLog } from '../core/events.js';
import { state } from '../state.js';
import { text } from '../utils/dom.js';
import { esc, fmtDateTime, fmtRaceClock } from '../utils/format.js';
import { OfficialResults } from './official.js';
import { openCompareModal } from './modals/compare.js';
import { openSummaryModal } from './modals/summary.js';
import { renderSessionComparison } from './session-comparison.js';
import { renderChatLog } from './tables/chat.js';
import { renderClassification } from './tables/classification.js';
import { renderIncidents } from './tables/incidents.js';
import { renderPenalties } from './tables/penalties.js';

/** Mostrar ou não os arquivos vazios (restarts abortados) na barra de abas. */
let mostrarVazios = false;

export function buildDashboard(){
  const fileTabs = document.getElementById('fileTabs');
  const fileBlocks = document.getElementById('fileBlocks');
  fileTabs.innerHTML=''; fileBlocks.innerHTML='';
  mostrarVazios = false;
  const grupos = new Set(state.analyzedLogs.map(eventKey)).size;
  let grupoAtual = null;
  state.analyzedLogs.forEach((log, i)=>{
    // Rótulo do evento antes do primeiro arquivo de cada rodada (só quando há mais de uma)
    const chave = eventKey(log);
    if (grupos > 1 && chave !== grupoAtual){
      grupoAtual = chave;
      const rotulo = document.createElement('div');
      rotulo.className = 'fileGroupLabel';
      rotulo.dataset.grupo = chave;
      rotulo.textContent = chave;
      fileTabs.appendChild(rotulo);
    }
    const tab = document.createElement('div');
    tab.className='fileTab'+(i===0?' active':'');
    tab.dataset.grupo = chave;
    tab.tabIndex = 0;
    tab.textContent = log.fileName;
    // Arquivo em que todas as sessões estão sem voltas (típico de restart abortado)
    if (isEmptyLog(log)) {
      tab.textContent = log.fileName + ' · vazio';
      tab.classList.add('fileTabEmpty');
      tab.dataset.vazio = '1';
      tab.title = 'Nenhum piloto completou voltas neste arquivo (provavelmente um restart abortado)';
    }
    const ativar = ()=>{ state.activeState.fileIdx = i; switchFileTab(i); };
    tab.onclick = ativar;
    tab.onkeydown = (e)=>{ if (e.key==='Enter' || e.key===' '){ e.preventDefault(); ativar(); } };
    fileTabs.appendChild(tab);
    const block = document.createElement('div');
    block.className='fileBlock'+(i===0?' active':'');
    block.id = 'fileBlock_'+i;
    try { block.appendChild(renderFileContent(log, i)); }
    catch(err){
      console.error('Erro ao renderizar', log.fileName, err);
      const errBox = document.createElement('div');
      errBox.className='empty';
      errBox.innerHTML = `⚠️ Erro ao processar <b>${esc(log.fileName)}</b>.<br><span class="small">${esc((err&&err.message)||String(err))}</span>`;
      block.appendChild(errBox);
    }
    fileBlocks.appendChild(block);
  });

  // Botão para mostrar/ocultar arquivos vazios (só quando há vazios e também arquivos com voltas)
  const vazios = state.analyzedLogs.filter(isEmptyLog).length;
  const temNaoVazio = state.analyzedLogs.some(l => !isEmptyLog(l));
  if (vazios > 0 && temNaoVazio){
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'fileTabsToggle';
    btn.id = 'fileTabsToggle';
    btn.onclick = ()=>{ mostrarVazios = !mostrarVazios; aplicarVisibilidadeAbas(); };
    fileTabs.appendChild(btn);
  }
  aplicarVisibilidadeAbas();
}

/** Oculta (ou mostra) os arquivos vazios, esconde rótulos de evento sem abas visíveis
 *  e troca para o primeiro arquivo visível se o atual ficou oculto. */
function aplicarVisibilidadeAbas(){
  const fileTabs = document.getElementById('fileTabs');
  const btn = document.getElementById('fileTabsToggle');
  const abas = [...document.querySelectorAll('.fileTab')];
  const ocultar = !mostrarVazios;
  abas.forEach(t => t.classList.toggle('fileTabHidden', ocultar && t.dataset.vazio === '1'));

  // Rótulos: escondidos quando a rodada não tem nenhuma aba visível
  const rotulos = [...fileTabs.querySelectorAll('.fileGroupLabel')];
  rotulos.forEach(r => {
    const temVisivel = abas.some(t => t.dataset.grupo === r.dataset.grupo && !t.classList.contains('fileTabHidden'));
    r.classList.toggle('fileTabHidden', !temVisivel);
  });

  if (btn){
    const n = state.analyzedLogs.filter(isEmptyLog).length;
    btn.textContent = mostrarVazios ? `Ocultar ${n} vazio${n>1?'s':''}` : `Mostrar ${n} vazio${n>1?'s':''}`;
    btn.setAttribute('aria-pressed', mostrarVazios ? 'true' : 'false');
  }

  // Se a aba ativa ficou oculta, ativa a primeira visível
  const idxAtivo = state.activeState.fileIdx;
  const ativa = abas[idxAtivo];
  if (ativa && ativa.classList.contains('fileTabHidden')){
    const primeira = abas.findIndex(t => !t.classList.contains('fileTabHidden'));
    if (primeira !== -1){
      state.activeState.fileIdx = primeira;
      switchFileTab(primeira);
    }
  }
}

export function switchFileTab(i){
  document.querySelectorAll('.fileTab').forEach((t,idx)=> t.classList.toggle('active', idx===i));
  document.querySelectorAll('.fileBlock').forEach((b,idx)=> b.classList.toggle('active', idx===i));
}

export function restoreActiveState(){
  const fileTabs = document.querySelectorAll('.fileTab');
  if (fileTabs[state.activeState.fileIdx]) fileTabs[state.activeState.fileIdx].click();
  const fileBlock = document.querySelectorAll('.fileBlock')[state.activeState.fileIdx];
  if (!fileBlock) return;
  const sessionTabs = fileBlock.querySelectorAll('.sessionTab');
  if (sessionTabs[state.activeState.sessionIdx]) sessionTabs[state.activeState.sessionIdx].click();
  const sessionPanel = fileBlock.querySelectorAll('.sessionPanel')[state.activeState.sessionIdx];
  if (!sessionPanel) return;
  const outerBtns = sessionPanel.querySelectorAll('.subnav:not(.chartsNav) > button');
  if (outerBtns[state.activeState.tabIdx]) outerBtns[state.activeState.tabIdx].click();
  if (state.activeState.tabIdx === 1){
    const chartBtns = sessionPanel.querySelectorAll('.chartsNav button');
    if (chartBtns[state.activeState.chartTabIdx]) chartBtns[state.activeState.chartTabIdx].click();
  }
}

export function renderFileContent(log, fileIdx){
  const wrap = document.createElement('div');
  if (log.error){
    wrap.innerHTML = `<div class="empty">⚠️ ${esc(log.error)}<br><span class="small">${esc(log.fileName)}</span></div>`;
    return wrap;
  }
  const m = log.meta;
  const header = document.createElement('div');
  header.className='sessionHeader';
  header.innerHTML = `
    <div class="item">Servidor<b>${esc(m.serverName||'-')}</b></div>
    <div class="item">Pista<b>${esc(m.trackVenue||'-')} — ${esc(m.trackCourse||'-')}</b></div>
    <div class="item">Evento<b>${esc(m.trackEvent||'-')}</b></div>
    <div class="item">Data<b>${fmtDateTime(m.timeString)}</b></div>
    <div class="item">Mod<b>${esc(m.mod||'-')}</b></div>
    <div class="item">Categoria<b>${esc(m.vehiclesAllowed||'-')}</b></div>
    <div class="item">Extensão<b>${m.trackLength ? (parseFloat(m.trackLength)/1000).toFixed(3)+' km' : '-'}</b></div>
  `;
  wrap.appendChild(header);

  if (!log.sessions.length){
    const e = document.createElement('div');
    e.className='empty';
    e.textContent = 'Nenhuma sessão (Practice/Qualify/Warmup/Race) encontrada neste log.';
    wrap.appendChild(e);
    return wrap;
  }

  const sTabs = document.createElement('div');
  sTabs.className='sessionTabs';
  const panelsWrap = document.createElement('div');

  log.sessions.forEach((s, si)=>{
    const t = document.createElement('div');
    t.className='sessionTab'+(si===0?' active':'');
    t.textContent = s.label;
    t.onclick = ()=>{
      state.activeState.sessionIdx = si;
      panelsWrap.querySelectorAll('.sessionPanel').forEach((p,idx)=>p.classList.toggle('active', idx===si));
      sTabs.querySelectorAll('.sessionTab').forEach((x,idx)=>x.classList.toggle('active', idx===si));
    };
    sTabs.appendChild(t);
    const panel = document.createElement('div');
    panel.className='sessionPanel'+(si===0?' active':'');
    panel.appendChild(renderSessionPanel(s, fileIdx, si, log.meta));
    panelsWrap.appendChild(panel);
  });

  /* [FEATURE 14] Aba extra "Comparar sessões" (só se ≥2 sessões) */
  if (log.sessions.length >= 2){
    const cmpTab = document.createElement('div');
    cmpTab.className = 'sessionTab';
    cmpTab.textContent = '🔀 Comparar sessões';
    cmpTab.onclick = ()=>{
      panelsWrap.querySelectorAll('.sessionPanel').forEach(p => p.classList.remove('active'));
      sTabs.querySelectorAll('.sessionTab').forEach(x => x.classList.remove('active'));
      cmpTab.classList.add('active');
      cmpPanel.classList.add('active');
    };
    sTabs.appendChild(cmpTab);
    const cmpPanel = document.createElement('div');
    cmpPanel.className = 'sessionPanel';
    cmpPanel.appendChild(renderSessionComparison(log.sessions));
    panelsWrap.appendChild(cmpPanel);
  }

  wrap.appendChild(sTabs);
  wrap.appendChild(panelsWrap);
  return wrap;
}

export function renderSessionPanel(s, fileIdx, si, meta){
  meta = meta || {};
  const box = document.createElement('div');

  /* [FEATURE 15] Detectar eventos (restart, abort) */
  const events = detectSessionEvents(s);
  const isEmpty = sessionIsEmpty(s);
  // Corrida interrompida: o líder não completou as voltas previstas e ninguém tem tempo oficial de chegada
  const plannedLaps = parseInt(s.lapsPlanned, 10);
  const leaderLaps = Math.max(0, ...s.drivers.map(d => parseInt(d.lapsCount, 10) || 0));
  const interrupted = /^Race/i.test(s.tag) && !isEmpty
    && plannedLaps > 0 && plannedLaps !== 2147483647 && leaderLaps < plannedLaps
    && s.drivers.every(d => d.finishTime === null || d.finishTime === undefined);
  if (isEmpty || events.length || interrupted){
    const badges = document.createElement('div');
    badges.className = 'sessionEventBadges';
    if (isEmpty){
      const b = document.createElement('div');
      b.className = 'sessionEventBadge danger';
      b.innerHTML = '⚠️ Sessão sem dados — nenhum piloto completou voltas. Provavelmente um restart abortado.';
      badges.appendChild(b);
    }
    if (interrupted){
      const b = document.createElement('div');
      b.className = 'sessionEventBadge danger';
      b.innerHTML = `🏁 Corrida interrompida — o líder completou ${leaderLaps} de ${plannedLaps} voltas e o log não tem tempo oficial de chegada.`;
      badges.appendChild(b);
    }
    events.forEach(ev => {
      const b = document.createElement('div');
      b.className = 'sessionEventBadge warn';
      b.innerHTML = `🔄 ${esc(ev.label)} <span style="opacity:.7">— ${fmtRaceClock(ev.et)}</span>`;
      badges.appendChild(b);
    });
    box.appendChild(badges);
  }

  // Formato da sessão
  const minutesVal = parseInt(s.minutes, 10);
  const lapsVal = parseInt(s.lapsPlanned, 10);
  const hasLaps = !isNaN(lapsVal) && lapsVal > 0 && lapsVal !== 2147483647;
  const hasMinutes = !isNaN(minutesVal) && minutesVal > 0 && minutesVal !== 2147483647;
  let formatLabel, formatValue;
  if (hasLaps){ formatLabel = 'Voltas planejadas'; formatValue = lapsVal + ' voltas'; }
  else if (hasMinutes){ formatLabel = 'Duração planejada'; formatValue = minutesVal + ' min'; }
  else { formatLabel = 'Duração planejada'; formatValue = '-'; }

  // Setup fixo
  const fs = meta.fixedSetups; // true | false | null (não informado)
  const fixedSetupText = fs === true ? 'Sim' : (fs === false ? 'Não' : '-');
  const fixedSetupCard = fs === true ? 'danger' : (fs === false ? 'ok' : '');
  const fixedSetupColor = fs === true ? 'var(--danger)' : (fs === false ? 'var(--green)' : 'var(--muted)');
  const fsTooltip = fs === true ? 'FixedSetups = 1 — pilotos NÃO podem alterar o setup'
    : (fs === false ? 'FixedSetups = 0 — setup livre' : 'Não informado no log');

  const stats = document.createElement('div');
  stats.className='statGrid';
  const finished = s.drivers.filter(d=>/finished/i.test(d.status)).length;
  const penCount = (s.penalties || []).filter(p => p.action === 'received').length;
  stats.innerHTML = `
    <div class="statCard"><div class="label">Pilotos</div><div class="value">${s.drivers.length}</div></div>
    <div class="statCard" data-tooltip="${hasLaps ? 'Sessão definida por número de voltas' : (hasMinutes ? 'Sessão definida por tempo' : 'Formato não informado')}"><div class="label">${formatLabel}</div><div class="value">${formatValue}</div></div>
    <div class="statCard ${fixedSetupCard}" data-tooltip="${fsTooltip}"><div class="label">Setup fixo</div><div class="value" style="color:${fixedSetupColor}">${fixedSetupText}</div></div>
    <div class="statCard"><div class="label">Finalizaram</div><div class="value">${finished}</div></div>
    <div class="statCard"><div class="label">Incidentes</div><div class="value">${s.incidents.length}</div></div>
    ${penCount ? `<div class="statCard warn" data-tooltip="Penalidades aplicadas nesta sessão"><div class="label">Penalidades</div><div class="value">${penCount}</div></div>` : ''}
    <div class="statCard"><div class="label">Mensagens no chat</div><div class="value">${s.chat.filter(c=>c.type==='chat').length}</div></div>
  `;
  box.appendChild(stats);

  // Configurações do servidor
  const otherSettings = [];
  const mfr = meta.mechFailRate, dmg = meta.damageMult;
  const fuel = meta.fuelMult, tire = meta.tireMult;
  if (mfr !== null) otherSettings.push(`<span data-tooltip="MechFailRate — multiplicador de falhas mecânicas (0 = sem falhas)"><span class="txt-muted">Falha mecânica:</span> <b>${mfr === 0 ? 'Desligado' : esc(mfr)+'×'}</b></span>`);
  if (dmg !== null) otherSettings.push(`<span data-tooltip="DamageMult — % de dano aplicado"><span class="txt-muted">Dano:</span> <b>${esc(dmg)}%</b></span>`);
  if (fuel !== null) otherSettings.push(`<span data-tooltip="FuelMult — multiplicador de consumo"><span class="txt-muted">Combustível:</span> <b>${esc(fuel)}×</b></span>`);
  if (tire !== null) otherSettings.push(`<span data-tooltip="TireMult — multiplicador de desgaste"><span class="txt-muted">Pneus:</span> <b>${esc(tire)}×</b></span>`);
  if (meta.fixedUpgrades === true) otherSettings.push(`<span data-tooltip="FixedUpgrades = 1"><span class="txt-muted">Upgrades fixos:</span> <b class="txt-danger">Sim</b></span>`);
  if (otherSettings.length){
    const settingsBar = document.createElement('div');
    settingsBar.style.cssText = 'display:flex;flex-wrap:wrap;gap:14px 24px;align-items:center;padding:11px 16px;background:var(--card);border:1px solid var(--border);border-radius:2px;margin:-6px 0 18px;font-size:12.5px;';
    settingsBar.innerHTML = '<span style="color:var(--muted);text-transform:uppercase;font-size:10.5px;letter-spacing:.1em;">⚙️ Configurações do servidor</span>' + otherSettings.join('');
    box.appendChild(settingsBar);
  }

  // Botões: Resumo + Comparar pilotos
  const btnRow = document.createElement('div');
  btnRow.style.cssText = 'display:flex;gap:10px;flex-wrap:wrap;margin:12px 0 16px;';
  const summaryBtn = document.createElement('button');
  summaryBtn.className = 'summaryBtn';
  summaryBtn.style.margin = '0';
  summaryBtn.innerHTML = '📋 Resumo da sessão';
  summaryBtn.onclick = ()=> openSummaryModal(s);
  btnRow.appendChild(summaryBtn);

  const compareBtn = document.createElement('button');
  compareBtn.className = 'summaryBtn';
  compareBtn.style.margin = '0';
  compareBtn.style.background = 'var(--card2)';
  compareBtn.style.color = 'var(--text)';
  compareBtn.style.borderColor = 'var(--border)';
  compareBtn.innerHTML = '⚖️ Comparar pilotos';
  compareBtn.onclick = ()=> openCompareModal(s);
  btnRow.appendChild(compareBtn);

  const officialBtn = document.createElement('button');
  officialBtn.className = 'summaryBtn';
  officialBtn.style.margin = '0';
  officialBtn.style.background = 'var(--card2)';
  officialBtn.style.color = 'var(--accent2)';
  officialBtn.style.borderColor = 'var(--border)';
  officialBtn.innerHTML = '🏁 Simulador de Grid';
  officialBtn.onclick = ()=> OfficialResults.open(s);
  btnRow.appendChild(officialBtn);

  box.appendChild(btnRow);

  // Abas
  const nav = document.createElement('div');
  nav.className='subnav';
  const tabsDef = [
    {key:'class', label:'🏆 Classificação'},
    {key:'charts', label:'📊 Gráficos'},
    {key:'chat', label:'💬 Chat'},
    {key:'incidents', label:'⚠️ Incidentes'}
  ];
  // [FEATURE 1] Aba de penalidades só se houver
  if (s.penalties && s.penalties.length){
    tabsDef.push({key:'penalties', label:'🚨 Penalidades'});
  }
  const subwrap = document.createElement('div');
  tabsDef.forEach((t, ti)=>{
    const b = document.createElement('button');
    b.textContent = t.label;
    b.className = ti===0 ? 'active':'';
    b.onclick = ()=>{
      state.activeState.tabIdx = ti;
      nav.querySelectorAll(':scope > button').forEach((x,idx)=>x.classList.toggle('active', idx===ti));
      subwrap.querySelectorAll(':scope > .subpanel').forEach((p,idx)=>p.classList.toggle('active', idx===ti));
    };
    nav.appendChild(b);
  });
  box.appendChild(nav);

  const pClass = document.createElement('div');
  pClass.className='subpanel active';
  pClass.appendChild(renderClassification(s, fileIdx, si));
  subwrap.appendChild(pClass);

  const pCharts = document.createElement('div');
  pCharts.className='subpanel';
  pCharts.appendChild(renderCharts(s));
  subwrap.appendChild(pCharts);

  const pChat = document.createElement('div');
  pChat.className='subpanel';
  pChat.appendChild(renderChatLog(s));
  subwrap.appendChild(pChat);

  const pInc = document.createElement('div');
  pInc.className='subpanel';
  pInc.appendChild(renderIncidents(s));
  subwrap.appendChild(pInc);

  if (s.penalties && s.penalties.length){
    const pPen = document.createElement('div');
    pPen.className='subpanel';
    pPen.appendChild(renderPenalties(s));
    subwrap.appendChild(pPen);
  }

  box.appendChild(subwrap);
  return box;
}
