/* ═══════════════════════════════════════════════════════════════════
   Extraído do index.html (Fase 2, lote): race-gaps.js
   Corpo das funções idêntico ao original.
   ═══════════════════════════════════════════════════════════════════ */

import { driverColorAt } from '../config.js';
import { parseLapSeconds } from '../core/statistics.js';
import { text } from '../utils/dom.js';
import { esc } from '../utils/format.js';

export function renderRaceGaps(s){
  const wrap = document.createElement('div');
  const withLaps = s.drivers.filter(d=>d.laps.length);
  const card = document.createElement('div');
  card.className='chartCard';
  if (!withLaps.length){
    card.innerHTML = '<div class="chartTitle">📊 Progresso da corrida</div><div class="empty">Sem voltas.</div>';
    wrap.appendChild(card); return wrap;
  }
  const maxLap = Math.max(...withLaps.map(d=> Math.max(0, ...d.laps.map(l=>parseInt(l.num,10)||0))));
  
  const posSeriesFull = withLaps.map((d, idx)=>{
    const points = [];
    const maxPlausiblePos = s.drivers.length;
    d.laps.slice().sort((a,b)=>parseInt(a.num,10)-parseInt(b.num,10)).forEach(l=>{
      const p = parseInt(l.pos,10);
      if (!isNaN(p) && p>0 && p<=maxPlausiblePos) points.push({lap:parseInt(l.num,10), val:p});
    });
    return {name:d.name, color:driverColorAt(idx), points};
  });
  const maxPos = Math.max(withLaps.length, ...posSeriesFull.flatMap(ser=>ser.points.map(p=>p.val)), 1);
  
  const cumSeries = withLaps.map((d, idx)=>{
    let cum = 0; const points = [];
    d.laps.slice().sort((a,b)=>parseInt(a.num,10)-parseInt(b.num,10)).forEach(l=>{
      const t = parseLapSeconds(l);
      if (t!==null){ cum += t; points.push({lap:parseInt(l.num,10), cum}); }
    });
    return {name:d.name, color:driverColorAt(idx), points};
  });
  const gapSeriesFull = cumSeries.map(ser=>({name:ser.name, color:ser.color, points:[]}));
  for (let lapNum=1; lapNum<=maxLap; lapNum++){
    const vals = cumSeries.map(ser=>{
      const p = ser.points.find(pt=>pt.lap===lapNum);
      return p ? p.cum : null;
    });
    const valid = vals.filter(v=>v!==null);
    if (!valid.length) continue;
    const leader = Math.min(...valid);
    gapSeriesFull.forEach((ser, i)=>{ if (vals[i]!==null) ser.points.push({lap:lapNum, val: vals[i]-leader}); });
  }
  
  const controls = document.createElement('div');
  controls.className='gapsControls';
  controls.innerHTML = `
    <div class="grp"><span class="lbl">Visualização</span>
      <button class="sortBtn active" id="gapsModePos">📊 Posição</button>
      <button class="sortBtn" id="gapsModeGap">⏱️ Gap em tempo</button>
    </div>
    <div class="grp"><span class="lbl">Voltas</span>
      <input type="number" id="gapsLapFrom" min="1" max="${maxLap}" value="1">
      <span class="small">até</span>
      <input type="number" id="gapsLapTo" min="1" max="${maxLap}" value="${maxLap}">
    </div>
    <div class="grp" id="gapsYScaleGrp" style="display:none;"><span class="lbl">Escala Y</span>
      <label class="gapsCheckLabel"><input type="checkbox" id="gapsAutoScale" checked> Auto</label>
      <input type="number" id="gapsYMax" min="1" step="1" placeholder="máx (s)" disabled>
    </div>
    <div class="grp">
      <button class="sortBtn" id="gapsShowAll">Mostrar todos</button>
      <button class="sortBtn" id="gapsHideAll">Ocultar todos</button>
    </div>
  `;
  card.appendChild(controls);
  
  const hint = document.createElement('span');
  hint.className='hint';
  hint.style.cssText = 'display:block;margin:10px 0 12px;';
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
  let mode = 'pos';
  let currentHoverLap = null;
  let currentConfig = { lapFrom: 1, lapTo: maxLap, padL: 56, W: 920, plotW: 0, lapSpan: 1 };

  function draw(){
    const seriesFull = mode==='pos' ? posSeriesFull : gapSeriesFull;
    hint.innerHTML = mode==='pos'
      ? 'Posição de cada piloto ao final de cada volta. Passe o mouse na vertical para ver o pelotão.'
      : 'Tempo acumulado comparado ao líder. Passe o mouse na vertical para ver o gap de todos.';
    controls.querySelector('#gapsYScaleGrp').style.display = mode==='gap' ? 'flex' : 'none';
    
    const lapFromInput = parseInt(controls.querySelector('#gapsLapFrom')?.value, 10);
    const lapToInput = parseInt(controls.querySelector('#gapsLapTo')?.value, 10);
    const lapFrom = Math.max(1, isNaN(lapFromInput)?1:lapFromInput);
    const lapTo = Math.min(maxLap, isNaN(lapToInput)?maxLap:Math.max(lapFrom, lapToInput));
    const series = seriesFull.map(ser=>({name: ser.name, color: ser.color, points: ser.points.filter(p=>p.lap>=lapFrom && p.lap<=lapTo)}));
    
    let yMax, yMin;
    if (mode==='pos'){ yMin = 1; yMax = maxPos; }
    else {
      const autoScale = controls.querySelector('#gapsAutoScale')?.checked !== false;
      const yMaxInput = parseFloat(controls.querySelector('#gapsYMax')?.value);
      yMin = 0;
      if (autoScale){
        const allVals = [];
        series.forEach(ser=> ser.points.forEach(p=> allVals.push(p.val)));
        allVals.sort((a,b)=>a-b);
        yMax = allVals.length ? Math.max(10, allVals[Math.floor(allVals.length*0.9)]*1.25) : 20;
      } else { yMax = (!isNaN(yMaxInput) && yMaxInput>0) ? yMaxInput : 20; }
    }
    
    const W=920, H=420, padL=56, padR=20, padT=20, padB=45;
    const plotW = W-padL-padR, plotH = H-padT-padB;
    const lapSpan = Math.max(1, lapTo-lapFrom);
    
    currentConfig = { lapFrom, lapTo, padL, W, plotW, lapSpan };

    const xFor = lap => (lapTo<=lapFrom) ? padL : padL + ((lap-lapFrom)/lapSpan)*plotW;
    const yFor = mode==='pos'
      ? (val => padT + Math.max(0, Math.min(1, (val-yMin)/(yMax-yMin || 1)))*plotH)
      : (val => padT + Math.max(0, Math.min(1, val/yMax))*plotH);
    const clipId = 'gapsClip_'+Math.random().toString(36).slice(2);
    
    let svg = `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;display:block;">`;
    svg += `<defs><clipPath id="${clipId}"><rect x="${padL}" y="${padT}" width="${plotW}" height="${plotH}"/></clipPath></defs>`;
    
    // Grid
    if (mode==='pos'){
      const posStep = maxPos<=20 ? 1 : Math.ceil(maxPos/20);
      for (let p=1; p<=maxPos; p+=posStep){
        const gy = yFor(p);
        svg += `<line x1="${padL}" y1="${gy.toFixed(1)}" x2="${W-padR}" y2="${gy.toFixed(1)}" stroke="#262c3a"/>`;
        svg += `<text x="${padL-10}" y="${(gy+4).toFixed(1)}" text-anchor="end" font-size="11.5" font-weight="700" fill="#c7cede">P${p}</text>`;
      }
    } else {
      const yTicks = 4;
      for (let i=0;i<=yTicks;i++){
        const gy = padT + (plotH/yTicks)*i;
        const val = yMax - (yMax/yTicks)*i;
        svg += `<line x1="${padL}" y1="${gy.toFixed(1)}" x2="${W-padR}" y2="${gy.toFixed(1)}" stroke="#333c50"/>`;
        svg += `<text x="${padL-10}" y="${(gy+4).toFixed(1)}" text-anchor="end" font-size="12" font-weight="600" fill="#c7cede">${val<0.5?'0s':Math.round(val)+'s'}</text>`;
      }
    }
    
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

    // Crosshair (Linha de foco)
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

    // Tooltip unificado
    const tooltip = document.createElement('div');
    tooltip.className='gapsTooltip';
    tooltip.style.minWidth = '210px';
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

      // Ordena: Posição (P1 primeiro) ou Gap (0s primeiro)
      lapData.sort((a, b) => a.val - b.val);

      let html = `<div class="gapsTooltipDriver" style="margin-bottom:8px;border-bottom:1px solid var(--border);padding-bottom:4px;">Volta ${hoverLap}</div>`;
      lapData.forEach((d) => {
        const valText = mode === 'pos' ? `P${d.val}` : `+${d.val.toFixed(3)}s`;
        html += `<div class="gapsTooltipRow" style="margin-top:4px;">
          <span style="display:flex;align-items:center;gap:6px;">
            <span style="width:8px;height:8px;border-radius:50%;background:${d.color};display:inline-block;"></span>
            ${esc(d.name)}
          </span>
          <b style="color:${mode === 'pos' && d.val === 1 ? 'var(--accent2)' : 'inherit'}">${valText}</b>
        </div>`;
      });
      tooltip.innerHTML = html;
      tooltip.style.display = 'block';

      let tx = mouseX + 15;
      let ty = e.clientY - rect.top + 15;
      if (tx + 230 > rect.width) tx = mouseX - 240;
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
  
  controls.querySelector('#gapsModePos').addEventListener('click', ()=>{
    mode='pos'; controls.querySelector('#gapsModePos').classList.add('active');
    controls.querySelector('#gapsModeGap').classList.remove('active'); draw();
  });
  controls.querySelector('#gapsModeGap').addEventListener('click', ()=>{
    mode='gap'; controls.querySelector('#gapsModeGap').classList.add('active');
    controls.querySelector('#gapsModePos').classList.remove('active'); draw();
  });
  controls.querySelector('#gapsLapFrom').addEventListener('change', draw);
  controls.querySelector('#gapsLapTo').addEventListener('change', draw);
  const autoScaleCb = controls.querySelector('#gapsAutoScale');
  const yMaxInputEl = controls.querySelector('#gapsYMax');
  autoScaleCb.addEventListener('change', ()=>{ yMaxInputEl.disabled = autoScaleCb.checked; draw(); });
  yMaxInputEl.addEventListener('change', draw);
  controls.querySelector('#gapsShowAll').addEventListener('click', ()=>{ hiddenDrivers.clear(); draw(); });
  controls.querySelector('#gapsHideAll').addEventListener('click', ()=>{ posSeriesFull.forEach(ser=>hiddenDrivers.add(ser.name)); draw(); });
  draw();
  return wrap;
}
