/* ═══════════════════════════════════════════════════════════════════
   Extraído do index.html (Fase 2, lote): fuel.js
   Corpo das funções idêntico ao original.
   ═══════════════════════════════════════════════════════════════════ */

import { driverColorAt } from '../config.js';
import { text } from '../utils/dom.js';
import { esc } from '../utils/format.js';

export function renderFuelChart(s){
  const wrap = document.createElement('div');
  const withFuel = s.drivers.filter(d => d.laps.some(l => l.fuel));
  const card = document.createElement('div');
  card.className = 'chartCard';
  if (!withFuel.length){
    card.innerHTML = '<div class="chartTitle">⛽ Nível de combustível</div><div class="empty">Sem dados de combustível.</div>';
    wrap.appendChild(card); return wrap;
  }
  const maxLap = Math.max(...withFuel.map(d=> Math.max(0, ...d.laps.map(l=>parseInt(l.num,10)||0))));
  const seriesFull = withFuel.map((d, idx)=>{
    const points = [];
    d.laps.slice().sort((a,b)=>parseInt(a.num,10)-parseInt(b.num,10)).forEach(l=>{
      const f = parseFloat(l.fuel);
      if (!isNaN(f)) points.push({lap: parseInt(l.num,10), val: f});
    });
    return {name: d.name, color: driverColorAt(idx), points};
  });
  
  const controls = document.createElement('div');
  controls.className='gapsControls';
  controls.innerHTML = `
    <div class="grp"><span class="lbl">Voltas</span>
      <input type="number" id="fuelFrom" min="1" max="${maxLap}" value="1">
      <span class="small">até</span>
      <input type="number" id="fuelTo" min="1" max="${maxLap}" value="${maxLap}">
    </div>
    <div class="grp">
      <button class="sortBtn" id="fuelShowAll">Mostrar todos</button>
      <button class="sortBtn" id="fuelHideAll">Ocultar todos</button>
    </div>
  `;
  card.appendChild(controls);
  
  const hint = document.createElement('span');
  hint.className='hint';
  hint.style.cssText = 'display:block;margin:10px 0 12px;';
  hint.textContent = 'Percentual do tanque ao final de cada volta. Passe o mouse na vertical para ver o combustível de todos os pilotos na volta.';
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
  let currentConfig = { lapFrom: 1, lapTo: maxLap, padL: 56, W: 920, plotW: 0, lapSpan: 1 };

  function draw(){
    const f = parseInt(controls.querySelector('#fuelFrom').value, 10);
    const t = parseInt(controls.querySelector('#fuelTo').value, 10);
    const lapFrom = Math.max(1, isNaN(f)?1:f);
    const lapTo = Math.min(maxLap, isNaN(t)?maxLap:Math.max(lapFrom, t));
    const series = seriesFull.map(ser=>({name: ser.name, color: ser.color, points: ser.points.filter(p=>p.lap>=lapFrom && p.lap<=lapTo)}));

    const W=920, H=400, padL=56, padR=20, padT=20, padB=45;
    const plotW = W-padL-padR, plotH = H-padT-padB;
    const lapSpan = Math.max(1, lapTo-lapFrom);
    
    currentConfig = { lapFrom, lapTo, padL, W, plotW, lapSpan };

    const xFor = lap => (lapTo<=lapFrom) ? padL : padL + ((lap-lapFrom)/lapSpan)*plotW;
    const yFor = val => padT + Math.max(0, Math.min(1, 1-val))*plotH;
    const clipId = 'fuelClip_'+Math.random().toString(36).slice(2);
    
    let svg = `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;display:block;">`;
    svg += `<defs><clipPath id="${clipId}"><rect x="${padL}" y="${padT}" width="${plotW}" height="${plotH}"/></clipPath></defs>`;
    
    // Grid Y
    [0, 0.25, 0.5, 0.75, 1].forEach(v => {
      const gy = yFor(v);
      svg += `<line x1="${padL}" y1="${gy.toFixed(1)}" x2="${W-padR}" y2="${gy.toFixed(1)}" stroke="#333c50"/>`;
      svg += `<text x="${padL-10}" y="${(gy+4).toFixed(1)}" text-anchor="end" font-size="12" font-weight="600" fill="#c7cede">${Math.round(v*100)}%</text>`;
    });
    
    // Eixo X
    const lapStep = Math.max(1, Math.round(lapSpan/16));
    for (let lap=lapFrom; lap<=lapTo; lap+=lapStep){
      svg += `<text x="${xFor(lap).toFixed(1)}" y="${H-padB+20}" text-anchor="middle" font-size="12" font-weight="600" fill="#c7cede">L${lap}</text>`;
    }
    
    // Linhas
    series.forEach((ser, i)=>{
      if (!ser.points.length) return;
      const path = ser.points.map((p,j)=> (j===0?'M':'L')+xFor(p.lap).toFixed(1)+','+yFor(p.val).toFixed(1)).join(' ');
      const hiddenStyle = hiddenDrivers.has(ser.name) ? ' style="display:none;"' : '';
      svg += `<g class="gapsLine" data-idx="${i}" clip-path="url(#${clipId})"${hiddenStyle}>`;
      svg += `<path d="${path}" fill="none" stroke="${ser.color}" stroke-width="2.4" opacity="0.7" stroke-linecap="round" stroke-linejoin="round"/>`;
      ser.points.forEach(p=>{
        svg += `<circle cx="${xFor(p.lap).toFixed(1)}" cy="${yFor(p.val).toFixed(1)}" r="3" fill="${ser.color}" opacity="0.8"/>`;
      });
      svg += `</g>`;
    });

    // Crosshair
    if (currentHoverLap !== null && currentHoverLap >= lapFrom && currentHoverLap <= lapTo) {
      const hx = xFor(currentHoverLap);
      svg += `<line x1="${hx.toFixed(1)}" y1="${padT}" x2="${hx.toFixed(1)}" y2="${H-padB}" stroke="#ffffff" stroke-width="1.5" stroke-dasharray="4 4" opacity="0.5" pointer-events="none"/>`;
      svg += `<circle cx="${hx.toFixed(1)}" cy="${H-padB}" r="3" fill="#ffffff" pointer-events="none"/>`;
      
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

    // Tooltip
    const tooltip = document.createElement('div');
    tooltip.className='gapsTooltip';
    tooltip.style.minWidth = '200px';
    svgBox.appendChild(tooltip);

    svgBox.onmousemove = (e) => {
      const rect = svgBox.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      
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
        draw();
      }

      const activeSeries = series.filter(s => !hiddenDrivers.has(s.name));
      const lapData = [];
      activeSeries.forEach(s => {
        const pt = s.points.find(p => p.lap === hoverLap);
        if (pt) lapData.push({ name: s.name, val: pt.val, color: s.color });
      });
      
      if (lapData.length === 0) {
        tooltip.style.display = 'none';
        return;
      }

      // Ordena do tanque mais cheio (maior %) para o mais vazio
      lapData.sort((a, b) => b.val - a.val);

      let html = `<div class="gapsTooltipDriver" style="margin-bottom:8px;border-bottom:1px solid var(--border);padding-bottom:4px;">Volta ${hoverLap}</div>`;
      lapData.forEach((d) => {
        const pctVal = (d.val * 100).toFixed(1);
        html += `<div class="gapsTooltipRow" style="margin-top:4px;">
          <span style="display:flex;align-items:center;gap:6px;">
            <span style="width:8px;height:8px;border-radius:50%;background:${d.color};display:inline-block;"></span>
            ${esc(d.name)}
          </span>
          <b>${pctVal}%</b>
        </div>`;
      });
      tooltip.innerHTML = html;
      tooltip.style.display = 'block';

      let tx = mouseX + 15;
      let ty = e.clientY - rect.top + 15;
      if (tx + 220 > rect.width) tx = mouseX - 230;
      if (ty + tooltip.offsetHeight > rect.height) ty = rect.height - tooltip.offsetHeight - 10;
      
      tooltip.style.left = tx + 'px';
      tooltip.style.top = ty + 'px';
    };

    svgBox.onmouseleave = () => {
      tooltip.style.display = 'none';
      if (currentHoverLap !== null) {
        currentHoverLap = null;
        draw();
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
  
  controls.querySelector('#fuelFrom').addEventListener('change', draw);
  controls.querySelector('#fuelTo').addEventListener('change', draw);
  controls.querySelector('#fuelShowAll').addEventListener('click', ()=>{ hiddenDrivers.clear(); draw(); });
  controls.querySelector('#fuelHideAll').addEventListener('click', ()=>{ seriesFull.forEach(ser=>hiddenDrivers.add(ser.name)); draw(); });
  draw();
  return wrap;
}
