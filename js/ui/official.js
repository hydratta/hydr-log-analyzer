/* ═══════════════════════════════════════════════════════════════════
   Extraído do index.html (Fase 2, lote final): official.js
   Corpo das funções idêntico ao original (estado e referências vêm por import).
   ═══════════════════════════════════════════════════════════════════ */

import { isSupportDriver } from '../core/classification.js';
import { parseLapSeconds } from '../core/statistics.js';
import { esc, fmtLapTime } from '../utils/format.js';
import { renderPenalties } from './tables/penalties.js';

export const OfficialResults = (function() {
  let currentSession = null;
  let baseDrivers = [];
  let penalties = [];
  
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
      .map(d => {
        const totalTime = d.laps.map(parseLapSeconds).filter(t => t !== null).reduce((a,b)=>a+b, 0);
        return {
          name: d.name,
          originalPos: d.position,
          originalTime: totalTime || 999999,
          bestLap: parseFloat(d.bestLap) || 999999,
          status: d.status,
          isFastestLap: false
        };
      });

    // Preencher select de pilotos
    driverSelect.innerHTML = baseDrivers.map(d => `<option value="${d.name}">${d.name} (P${d.originalPos})</option>`).join('');
    
    // Resetar estado
    typeSelect.value = 'time';
    valInput.value = '5';
    
    renderPenalties();
    renderTable();
    overlay.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function close() {
    overlay.classList.remove('open');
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
          <button data-remove-penalty="${p.id}" title="Remover Punição">✕</button>
        </div>
      `;
    }).join('');
    penaltyList.querySelectorAll('[data-remove-penalty]').forEach(btn => {
      btn.addEventListener('click', () => removePenalty(Number(btn.dataset.removePenalty)));
    });
  }

  function calculateResults() {
    // 1. Aplicar punições de tempo e posição
    let workingData = baseDrivers.map(d => {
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
        finalTime: d.originalTime + timePen,
        finalPos: 0,
        points: 0
      };
    });

    // 2. Encontrar a volta mais rápida (se o ponto extra estiver ativo)
    if (fastestLapPoint) {
      workingData.sort((a,b) => a.bestLap - b.bestLap);
      if (workingData.length > 0) workingData[0].isFastestLap = true;
    }

    // 3. Ordenar por tempo final (quem tem menos tempo, está na frente)
    // Obs: Para simplificar e manter a lógica de corrida, ordenamos primeiro pelo Tempo Final.
    workingData.sort((a, b) => a.finalTime - b.finalTime);

    // 4. Aplicar punições de posição (quem perde posição, desce no grid)
    // Para isso, separamos quem tem punição de quem não tem.
    // Uma forma simples é ordenar por: (Posição Original) + (Punição de Posição).
    // Mas como o tempo também altera a posição, faremos uma classificação combinada.
    // O mais seguro: recalcular baseado no tempo, e então empurrar quem levou posPenalty pra baixo.
    
    // Vamos criar um "score de ordenação" que prioriza o tempo, mas puxa o piloto pra trás baseado na punição de posição.
    let sortedByTime = workingData.slice().sort((a, b) => a.finalTime - b.finalTime);
    
    // Aplicar o deslocamento de posição
    let finalRanking = [];
    let pool = sortedByTime.slice();

    while (pool.length > 0) {
      // Pega o primeiro do pool de tempo
      let nextDriver = pool.shift();
      
      if (nextDriver.posPenalty > 0) {
        // Se ele tem que perder posições, ele é inserido X lugares mais pra baixo (se houver gente)
        const insertIndex = Math.min(finalRanking.length + nextDriver.posPenalty, finalRanking.length);
        finalRanking.splice(insertIndex, 0, nextDriver);
      } else {
        // Se não tem punição de posição, ele entra na fila normal (no fim do que já foi processado)
        // No entanto, precisamos garantir que ele não passe quem sofreu punição de posição que está logo atrás.
        // A forma mais correta de F1: Time penalty altera o tempo. Position penalty altera a posição final.
        finalRanking.push(nextDriver);
      }
    }

    // Recalcular posições finais com base na lista final
    finalRanking.forEach((d, idx) => {
      d.finalPos = idx + 1;
      
      // Calcular pontos
      let pts = pointsConfig[d.finalPos - 1] || 0;
      if (d.isFastestLap && d.finalPos <= 10 && fastestLapPoint) { // Regra padrão: VL point se estiver no Top 10
        pts += 1;
      }
      d.points = pts;
    });

    return finalRanking;
  }

  function renderTable() {
    const results = calculateResults();
    
    resultsBody.innerHTML = results.map(d => {
      let penStr = [];
      if (d.timePenalty > 0) penStr.push(`<span style="color:var(--danger)">+${d.timePenalty}s</span>`);
      if (d.posPenalty > 0) penStr.push(`<span style="color:var(--danger)">-${d.posPenalty} pos</span>`);
      if (d.isFastestLap && fastestLapPoint) penStr.push(`<span style="color:var(--purple)">⭐ VL</span>`);

      const posClass = d.finalPos === 1 ? 'p1' : (d.finalPos === 2 ? 'p2' : (d.finalPos === 3 ? 'p3' : ''));
      const originalTimeStr = d.originalTime < 999999 ? fmtLapTime(d.originalTime) : 'DNF';
      const finalTimeStr = d.finalTime < 999999 ? fmtLapTime(d.finalTime) : 'DNF';

      return `
        <tr>
          <td><span class="pos-badge ${posClass}">${d.finalPos}</span></td>
          <td><b>${esc(d.name)}</b></td>
          <td style="color:var(--muted);">P${d.originalPos}</td>
          <td>${originalTimeStr}</td>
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
    removePenalty: removePenalty
  };
})();
