/* ═══════════════════════════════════════════════════════════════════
   UTILS: TOOLTIP GLOBAL
   Extraído do index.html (Fase 2, passo 3). Corpo idêntico ao original.
   Uso: chamar initGlobalTooltip() uma vez, depois que o DOM estiver pronto.
   Qualquer elemento com atributo data-tooltip mostra o texto ao passar o mouse.
   ═══════════════════════════════════════════════════════════════════ */

/** Liga os listeners do tooltip global (elemento #globalTooltip). */
export function initGlobalTooltip(){
  const globalTooltip = document.getElementById('globalTooltip');
  document.addEventListener('mouseover', (e)=>{
    const el = e.target.closest('[data-tooltip]');
    if (!el) return;
    globalTooltip.textContent = el.getAttribute('data-tooltip');
    globalTooltip.style.display = 'block';
  });
  document.addEventListener('mousemove', (e)=>{
    if (globalTooltip.style.display !== 'block') return;
    let x = e.clientX + 14, y = e.clientY + 16;
    if (x + 270 > window.innerWidth) x = e.clientX - 270;
    if (y + 60 > window.innerHeight) y = e.clientY - 60;
    globalTooltip.style.left = x+'px'; globalTooltip.style.top = y+'px';
  });
  document.addEventListener('mouseout', (e)=>{
    const el = e.target.closest('[data-tooltip]');
    if (!el) return;
    globalTooltip.style.display = 'none';
  });
  /* Teclado: mostra o tooltip ao focar (Tab) um elemento com data-tooltip, perto dele */
  document.addEventListener('focusin', (e)=>{
    if (!(e.target instanceof Element)) return;
    const el = e.target.closest('[data-tooltip]');
    if (!el) return;
    globalTooltip.textContent = el.getAttribute('data-tooltip');
    globalTooltip.style.display = 'block';
    const r = el.getBoundingClientRect();
    globalTooltip.style.left = Math.max(8, Math.min(r.left, window.innerWidth - 270)) + 'px';
    globalTooltip.style.top = (r.bottom + 8) + 'px';
  });
  document.addEventListener('focusout', ()=>{
    globalTooltip.style.display = 'none';
  });
}
