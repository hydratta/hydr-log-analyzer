/* ═══════════════════════════════════════════════════════════════════
   UI: ACESSIBILIDADE DOS MODAIS
   Gerencia o foco do teclado para todos os modais (overlays com .modalOverlay):
   - ao abrir, o foco vai para o primeiro controle do modal (normalmente o ✕);
   - Tab e Shift+Tab ficam presos dentro do modal aberto por último;
   - Escape fecha o modal de cima;
   - ao fechar, o foco volta para o elemento que estava focado antes de abrir.
   ═══════════════════════════════════════════════════════════════════ */

const FOCAVEIS = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

/** Pilha de modais abertos. O último da lista é o que está por cima. */
const abertos = [];

function focaveis(overlay){
  return [...overlay.querySelectorAll(FOCAVEIS)].filter(el => el.offsetParent !== null);
}

/**
 * Abre um overlay de modal e move o foco para dentro dele.
 * @param {HTMLElement} overlay  elemento .modalOverlay
 * @param {() => void} fechar    função que fecha este modal (usada pelo Escape)
 */
export function abrirOverlay(overlay, fechar){
  if (abertos.some(m => m.overlay === overlay)) return;
  abertos.push({ overlay, fechar, origem: document.activeElement });
  overlay.classList.add('open');
  const primeiro = focaveis(overlay)[0];
  if (primeiro) {
    primeiro.focus();
  } else {
    overlay.tabIndex = -1;
    overlay.focus();
  }
}

/**
 * Fecha um overlay de modal e devolve o foco para quem abriu.
 * @param {HTMLElement} overlay
 */
export function fecharOverlay(overlay){
  overlay.classList.remove('open');
  const i = abertos.findIndex(m => m.overlay === overlay);
  if (i === -1) return;
  const [m] = abertos.splice(i, 1);
  if (m.origem && m.origem.isConnected && typeof m.origem.focus === 'function') m.origem.focus();
}

document.addEventListener('keydown', (e)=>{
  const topo = abertos[abertos.length - 1];
  if (!topo) return;

  if (e.key === 'Escape'){
    e.preventDefault();
    topo.fechar();
    return;
  }

  if (e.key !== 'Tab') return;
  const lista = focaveis(topo.overlay);
  if (!lista.length){ e.preventDefault(); return; }
  const primeiro = lista[0];
  const ultimo = lista[lista.length - 1];
  const ativo = document.activeElement;
  const dentro = topo.overlay.contains(ativo);

  if (e.shiftKey && (!dentro || ativo === primeiro)){
    e.preventDefault();
    ultimo.focus();
  } else if (!e.shiftKey && (!dentro || ativo === ultimo)){
    e.preventDefault();
    primeiro.focus();
  }
});
