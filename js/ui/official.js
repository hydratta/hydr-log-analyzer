/* ═══════════════════════════════════════════════════════════════════
   Extraído do index.html (Fase 2, lote final): official.js
   Corpo das funções idêntico ao original (estado e referências vêm por import).
   ═══════════════════════════════════════════════════════════════════ */

import { isSupportDriver } from '../core/classification.js';
import { parseLapSeconds } from '../core/statistics.js';
import { esc, fmtLapTime } from '../utils/format.js';
import { abrirOverlay, fecharOverlay } from './a11y.js';
import { renderPenalties } from './tables/penalties.js';

export const OfficialResults = (function() {
  let currentSession = null;
  let baseDrivers = [];
  let penalties = [];
  let timeSource = 'official'; // 'official' (FinishTime do rFactor) ou 'estimated' (fim da última volta)
  
  // Configuração Padrão de Pontos (F1)
  let pointsConfig = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  let fastestLapPoint = true;

  // Elementos DOM
  const overlay = document.getElementById('officialResultsOverlay');
  const closeBtn = document.getElementById('officialCloseBtn');
  const subtitle = document.getElementById('officialSubtitle');
  const pointsGrid = document.getElementById('officialPointsGrid');
  const fastestLapCb = document.getElementById('officialFastestLapPoint');
  const driverSelect = document.getElementById('offPenaltyDriver');
  const typeSelect = document.getElementById('offPenaltyType');
  const valInput = document.getElementById('offPenaltyValue');
  const applyBtn = document.getElementById('offApplyPenaltyBtn');
  const penaltyList = document.getElementById('offPenaltyList');
  const resultsBody = document.getElementById('officialResultsBody');

  // Inicialização
  function init() {
    closeBtn.onclick = close;
    overlay.onclick = (e) => { if (e.target === overlay) close(); };
    applyBtn.onclick = applyPenalty;
    fastestLapCb.onchange = (e) => { fastestLapPoint = e.target.checked; renderTable(); };
    
    // Renderizar inputs de pontos iniciais
    renderPointsInputs();
  }

  function renderPointsInputs() {
    pointsGrid.innerHTML = '';
    pointsConfig.slice(0, 10).forEach((pts, i) => {
      const grp = document.createElement('div');
      grp.className = 'points-input-group';
      grp.innerHTML = `<label>P${i+1}</label>`;
      const input = document.createElement('input');
      input.type = 'number';
      input.min = '0';
      input.value = pts;
      input.onchange = (e) => {
        pointsConfig[i] = Math.max(0, parseInt(e.target.value) || 0);
        renderTable();
      };
      grp.appendChild(input);
      pointsGrid.appendChild(grp);
    });
  }

  function open(session) {
    currentSession = session;
    penalties = [];
    subtitle.textContent = `Sessão: ${session.label}`;
    
    // Extrair dados base para manipulação segura (Cópia profunda leve)
    baseDrivers = session.drivers
      .filter(d => !isSupportDriver(d) && !/dnf|dq|dsq/i.test(d.status || ''))
      .map(d => ({
        name: d.name,
        originalPos: d.position,
        finishTime: (d.finishTime !== undefined) ? d.finishTime : null,
        lastLapEnd: (d.lastLapEnd !== undefined) ? d.lastLapEnd : null,
        lapsCount: parseInt(d.lapsCount, 10) || d.laps.length,
        bestLap: parseFloat(d.bestLap) || 999999,
        status: d.status,
        isFastestLap: false
      }));

    // Fonte do tempo usada nas comparações (uma só para a sessão inteira, para não misturar unidades):
    // - todos com FinishTime -> tempo oficial do rFactor (exibido na tabela);
    // - senão -> fim da última volta (horário da sessão), só para comparar; a tabela não mostra tempo.
    timeSource = baseDrivers.length && baseDrivers.every(d => d.finishTime !== null) ? 'official' : 'estimated';
    baseDrivers.forEach(d => {
      d.originalTime = timeSource === 'official' ? d.finishTime : null;
      d.compareTime = timeSource === 'official' ? d.finishTime : d.lastLapEnd;
    });
    const note = document.getElementById('officialTimeNote');
    if (note) {
      note.textContent = timeSource === 'official'
        ? 'Tempos oficiais de chegada registrados pelo rFactor.'
        : 'Este log não tem tempo oficial de chegada (corrida não terminada ou sem dados). A punição de tempo usa o horário da última volta como estimativa.';
    }

    // Preencher select de pilotos
    driverSelect.innerHTML = baseDrivers.map(d => `<option value="${esc(d.name)}">${esc(d.name)} (P${d.originalPos})</option>`).join('');
    
    // Resetar estado
    typeSelect.value = 'time';
    valInput.value = '5';
    
    renderPenalties();
    renderTable();
    document.body.style.overflow = 'hidden';
    abrirOverlay(overlay, close);
  }

  function close() {
    fecharOverlay(overlay);
    document.body.style.overflow = '';
  }

  function applyPenalty() {
    const driverName = driverSelect.value;
    const type = typeSelect.value;
    const val = parseInt(valInput.value, 10);

    if (!driverName || isNaN(val) || val <= 0) return;

    penalties.push({
      id: Date.now() + Math.random(),
      driver: driverName,
      type: type, // 'time' ou 'pos'
      value: val
    });

    renderPenalties();
    renderTable();
  }

  function removePenalty(id) {
    penalties = penalties.filter(p => p.id !== id);
    renderPenalties();
    renderTable();
  }

  function renderPenalties() {
    if (!penalties.length) {
      penaltyList.innerHTML = '<span class="small" style="color:var(--muted);">Nenhuma punição aplicada.</span>';
      return;
    }
    penaltyList.innerHTML = penalties.map(p => {
      const typeStr = p.type === 'time' ? `+${p.value}s de tempo` : `Perder ${p.value} posições`;
      return `
        <div class="official-penalty-item">
          <span><b>${esc(p.driver)}</b>: ${typeStr}</span>
          <button data-remove-penalty="${p.id}" title="Remover punição" aria-label="Remover punição de ${esc(p.driver)}">✕</button>
        </div>
      `;
    }).join('');
    penaltyList.querySelectorAll('[data-remove-penalty]').forEach(btn => {
      btn.addEventListener('click', () => removePenalty(Number(btn.dataset.removePenalty)));
    });
  }

  function calculateResults() {
    // 1. Ordem base: posição oficial registrada pelo rFactor (<Position>)
    const byOfficial = baseDrivers.slice().sort((a, b) => (a.originalPos || 9999) - (b.originalPos || 9999));

    // 2. Aplicar punições de tempo e de posição
    const rows = byOfficial.map(d => {
      let timePen = 0;
      let posPen = 0;
      penalties.filter(p => p.driver === d.name).forEach(p => {
        if (p.type === 'time') timePen += p.value;
        if (p.type === 'pos') posPen += p.value;
      });
      return {
        ...d,
        timePenalty: timePen,
        posPenalty: posPen,
        finalTime: d.originalTime !== null ? d.originalTime + timePen : null,
        finalCompare: d.compareTime !== null ? d.compareTime + timePen : null,
        finalPos: 0,
        points: 0
      };
    });

    // 3. Volta mais rápida (se o ponto extra estiver ativo)
    if (fastestLapPoint && rows.length) {
      const fl = rows.slice().sort((a,b) => a.bestLap - b.bestLap)[0];
      fl.isFastestLap = true;
    }

    // 4. Punição de tempo: troca dois pilotos vizinhos só quando a diferença de tempo
    //    fica invertida e os dois têm o mesmo número de voltas (pilotos com voltas a menos
    //    já estão atrás pelo regulamento, então não são reordenados por tempo).
    // Só o piloto punido pode descer: ele passa para trás de quem tem tempo menor que o dele
    // (mesmo número de voltas). Os demais mantêm a ordem oficial.
    const order = rows.slice();
    const penalized = rows.filter(d => d.timePenalty > 0);
    penalized.forEach(d => {
      const idx = order.indexOf(d);
      let j = idx + 1;
      while (j < order.length && order[j].lapsCount === d.lapsCount
             && d.finalCompare !== null && order[j].finalCompare !== null
             && order[j].finalCompare < d.finalCompare) {
        j++;
      }
      const passed = j - (idx + 1);
      if (passed > 0) {
        order.splice(idx, 1);
        order.splice(idx + passed, 0, d);
      }
    });

    // 5. Punição de posição: desce o piloto o número de posições indicado (limitado ao fim da lista)
    const ranking = order.slice();
    ranking.filter(d => d.posPenalty > 0).forEach(d => {
      const idx = ranking.indexOf(d);
      ranking.splice(idx, 1);
      const newIdx = Math.min(idx + d.posPenalty, ranking.length);
      ranking.splice(newIdx, 0, d);
    });

    // 6. Posições finais e pontos
    ranking.forEach((d, idx) => {
      d.finalPos = idx + 1;
      let pts = pointsConfig[d.finalPos - 1] || 0;
      if (d.isFastestLap && d.finalPos <= 10 && fastestLapPoint) { // VL vale ponto se estiver no Top 10
        pts += 1;
      }
      d.points = pts;
    });

    return ranking;
  }

  /* Célula "Oficial → Simulado": seta, sinal e texto para leitor de tela (não depende só de cor) */
  function changeCell(d) {
    const orig = d.originalPos;
    if (!orig || orig >= 9999) return `<span class="small">—</span> → <b>P${d.finalPos}</b>`;
    const delta = orig - d.finalPos;
    let mark, color, word;
    if (delta > 0)      { mark = `▲${delta}`; color = 'var(--green)';  word = `subiu ${delta} posi${delta > 1 ? "ções" : "ção"}`; }
    else if (delta < 0) { mark = `▼${-delta}`; color = 'var(--danger)'; word = `caiu ${-delta} posi${-delta > 1 ? "ções" : "ção"}`; }
    else                { mark = '=';          color = 'var(--muted)';  word = 'manteve a posição'; }
    return `<span style="color:var(--muted);">P${orig}</span> <span aria-hidden="true">→</span> <b>P${d.finalPos}</b> ` +
      `<span style="color:${color};font-weight:700;" aria-hidden="true">${mark}</span>` +
      `<span class="sr-only">, de P${orig} para P${d.finalPos}: ${word}</span>`;
  }

  function renderTable() {
    const results = calculateResults();

    resultsBody.innerHTML = results.map(d => {
      let penStr = [];
      if (d.timePenalty > 0) penStr.push(`<span style="color:var(--danger)">+${d.timePenalty}s</span>`);
      if (d.posPenalty > 0) penStr.push(`<span style="color:var(--danger)">-${d.posPenalty} pos</span>`);
      if (d.isFastestLap && fastestLapPoint) penStr.push(`<span style="color:var(--purple)">⭐ VL</span>`);

      const posClass = d.finalPos === 1 ? 'p1' : (d.finalPos === 2 ? 'p2' : (d.finalPos === 3 ? 'p3' : ''));
      const finalTimeStr = d.finalTime !== null ? fmtLapTime(d.finalTime) : '<span class="small" title="Sem tempo oficial de chegada neste log">—</span>';
      const changed = (d.originalPos !== d.finalPos) || d.timePenalty > 0 || d.posPenalty > 0;

      return `
        <tr class="${changed ? 'changed' : ''}">
          <td><span class="pos-badge ${posClass}">${d.finalPos}</span></td>
          <td><b>${esc(d.name)}</b></td>
          <td>${changeCell(d)}</td>
          <td>${penStr.length ? penStr.join(' · ') : '<span class="small">-</span>'}</td>
          <td><b>${finalTimeStr}</b></td>
          <td><span class="official-points-highlight">${d.points}</span></td>
        </tr>
      `;
    }).join('');
  }

  // Expor apenas o necessário para o escopo global do app
  init();
  return {
    open: open,
    close: close,
    isOpen: () => overlay.classList.contains('open'),
    removePenalty: removePenalty
  };
})();
