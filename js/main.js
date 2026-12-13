/* ═══════════════════════════════════════════════════════════════════
   PONTO DE ENTRADA DO APP: liga eventos e inicializa a tela
   ═══════════════════════════════════════════════════════════════════ */

import { SEVERITY_THRESHOLDS } from './config.js';
import { computeSessionRecords, computeTimeRetiredMap, isSupportDriver } from './core/classification.js';
import { sortLogsByEvent } from './core/events.js';
import { computeConsistency, computeIdealLap } from './core/statistics.js';
import { register, parseLog } from './parsers/index.js';
import rfactor1Parser from './parsers/rfactor1/index.js';

/* Parsers de jogos registrados (ordem = prioridade). Para um novo jogo, adicionar aqui. */
register(rfactor1Parser);
import { state } from './state.js';
import { buildDashboard, restoreActiveState } from './ui/dashboard.js';
import { closeCompareModal } from './ui/modals/compare.js';
import { closeLapModal } from './ui/modals/lap.js';
import { closeSeverityModal } from './ui/modals/severity.js';
import { closeSummaryModal } from './ui/modals/summary.js';
import { analyzeBtn, compareModalOverlay, dashboard, dropzone, fileInput, lapModalClose, lapModalOverlay, loadingFileName, loadingScreen, screenshotBtn, severityModalOverlay, sevGraveInput, sevModeradoInput, summaryModalOverlay, uploadScreen } from './ui/refs.js';
import { addFiles, renderFileList, showFatalError } from './ui/upload.js';
import { esc, fmtLapTime } from './utils/format.js';
import { initGlobalTooltip } from './utils/tooltip.js';
import { aoMudarIdioma, aplicarTextosFixos, definirIdioma, idiomaAtual, t } from './i18n/index.js';

/* Idioma: textos fixos no idioma detectado e botões de troca (pt-BR / en) */
aplicarTextosFixos();
document.querySelectorAll('.langToggle').forEach(b => b.addEventListener('click', () => definirIdioma(idiomaAtual() === 'pt-BR' ? 'en' : 'pt-BR')));
aoMudarIdioma(() => { renderFileList(); if (state.analyzedLogs.length && dashboard.style.display === 'block') { buildDashboard(); restoreActiveState(); } });


/* ═══════════════════════════════════════════════════════════════════
   HELPERS GERAIS
   (format.js: esc, fmtDateTime, fmtClock, fmtRaceClock, fmtLapTime | dom.js: text, num, sessionLabel)
   ═══════════════════════════════════════════════════════════════════ */

/* ═══════════════════════════════════════════════════════════════════
   PARSERS DE TEXTO
   ═══════════════════════════════════════════════════════════════════ */

/* [FEATURE 1] Parse de <Penalty> */

/* [FEATURE 10] Parse estruturado de <Score> */

/* ═══════════════════════════════════════════════════════════════════
   SEVERIDADE DE INCIDENTES
   ═══════════════════════════════════════════════════════════════════ */
/* severityClass e severityLabel agora vêm de js/core/incidents.js */

/* ═══════════════════════════════════════════════════════════════════
   PARSE DE STREAM (chat + incidents + scores + penalties)
   ═══════════════════════════════════════════════════════════════════ */

/* ═══════════════════════════════════════════════════════════════════
   ESTIMATIVA DE VOLTA — scores primeiro, heurística como fallback
   ═══════════════════════════════════════════════════════════════════ */


/* [FEATURE 10] Tabela de Scores por piloto para estimativa precisa */


/* ═══════════════════════════════════════════════════════════════════
   PARSE DE DRIVER / SESSÃO / LOG
   ═══════════════════════════════════════════════════════════════════ */


/* ═══════════════════════════════════════════════════════════════════
   ESTADO / UI
   ═══════════════════════════════════════════════════════════════════ */


dropzone.addEventListener('click', ()=> fileInput.click());
dropzone.addEventListener('dragover', e=>{ e.preventDefault(); dropzone.classList.add('drag'); });
dropzone.addEventListener('dragleave', ()=> dropzone.classList.remove('drag'));
dropzone.addEventListener('drop', e=>{ e.preventDefault(); dropzone.classList.remove('drag'); addFiles(e.dataTransfer.files); });
fileInput.addEventListener('change', e=> addFiles(e.target.files));


analyzeBtn.addEventListener('click', async ()=>{
  uploadScreen.style.display='none';
  loadingScreen.style.display='flex';
  state.analyzedLogs = [];
  state.activeState = {fileIdx:0, sessionIdx:0, tabIdx:0, chartTabIdx:0};
  for (const f of state.selectedFiles){
    loadingFileName.textContent = f.name;
    await new Promise(r=>setTimeout(r, 20));
    try {
      state.analyzedLogs.push(await parseLog(f, f.name));
    } catch(err){
      state.analyzedLogs.push({error:'Erro ao ler o arquivo: '+(err && err.message ? err.message : err), fileName:f.name});
    }
  }
  state.analyzedLogs = sortLogsByEvent(state.analyzedLogs);
  loadingFileName.textContent = 'montando o painel...';
  await new Promise(r=>setTimeout(r, 30));
  try {
    buildDashboard();
    loadingScreen.style.display='none';
    dashboard.style.display='block';
  } catch(err){
    console.error(err);
    showFatalError(err);
  }
});


document.getElementById('newAnalysisBtn').addEventListener('click', ()=>{
  state.selectedFiles = []; state.analyzedLogs = [];
  state.activeState = {fileIdx:0, sessionIdx:0, tabIdx:0, chartTabIdx:0};
  renderFileList();
  fileInput.value='';
  dashboard.style.display='none';
  uploadScreen.style.display='flex';
});

/* ═══════════════════════════════════════════════════════════════════
   MODAL DE VOLTAS
   ═══════════════════════════════════════════════════════════════════ */

lapModalClose.addEventListener('click', closeLapModal);
lapModalOverlay.addEventListener('click', (e)=>{ if (e.target===lapModalOverlay) closeLapModal(); });

/* TOOLTIP GLOBAL: ver js/utils/tooltip.js */
initGlobalTooltip();

/* ═══════════════════════════════════════════════════════════════════
   MODAL DE SEVERIDADE
   ═══════════════════════════════════════════════════════════════════ */

document.getElementById('severityModalClose').addEventListener('click', closeSeverityModal);
document.getElementById('severityModalCancel').addEventListener('click', closeSeverityModal);
severityModalOverlay.addEventListener('click', (e)=>{ if (e.target===severityModalOverlay) closeSeverityModal(); });
document.getElementById('severityModalOk').addEventListener('click', ()=>{
  let moderado = parseFloat(sevModeradoInput.value);
  let grave = parseFloat(sevGraveInput.value);
  if (isNaN(moderado) || moderado<0) moderado = SEVERITY_THRESHOLDS.moderado;
  if (isNaN(grave) || grave<0) grave = SEVERITY_THRESHOLDS.grave;
  if (grave <= moderado) grave = moderado + 0.01;
  Object.assign(SEVERITY_THRESHOLDS, {moderado, grave});
  closeSeverityModal();
  if (state.analyzedLogs.length){ buildDashboard(); restoreActiveState(); }
});

/* ═══════════════════════════════════════════════════════════════════
   MODAL DE RESUMO (com filtro de pilotos — só finalizadores por padrão)
   ═══════════════════════════════════════════════════════════════════ */

document.getElementById('summaryModalClose').addEventListener('click', closeSummaryModal);
summaryModalOverlay.addEventListener('click', (e)=>{ if (e.target===summaryModalOverlay) closeSummaryModal(); });

/* [FEATURE 6] MODAL DE COMPARAÇÃO DE PILOTOS */

document.getElementById('compareModalClose').addEventListener('click', closeCompareModal);
compareModalOverlay.addEventListener('click', (e)=>{ if (e.target===compareModalOverlay) closeCompareModal(); });

/* Escape, Tab preso e devolução do foco nos modais: ver ui/a11y.js */


/* [FEATURE 11] computeDegradation para stints */

/* ═══════════════════════════════════════════════════════════════════
   DASHBOARD
   ═══════════════════════════════════════════════════════════════════ */


/* ═══════════════════════════════════════════════════════════════════
   PAINEL DE SESSÃO
   ═══════════════════════════════════════════════════════════════════ */

/* ═══════════════════════════════════════════════════════════════════
   CLASSIFICAÇÃO (com busca e ordenação)
   ═══════════════════════════════════════════════════════════════════ */
/* computeSessionRecords, driverPersonalRecords, classifyLapCell, classifySectorCell e computeTimeRetiredMap agora vêm de js/core/classification.js */


/* ═══════════════════════════════════════════════════════════════════
   GRÁFICOS
   ═══════════════════════════════════════════════════════════════════ */


/* [FEATURE 3] LAP CHART — tempo por volta */

/* [FEATURE 5] STINTS */


/* [FEATURE 5] Tempo perdido no Pit Stop */


/* [FEATURE 11] COMBUSTÍVEL */


/* ═══════════════════════════════════════════════════════════════════
   HELPERS DE DISPLAY
   ═══════════════════════════════════════════════════════════════════ */

/* ═══════════════════════════════════════════════════════════════════
   TABELA DE VOLTAS (modal)
   ═══════════════════════════════════════════════════════════════════ */

/* ═══════════════════════════════════════════════════════════════════
   CHAT (com filtro de piloto)
   ═══════════════════════════════════════════════════════════════════ */

/* ═══════════════════════════════════════════════════════════════════
   INCIDENTES (com timeline que reage aos filtros)
   ═══════════════════════════════════════════════════════════════════ */


/* [FEATURE 1] PAINEL DE PENALIDADES */

/* [FEATURE 14] COMPARAÇÃO ENTRE SESSÕES */

/* ======================================================================
   NOVA GERAÇÃO DE SCREENSHOT (PÔSTER TÉCNICO COMPLETO)
   ====================================================================== */
if (screenshotBtn) {
  screenshotBtn.addEventListener('click', function() {
    const fileData = state.analyzedLogs[state.activeState.fileIdx];
    if (!fileData || fileData.error) return alert(t('poster.noData'));
    
    const session = fileData.sessions[state.activeState.sessionIdx];
    if (!session) return alert(t('poster.noSession'));
    const meta = fileData.meta || {};

    const btn = this;
    const originalText = btn.innerHTML;
    btn.innerHTML = t('poster.generating');
    btn.disabled = true;
    btn.style.opacity = '0.7';

    // 1. Pegar TODOS os pilotos (exceto safety car)
    let drivers = session.drivers.filter(d => !isSupportDriver(d));
    // Ordenar por posição
    drivers.sort((a, b) => (a.position || 999) - (b.position || 999));

    // 2. Calcular os dados (gap, voltas rápidas, etc)
    const records = computeSessionRecords(session);
    const timeMap = computeTimeRetiredMap(session);
    const isRace = /race/i.test(session.tag);

    // 3. Calcular informações de cabeçalho
    const minutesVal = parseInt(session.minutes, 10);
    const lapsVal = parseInt(session.lapsPlanned, 10);
    let formatLabel = t('poster.na');
    if (!isNaN(lapsVal) && lapsVal > 0 && lapsVal !== 2147483647) formatLabel = lapsVal + ' ' + t('poster.laps');
    else if (!isNaN(minutesVal) && minutesVal > 0) formatLabel = minutesVal + ' ' + t('poster.minutes');

    // 4. Montar o HTML do Pôster
    let html = `
      <div class="poster-header">
        <div>
          <div class="poster-title">${t('poster.title')}</div>
          <div class="poster-subtitle">${esc(session.label)} &bull; ${esc(meta.trackEvent || meta.trackCourse)}</div>
        </div>
        <div class="poster-info-grid">
          <div class="poster-info-item">
            <span class="poster-info-label">${t('poster.server')}</span>
            <span class="poster-info-value">${esc(meta.serverName || '-')}</span>
          </div>
          <div class="poster-info-item">
            <span class="poster-info-label">${t('poster.track')}</span>
            <span class="poster-info-value">${esc(meta.trackCourse || '-')}</span>
          </div>
          <div class="poster-info-item">
            <span class="poster-info-label">${t('poster.format')}</span>
            <span class="poster-info-value">${formatLabel}</span>
          </div>
          <div class="poster-info-item">
            <span class="poster-info-label">${t('poster.drivers')}</span>
            <span class="poster-info-value">${drivers.length}</span>
          </div>
        </div>
      </div>
      <table class="poster-table">
        <thead>
          <tr>
            <th>${t('poster.h.pos')}</th>
            <th>${t('poster.h.up')}</th>
            <th>${t('poster.h.no')}</th>
            <th>${t('poster.h.driver')}</th>
            <th>${t('poster.h.vehicle')}</th>
            <th>${t('poster.h.laps')}</th>
            <th>${t('poster.h.time')}</th>
            <th>${t('poster.h.best')}</th>
            <th>${t('poster.h.ideal')}</th>
            <th>${t('poster.h.consist')}</th>
            <th>${t('poster.h.led')}</th>
            <th>${t('poster.h.pits')}</th>
            <th>${t('poster.h.aids')}</th>
          </tr>
        </thead>
        <tbody>
    `;

    // 5. Loop para desenhar TODOS os pilotos
    drivers.forEach(d => {
        const hasPos = d.position && d.position !== 9999;
        const isRetired = /dnf|dq|dsq/i.test(d.status || '');
        const pos = hasPos ? d.position : '-';
        const posClass = pos === 1 ? 'p1' : (pos === 2 ? 'p2' : (pos === 3 ? 'p3' : ''));
        
        // UP (Ganho/Perda de posições)
        const grid = parseInt(d.gridPos, 10);
        let upHtml = '<span class="poster-small">-</span>';
        if (isRace && !isNaN(grid) && grid > 0 && hasPos && !isRetired) {
            const up = grid - pos;
            if (up > 0) upHtml = `<span class="poster-green">+${up}</span>`;
            else if (up < 0) upHtml = `<span class="poster-red">${up}</span>`;
            else upHtml = '<span class="poster-small">0</span>';
        }

        // Tempo / Gap
        let timeHtml = timeMap.get(d.name) || '<span class="poster-small">-</span>';
        // Limpar classes do site para o pôster não ficar com CSS conflitante
        timeHtml = timeHtml.replace(/class="[^"]*"/g, 'class="poster-small"');

        // Melhor Volta e Ideal
        const bestLapVal = parseFloat(d.bestLap);
        const isFastest = records.bestLap !== null && !isNaN(bestLapVal) && Math.abs(bestLapVal - records.bestLap) < 0.0005;
        const bestLapHtml = isFastest ? `<span class="poster-purple">${fmtLapTime(d.bestLap)}</span>` : fmtLapTime(d.bestLap);
        
        const idealLap = computeIdealLap(d);
        const idealHtml = idealLap ? fmtLapTime(idealLap) : '-';

        // Consistência
        const cons = computeConsistency(d);
        const consHtml = cons ? `<span class="${cons.pct > 95 ? 'poster-green' : ''}">${cons.pct.toFixed(1)}%</span>` : '-';

        // Voltas na liderança
        let led = '-';
        if (isRace) {
            led = d.laps.filter(l => parseInt(l.pos, 10) === 1).length;
            if (led === 0) led = '-';
        }

        // Aids (Badges simplificadas)
        let aidsHtml = '<div class="poster-aids">';
        if (d.aids) {
            if (d.aids.tc > 0) aidsHtml += `<span class="poster-aid-tag">TC${d.aids.tc}</span>`;
            if (d.aids.abs > 0) aidsHtml += `<span class="poster-aid-tag">ABS${d.aids.abs}</span>`;
            if (d.aids.steering > 0) aidsHtml += `<span class="poster-aid-tag">${t('poster.as.steer')}${d.aids.steering}</span>`;
            if (d.aids.braking > 0) aidsHtml += `<span class="poster-aid-tag">${t('poster.as.brake')}${d.aids.braking}</span>`;
            if (d.aids.stability) aidsHtml += `<span class="poster-aid-tag">${t('poster.as.stab')}</span>`;
            if (d.aids.autoShift) aidsHtml += `<span class="poster-aid-tag">${t('poster.as.shift')}</span>`;
            if (d.aids.clutch) aidsHtml += `<span class="poster-aid-tag">${t('poster.as.clutch')}</span>`;
            if (d.aids.autoBlip) aidsHtml += `<span class="poster-aid-tag">${t('poster.as.blip')}</span>`;
        } else {
             aidsHtml += `<span class="poster-small">-</span>`;
        }
        aidsHtml += '</div>';

        html += `
          <tr class="${pos === 1 ? 'poster-winner' : ''}">
            <td class="poster-pos ${posClass}">${pos}</td>
            <td>${upHtml}</td>
            <td>${d.carNumber || '-'}</td>
            <td class="poster-driver">${esc(d.name)}</td>
            <td class="poster-small">${esc(d.carType || d.carClass || '-')}</td>
            <td>${d.lapsCount || d.laps.length}</td>
            <td>${timeHtml}</td>
            <td>${bestLapHtml}</td>
            <td>${idealHtml}</td>
            <td>${consHtml}</td>
            <td>${led}</td>
            <td>${d.pitstops || 0}</td>
            <td>${aidsHtml}</td>
          </tr>
        `;
    });

    html += `
        </tbody>
      </table>
      <div class="poster-legend">
        <span><i class="poster-sw poster-sw-win"></i>${t('poster.lg.win')}</span>
        <span><i class="poster-sw poster-sw-best"></i>${t('poster.lg.best')}</span>
        <span><i class="poster-sw poster-sw-cons"></i>${t('poster.lg.cons')}</span>
        <span>${t('poster.lg.up')}</span>
        <span>${t('poster.lg.led')}</span>
        <span class="poster-legend-aids">${t('poster.lg.aids')}</span>
      </div>
      <div class="poster-footer">
        ${t('poster.footer')}
      </div>
    `;

    // 6. Injetar no HTML e tirar a foto
    const poster = document.createElement('div');
    poster.id = 'screenshotPoster';
    poster.innerHTML = html;
    document.body.appendChild(poster);

    html2canvas(poster, {
      scale: 2, // Resolução excelente
      backgroundColor: '#0a0a0a',
      useCORS: true,
      logging: false,
      windowWidth: 1500 // Força a largura para não amassar as colunas
    }).then(canvas => {
      const imgData = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      const safeName = `${session.label}_${meta.trackCourse}`.replace(/[^a-z0-9]/gi, '_');
      link.download = `${t('poster.file')}${safeName}.png`;
      link.href = imgData;
      
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      document.body.removeChild(poster);
      
      btn.innerHTML = originalText;
      btn.disabled = false;
      btn.style.opacity = '1';

    }).catch(err => {
      console.error('Erro ao gerar pôster:', err);
      alert(t('poster.error'));
      if(document.body.contains(poster)) document.body.removeChild(poster);
      btn.innerHTML = originalText;
      btn.disabled = false;
      btn.style.opacity = '1';
    });
  });
}
/* ======================================================================
   MÓDULO ISOLADO: RESULTADOS OFICIAIS E PONTUAÇÃO
   ====================================================================== */

