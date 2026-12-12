/* ═══════════════════════════════════════════════════════════════════
   Extraído do index.html (Fase 2, lote): lap-chart.js
   Corpo das funções idêntico ao original.
   ═══════════════════════════════════════════════════════════════════ */

import { driverColorAt } from '../config.js';
import { parseLapSeconds } from '../core/statistics.js';
import { text } from '../utils/dom.js';
import { esc, fmtLapTime } from '../utils/format.js';

export function renderLapChart(s){
  const wrap = document.createElement('div');
  const withLaps = s.drivers.filter(d=>d.laps.length);
  const card = document.createElement('div');
  card.className='chartCard';
  if (!withLaps.length){
    card.innerHTML = '<div class="chartTitle">⏱️ Tempo de volta</div><div class="empty">Sem voltas.</div>';
    wrap.appendChild(card); return wrap;
  }
  const maxLap = Math.max(...withLaps.map(d=> Math.max(0, ...d.laps.map(l=>parseInt(l.num,10)||0))));
  
  const seriesFull = withLaps.map((d, idx)=>{
    const points = [];
    const pits = [];
    d.laps.slice().sort((a,b)=>parseInt(a.num,10)-parseInt(b.num,10)).forEach(l=>{
      const t = parseLapSeconds(l);
      if (t !== null) points.push({lap: parseInt(l.num,10), val: t});
      if (l.pit === '1') pits.push(parseInt(l.num,10));
    });
    return {name: d.name, color: driverColorAt(idx), points, pits};
  });

  const validTimes = seriesFull.flatMap(ser => {
    return ser.points
      .filter(p => !ser.pits.includes(p.lap))
      .filter(p => p.lap > 1)
      .map(p => p.val);
  }).sort((a,b)=>a-b);
  
  const yMin = validTimes.length ? validTimes[0] - 1 : 0; 
  let yMax = 120;
  if (validTimes.length > 0) {
    yMax = validTimes[Math.floor(validTimes.length * 0.95)];
    if (yMax <= yMin) yMax = yMin + 5;
  } else {
    const allTimes = seriesFull.flatMap(ser => ser.points.map(p => p.val)).sort((a,b)=>a-b);
    yMax = allTimes.length ? allTimes[allTimes.length - 1] : 120;
  }

  const controls = document.createElement('div');
  controls.className='gapsControls';
  controls.innerHTML = `
    <div class="grp"><span class="lbl">Voltas</span>
      <input type="number" id="lapCFrom" min="1" max="${maxLap}" value="1">
      <span class="small">até</span>
      <input type="number" id="lapCTo" min="1" max="${maxLap}" value="${maxLap}">
    </div>
    <div class="grp"><span class="lbl">Escala Y</span>
      <label class="gapsCheckLabel"><input type="checkbox" id="lapCAuto" checked> Automática (P95)</label>
      <input type="number" id="lapCYMax" min="1" step="0.5" placeholder="máx (s)" disabled>
    </div>
    <div class="grp">
      <button class="sortBtn" id="lapCShowAll">Mostrar todos</button>
      <button class="sortBtn" id="lapCHideAll">Ocultar todos</button>
    </div>
  `;
  card.appendChild(controls);
  const hint = document.createElement('span');
  hint.className='hint';
  hint.style.cssText = 'display:block;margin:10px 0 12px;';
  hint.textContent = 'Passe o mouse pela vertical para ver o tempo de todos os pilotos na volta. ◯ marcam pit stops.';
  card.appendChild(hint);
  const chartWrap = document.createElement('div');
  chartWrap.className='gapsChartWrap';
  const svgBox = document.createElement('div');
  svgBox.className='gapsChartSvgBox';
  const legend = document.createElement('div');
  legend.className='gapsLegend';
  chartWrap.appendChild(legend); chartWrap.appendChild(svgBox);
  card.appendChild(chartWrap); wrap.appendChild(card);
  const hiddenDrivers = new Set();
  
  let currentHoverLap = null;
  let currentConfig = { lapFrom: 1, lapTo: maxLap, padL: 75, W: 920, plotW: 0, lapSpan: 1 };

  function draw(){
    const lapFromInput = parseInt(controls.querySelector('#lapCFrom')?.value, 10);
    const lapToInput = parseInt(controls.querySelector('#lapCTo')?.value, 10);
    const lapFrom = Math.max(1, isNaN(lapFromInput)?1:lapFromInput);
    const lapTo = Math.min(maxLap, isNaN(lapToInput)?maxLap:Math.max(lapFrom, lapToInput));
    const autoScale = controls.querySelector('#lapCAuto').checked;
    const yMaxInput = parseFloat(controls.querySelector('#lapCYMax').value);
    
    const currentYMax = autoScale ? yMax : ((!isNaN(yMaxInput) && yMaxInput > 0) ? yMaxInput : yMax);
    const currentYMin = yMin;

    const series = seriesFull.map(ser=>({
      name: ser.name, color: ser.color, pits: ser.pits,
      points: ser.points.filter(p=>p.lap>=lapFrom && p.lap<=lapTo)
    }));

    const W=920, H=420, padL=75, padR=20, padT=20, padB=45;
    const plotW = W-padL-padR, plotH = H-padT-padB;
    const lapSpan = Math.max(1, lapTo-lapFrom);
    
    currentConfig = { lapFrom, lapTo, padL, W, plotW, lapSpan };

    const xFor = lap => (lapTo<=lapFrom) ? padL : padL + ((lap-lapFrom)/lapSpan)*plotW;
    const yFor = val => {
      const pct = (val - currentYMin) / (currentYMax - currentYMin || 1);
      return padT + Math.max(0, Math.min(1, pct)) * plotH;
    };
    
    const clipId = 'lapcClip_'+Math.random().toString(36).slice(2);

    let svg = `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;display:block;">`;
    svg += `<defs><clipPath id="${clipId}"><rect x="${padL}" y="${padT}" width="${plotW}" height="${plotH}"/></clipPath></defs>`;
    
    // Grid Y
    const yTicks = 5;
    for (let i=0;i<=yTicks;i++){
      const gy = padT + (plotH/yTicks)*i;
      const val = currentYMin + ((currentYMax - currentYMin)/yTicks)*i;
      svg += `<line x1="${padL}" y1="${gy.toFixed(1)}" x2="${W-padR}" y2="${gy.toFixed(1)}" stroke="#333c50"/>`;
      svg += `<text x="${padL-10}" y="${(gy+4).toFixed(1)}" text-anchor="end" font-size="12" font-weight="600" fill="#c7cede">${fmtLapTime(val)}</text>`;
    }
    
    // Eixo X
    const lapStep = Math.max(1, Math.round(lapSpan/16));
    for (let lap=lapFrom; lap<=lapTo; lap+=lapStep){
      svg += `<text x="${xFor(lap).toFixed(1)}" y="${H-padB+20}" text-anchor="middle" font-size="12" font-weight="600" fill="#c7cede">L${lap}</text>`;
    }

    // Linhas e Pontos
    series.forEach((ser, i)=>{
      if (!ser.points.length) return;
      const path = ser.points.map((p,j)=> (j===0?'M':'L')+xFor(p.lap).toFixed(1)+','+yFor(p.val).toFixed(1)).join(' ');
      const hiddenStyle = hiddenDrivers.has(ser.name) ? ' style="display:none;"' : '';
      svg += `<g class="gapsLine" data-idx="${i}" clip-path="url(#${clipId})"${hiddenStyle}>`;
      svg += `<path d="${path}" fill="none" stroke="${ser.color}" stroke-width="2.4" opacity="0.7" stroke-linecap="round" stroke-linejoin="round"/>`;
      ser.points.forEach(p=>{
        if (ser.pits.includes(p.lap)){
          svg += `<circle cx="${xFor(p.lap).toFixed(1)}" cy="${yFor(p.val).toFixed(1)}" r="4.5" fill="var(--card)" stroke="${ser.color}" stroke-width="2.4" opacity="0.8"/>`;
        } else {
          svg += `<circle cx="${xFor(p.lap).toFixed(1)}" cy="${yFor(p.val).toFixed(1)}" r="2.5" fill="${ser.color}" stroke="none" opacity="0.8"/>`;
        }
      });
      svg += `</g>`;
    });
    
    // Crosshair (Linha de foco)
    if (currentHoverLap !== null && currentHoverLap >= lapFrom && currentHoverLap <= lapTo) {
      const hx = xFor(currentHoverLap);
      svg += `<line x1="${hx.toFixed(1)}" y1="${padT}" x2="${hx.toFixed(1)}" y2="${H-padB}" stroke="#ffffff" stroke-width="1.5" stroke-dasharray="4 4" opacity="0.5" pointer-events="none"/>`;
      svg += `<circle cx="${hx.toFixed(1)}" cy="${H-padB}" r="3" fill="#ffffff" pointer-events="none"/>`;
      
      // Destacar os pontos exatos daquela volta
      series.forEach(ser => {
        if (hiddenDrivers.has(ser.name)) return;
        const pt = ser.points.find(p => p.lap === currentHoverLap);
        if (pt) {
          svg += `<circle cx="${hx.toFixed(1)}" cy="${yFor(pt.val).toFixed(1)}" r="5" fill="${ser.color}" stroke="#fff" stroke-width="1.5" pointer-events="none"/>`;
        }
      });
    }

    svg += `</svg>`;
    svgBox.innerHTML = svg;
    
    if (autoScale) {
      controls.querySelector('#lapCYMax').value = yMax.toFixed(1);
    }

    // [FIX] Lógica de Hover unificada na área do gráfico
    const tooltip = document.createElement('div');
    tooltip.className='gapsTooltip';
    tooltip.style.minWidth = '200px';
    svgBox.appendChild(tooltip);

    svgBox.onmousemove = (e) => {
      const rect = svgBox.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      
      // Reverter coordenada X para descobrir em qual volta o mouse está
      const svgX = (mouseX / rect.width) * W;
      if (svgX < padL || svgX > W - padR) {
        if (currentHoverLap !== null) { currentHoverLap = null; draw(); }
        return;
      }

      const pct = (svgX - padL) / plotW;
      let hoverLap = Math.round(pct * lapSpan) + lapFrom;
      hoverLap = Math.max(lapFrom, Math.min(lapTo, hoverLap));

      if (currentHoverLap !== hoverLap) {
        currentHoverLap = hoverLap;
        draw(); // Redesenha para mover a linha vertical
      }

      // Montar o conteúdo do tooltip com todos os pilotos daquela volta
      const activeSeries = series.filter(s => !hiddenDrivers.has(s.name));
      const lapData = [];
      activeSeries.forEach(s => {
        const pt = s.points.find(p => p.lap === hoverLap);
        if (pt) lapData.push({ name: s.name, val: pt.val, color: s.color, isPit: s.pits.includes(hoverLap) });
      });
      
      if (lapData.length === 0) {
        tooltip.style.display = 'none';
        return;
      }

      // Ordenar do mais rápido para o mais lento
      lapData.sort((a, b) => a.val - b.val);

      let html = `<div class="gapsTooltipDriver" style="margin-bottom:8px;border-bottom:1px solid var(--border);padding-bottom:4px;">Volta ${hoverLap}</div>`;
      lapData.forEach((d, i) => {
        html += `<div class="gapsTooltipRow" style="margin-top:4px;">
          <span style="display:flex;align-items:center;gap:6px;">
            <span style="width:8px;height:8px;border-radius:50%;background:${d.color};display:inline-block;"></span>
            ${esc(d.name)} ${d.isPit ? '<span style="color:var(--blue);font-size:10px;">(PIT)</span>' : ''}
          </span>
          <b>${fmtLapTime(d.val)}</b>
        </div>`;
      });
      tooltip.innerHTML = html;
      tooltip.style.display = 'block';

      // Posicionar o tooltip perto do mouse
      let tx = mouseX + 15;
      let ty = e.clientY - rect.top + 15;
      // Prevenir corte nas bordas
      if (tx + 220 > rect.width) tx = mouseX - 230;
      if (ty + tooltip.offsetHeight > rect.height) ty = rect.height - tooltip.offsetHeight - 10;
      
      tooltip.style.left = tx + 'px';
      tooltip.style.top = ty + 'px';
    };

    svgBox.onmouseleave = () => {
      tooltip.style.display = 'none';
      if (currentHoverLap !== null) {
        currentHoverLap = null;
        draw(); // Remove a linha vertical
      }
    };

    // Legenda
    legend.innerHTML = '';
    series.forEach((ser,i)=>{
      const item = document.createElement('div');
      item.className='gapsLegendItem'+(hiddenDrivers.has(ser.name)?' off':'');
      item.tabIndex = 0;
      item.innerHTML = `<span class="gapsLegendSwatch" style="background:${ser.color}"></span><span>${esc(ser.name)}</span>`;
      const toggleLine = ()=>{
        if (hiddenDrivers.has(ser.name)) hiddenDrivers.delete(ser.name); else hiddenDrivers.add(ser.name);
        draw();
      };
      item.onclick = toggleLine;
      item.onkeydown = (e)=>{ if (e.key==='Enter' || e.key===' '){ e.preventDefault(); toggleLine(); } };
      legend.appendChild(item);
    });
  }
  
  controls.querySelector('#lapCFrom').addEventListener('change', draw);
  controls.querySelector('#lapCTo').addEventListener('change', draw);
  const autoCb = controls.querySelector('#lapCAuto');
  const yMaxEl = controls.querySelector('#lapCYMax');
  autoCb.addEventListener('change', ()=>{ yMaxEl.disabled = autoCb.checked; draw(); });
  yMaxEl.addEventListener('change', draw);
  controls.querySelector('#lapCShowAll').addEventListener('click', ()=>{ hiddenDrivers.clear(); draw(); });
  controls.querySelector('#lapCHideAll').addEventListener('click', ()=>{ seriesFull.forEach(ser=>hiddenDrivers.add(ser.name)); draw(); });
  draw();
  return wrap;
}
