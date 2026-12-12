/* ═══════════════════════════════════════════════════════════════════
   PONTO DE ENTRADA DO APP: liga eventos e inicializa a tela
   ═══════════════════════════════════════════════════════════════════ */

import { renderAvgLapChart } from './charts/avg-lap.js';
import { renderConsistency } from './charts/consistency.js';
import { renderFastestLapsLists } from './charts/fastest-laps.js';
import { renderFuelChart } from './charts/fuel.js';
import { renderLapChart } from './charts/lap-chart.js';
import { renderPitStops } from './charts/pit-stops.js';
import { renderRaceGaps } from './charts/race-gaps.js';
import { renderRaceLapsGrid } from './charts/race-laps.js';
import { renderStints } from './charts/stints.js';
import { DRIVER_PALETTE, driverColorAt, LAP_CLASS_META, SEVERITY_THRESHOLDS } from './config.js';
import { cellClass, classifyLapCell, classifySectorCell, computeSessionRecords, computeTimeRetiredMap, driverPersonalRecords, isSupportDriver } from './core/classification.js';
import { severityClass, severityLabel } from './core/incidents.js';
import { summarizePenalties } from './core/penalties.js';
import { computeConsistency, computeDegradation, computeIdealLap, computePitStops, computeStints, parseLapSeconds } from './core/statistics.js';
import { generateSessionSummary } from './core/summary.js';
import { buildScoreLapTable, computeDriverLapStarts, computeSessionStartEt, enrichIncidentsWithLaps, estimateLapFromScores, estimateLapHeuristic, parseControlAndAids, parseDriver, parseIncidentText, parsePenaltyText, parseScoreText, parseSession, parseStream } from './parsers/rfactor1.js';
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
import { OfficialResults } from './ui/official.js';
import { analyzeBtn, compareModalOverlay, dashboard, dropzone, fileInput, lapModalClose, lapModalOverlay, loadingFileName, loadingScreen, screenshotBtn, severityModalOverlay, sevGraveInput, sevModeradoInput, summaryModalOverlay, uploadScreen } from './ui/refs.js';
import { addFiles, renderFileList, showFatalError } from './ui/upload.js';
import { num, sessionLabel, text } from './utils/dom.js';
import { esc, fmtClock, fmtDateTime, fmtLapTime, fmtRaceClock } from './utils/format.js';
import { initGlobalTooltip } from './utils/tooltip.js';


/* ═══════════════════════════════════════════════════════════════════
   HELPERS GERAIS
   (format.js: esc, fmtDateTime, fmtClock, fmtRaceClock, fmtLapTime | dom.js: text, num, sessionLabel)
   ═══════════════════════════════════════════════════════════════════ */

/* ═══════════════════════════════════════════════════════════════════
   PARSERS DE TEXTO
   ═══════════════════════════════════════════════════════════════════ */
/* parseIncidentText agora vem de módulo (lote) */

/* [FEATURE 1] Parse de <Penalty> */
/* parsePenaltyText agora vem de módulo (lote) */

/* [FEATURE 10] Parse estruturado de <Score> */
/* parseScoreText agora vem de módulo (lote) */

/* ═══════════════════════════════════════════════════════════════════
   SEVERIDADE DE INCIDENTES
   ═══════════════════════════════════════════════════════════════════ */
/* severityClass e severityLabel agora vêm de js/core/incidents.js */

/* ═══════════════════════════════════════════════════════════════════
   PARSE DE STREAM (chat + incidents + scores + penalties)
   ═══════════════════════════════════════════════════════════════════ */
/* parseStream agora vem de módulo (lote) */

/* ═══════════════════════════════════════════════════════════════════
   ESTIMATIVA DE VOLTA — scores primeiro, heurística como fallback
   ═══════════════════════════════════════════════════════════════════ */
/* parseLapSeconds agora vem de js/core/statistics.js */

/* computeDriverLapStarts agora vem de módulo (lote) */

/* estimateLapHeuristic agora vem de módulo (lote) */

/* [FEATURE 10] Tabela de Scores por piloto para estimativa precisa */
/* buildScoreLapTable agora vem de módulo (lote) */

/* estimateLapFromScores agora vem de módulo (lote) */

/* computeSessionStartEt agora vem de módulo (lote) */

/* enrichIncidentsWithLaps agora vem de módulo (lote) */

/* ═══════════════════════════════════════════════════════════════════
   PARSE DE DRIVER / SESSÃO / LOG
   ═══════════════════════════════════════════════════════════════════ */
/* parseDriver agora vem de módulo (lote) */

/* parseControlAndAids agora vem de módulo (lote) */

/* parseSession agora vem de módulo (lote) */

/* parseLogXML agora vem de módulo (lote) */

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

document.addEventListener('keydown', (e)=>{
  if (e.key==='Escape'){
    if (lapModalOverlay.classList.contains('open')) closeLapModal();
    if (severityModalOverlay.classList.contains('open')) closeSeverityModal();
    if (summaryModalOverlay.classList.contains('open')) closeSummaryModal();
    if (compareModalOverlay.classList.contains('open')) closeCompareModal();
  }
});



/* Detecção de eventos, conquistas e restarts agora vem de js/core/achievements.js */

/* summarizePenalties agora vem de js/core/penalties.js */

/* [FEATURE 11] computeDegradation para stints */
/* computeDegradation agora vem de js/core/statistics.js */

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
/* LAP_CLASS_META agora vem de js/config.js */
/* cellClass agora vem de js/core/classification.js */

/* computeIdealLap agora vem de js/core/statistics.js */


/* ═══════════════════════════════════════════════════════════════════
   GRÁFICOS
   ═══════════════════════════════════════════════════════════════════ */
/* computeConsistency agora vem de js/core/statistics.js */

/* renderAvgLapChart agora vem de js/charts/avg-lap.js */

/* renderRaceLapsGrid agora vem de js/charts/race-laps.js */

/* renderFastestLapsLists agora vem de js/charts/fastest-laps.js */

/* renderConsistency agora vem de js/charts/consistency.js */

/* DRIVER_PALETTE agora vem de js/config.js */
/* driverColorAt agora vem de módulo (lote) */

/* renderRaceGaps agora vem de módulo (lote) */

/* [FEATURE 3] LAP CHART — tempo por volta */
/* renderLapChart agora vem de módulo (lote) */

/* [FEATURE 5] STINTS */
/* computeStints agora vem de js/core/statistics.js */

/* renderStints agora vem de js/charts/stints.js */

/* [FEATURE 5] Tempo perdido no Pit Stop */
/* computePitStops agora vem de js/core/statistics.js */

/* renderPitStops agora vem de js/charts/pit-stops.js */

/* [FEATURE 11] COMBUSTÍVEL */
/* renderFuelChart agora vem de módulo (lote) */


/* ═══════════════════════════════════════════════════════════════════
   HELPERS DE DISPLAY
   ═══════════════════════════════════════════════════════════════════ */
/* isSupportDriver agora vem de js/core/classification.js */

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

/* generateSessionSummary agora vem de js/core/summary.js */
/* ======================================================================
   NOVA GERAÇÃO DE SCREENSHOT (PÔSTER TÉCNICO COMPLETO)
   ====================================================================== */
if (screenshotBtn) {
  screenshotBtn.addEventListener('click', function() {
    const fileData = state.analyzedLogs[state.activeState.fileIdx];
    if (!fileData || fileData.error) return alert("Nenhum dado de arquivo válido carregado.");
    
    const session = fileData.sessions[state.activeState.sessionIdx];
    if (!session) return alert("Nenhuma sessão ativa.");
    const meta = fileData.meta || {};

    const btn = this;
    const originalText = btn.innerHTML;
    btn.innerHTML = '⏳ Gerando Imagem Completa...';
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
    let formatLabel = 'N/A';
    if (!isNaN(lapsVal) && lapsVal > 0 && lapsVal !== 2147483647) formatLabel = lapsVal + ' Voltas';
    else if (!isNaN(minutesVal) && minutesVal > 0) formatLabel = minutesVal + ' Minutos';

    // 4. Montar o HTML do Pôster
    let html = `
      <div class="poster-header">
        <div>
          <div class="poster-title">RESULTADOS DA SESSÃO</div>
          <div class="poster-subtitle">${esc(session.label)} &bull; ${esc(meta.trackEvent || meta.trackCourse)}</div>
        </div>
        <div class="poster-info-grid">
          <div class="poster-info-item">
            <span class="poster-info-label">Servidor</span>
            <span class="poster-info-value">${esc(meta.serverName || '-')}</span>
          </div>
          <div class="poster-info-item">
            <span class="poster-info-label">Pista</span>
            <span class="poster-info-value">${esc(meta.trackCourse || '-')}</span>
          </div>
          <div class="poster-info-item">
            <span class="poster-info-label">Formato</span>
            <span class="poster-info-value">${formatLabel}</span>
          </div>
          <div class="poster-info-item">
            <span class="poster-info-label">Pilotos</span>
            <span class="poster-info-value">${drivers.length}</span>
          </div>
        </div>
      </div>
      <table class="poster-table">
        <thead>
          <tr>
            <th>Pos</th>
            <th>UP</th>
            <th>No</th>
            <th>Driver</th>
            <th>Vehicle</th>
            <th>Laps</th>
            <th>Time / Gap</th>
            <th>Best Lap</th>
            <th>Ideal</th>
            <th>Consist.</th>
            <th>Led</th>
            <th>Pits</th>
            <th>Aids</th>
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
            if (d.aids.stability) aidsHtml += `<span class="poster-aid-tag">ESTAB</span>`;
            if (d.aids.autoShift) aidsHtml += `<span class="poster-aid-tag">A.SHIFT</span>`;
            if (d.aids.clutch) aidsHtml += `<span class="poster-aid-tag">CLUTCH</span>`;
            if (d.aids.autoBlip) aidsHtml += `<span class="poster-aid-tag">A.BLIP</span>`;
        } else {
             aidsHtml += `<span class="poster-small">-</span>`;
        }
        aidsHtml += '</div>';

        html += `
          <tr>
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
      <div class="poster-footer">
        Gerado por Enrique Hydratta &bull; Resultado não-oficial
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
      link.download = `Resultados_${safeName}.png`;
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
      alert('Ocorreu um erro ao gerar a imagem.');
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

// Função global para ser chamada pelo botão no painel
window.openOfficialResults = function(session) {
  OfficialResults.open(session);
};
