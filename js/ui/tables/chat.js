/* ═══════════════════════════════════════════════════════════════════
   Extraído do index.html (Fase 2, lote final): chat.js
   Corpo das funções idêntico ao original (estado e referências vêm por import).
   ═══════════════════════════════════════════════════════════════════ */

import { text } from '../../utils/dom.js';
import { esc, fmtRaceClock } from '../../utils/format.js';

export function renderChatLog(s){
  const wrap = document.createElement('div');
  const chatDrivers = Array.from(new Set(
    s.chat.filter(c => c.type === 'chat' && c.raw.includes(':'))
      .map(c => c.raw.split(':')[0].trim())
  )).sort();
  const filterRow = document.createElement('div');
  filterRow.className='filterRow';
  filterRow.innerHTML = `
    <input type="text" placeholder="Buscar no chat..." id="chatSearch_${Math.random().toString(36).slice(2)}">
    <select class="driverFilterSelect" id="chatDriverFilter">
      <option value="all">Todos os pilotos</option>
      ${chatDrivers.map(d => `<option value="${esc(d)}">${esc(d)}</option>`).join('')}
    </select>
    <div class="chipToggle active" data-f="all">Tudo</div>
    <div class="chipToggle" data-f="chat">Mensagens</div>
    <div class="chipToggle" data-f="join">Entradas</div>
    <div class="chipToggle" data-f="leave">Saídas</div>
  `;
  const searchInput = filterRow.querySelector('input');
  const driverSelect = filterRow.querySelector('#chatDriverFilter');
  const chips = filterRow.querySelectorAll('.chipToggle');
  let activeFilter = 'all';
  let driverFilter = 'all';

  const logBox = document.createElement('div');
  logBox.className='logBox';

  function draw(){
    const term = searchInput.value.toLowerCase();
    logBox.innerHTML='';
    if (!s.chat.length){
      logBox.innerHTML = '<div class="empty">Nenhuma mensagem registrada nesta sessão.</div>';
      return;
    }
    let shown = 0;
    s.chat.forEach(c=>{
      if (activeFilter!=='all' && c.type!==activeFilter) return;
      if (term && c.raw.toLowerCase().indexOf(term)===-1) return;
      if (driverFilter !== 'all' && c.type === 'chat'){
        const idx = c.raw.indexOf(':');
        const sender = idx > 0 ? c.raw.slice(0, idx).trim() : '';
        if (sender !== driverFilter) return;
      } else if (driverFilter !== 'all' && c.type !== 'chat'){
        // Filtro de piloto só faz sentido em mensagens de chat
        return;
      }
      shown++;
      const line = document.createElement('div');
      line.className='logLine '+c.type;
      let displayText;
      if (c.type==='chat'){
        const idx = c.raw.indexOf(':');
        if (idx>0) displayText = `<b>${esc(c.raw.slice(0,idx))}</b>${esc(c.raw.slice(idx))}`;
        else displayText = esc(c.raw);
      } else {
        displayText = esc(c.raw);
      }
      line.innerHTML = `<span class="t" data-tooltip="Tempo de sessão">${fmtRaceClock(c.et)}</span><span class="txt">${displayText}</span>`;
      logBox.appendChild(line);
    });
    if (!shown) logBox.innerHTML = '<div class="empty">Nada encontrado com esse filtro.</div>';
  }
  chips.forEach(ch=> ch.addEventListener('click', ()=>{
    chips.forEach(x=>x.classList.remove('active'));
    ch.classList.add('active');
    activeFilter = ch.getAttribute('data-f');
    draw();
  }));
  searchInput.addEventListener('input', draw);
  driverSelect.addEventListener('change', (e)=>{ driverFilter = e.target.value; draw(); });

  wrap.appendChild(filterRow);
  wrap.appendChild(logBox);
  draw();
  return wrap;
}
