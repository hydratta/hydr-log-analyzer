/* ═══════════════════════════════════════════════════════════════════
   CHARTS: TOOLTIP COMPARTILHADO DOS GRÁFICOS DE VOLTAS
   Usado por race-gaps.js, fuel.js e lap-chart.js (antes cada um tinha a sua cópia).
   ═══════════════════════════════════════════════════════════════════ */

import { esc } from '../utils/format.js';

/**
 * HTML do tooltip de uma volta: cabeçalho "Volta N" e uma linha por piloto.
 * @param {number} volta
 * @param {{color:string, name:string, valor:string, extra?:string, destaque?:boolean}[]} linhas
 *        extra: HTML opcional logo após o nome; destaque: valor em cor de destaque.
 */
export function tooltipVoltaHtml(volta, linhas){
  const cabecalho = `<div class="gapsTooltipDriver" style="margin-bottom:8px;border-bottom:1px solid var(--border);padding-bottom:4px;">Volta ${volta}</div>`;
  const corpo = linhas.map(l => `<div class="gapsTooltipRow" style="margin-top:4px;">
          <span style="display:flex;align-items:center;gap:6px;">
            <span style="width:8px;height:8px;border-radius:50%;background:${l.color};display:inline-block;"></span>
            ${esc(l.name)} ${l.extra || ''}
          </span>
          <b${l.destaque ? ' style="color:var(--accent2)"' : ''}>${l.valor}</b>
        </div>`).join('');
  return cabecalho + corpo;
}

/**
 * Posiciona o tooltip ao lado do cursor, sem sair da área do gráfico.
 * @param {HTMLElement} tooltip
 * @param {number} mouseX     posição X do cursor dentro do SVG
 * @param {number} clientY    posição Y do cursor na tela
 * @param {DOMRect} rect      caixa da área do gráfico
 * @param {number} largura    largura aproximada do tooltip (para decidir o lado)
 */
export function posicionarTooltip(tooltip, mouseX, clientY, rect, largura){
  let tx = mouseX + 15;
  let ty = clientY - rect.top + 15;
  if (tx + largura > rect.width) tx = mouseX - (largura + 10);
  if (ty + tooltip.offsetHeight > rect.height) ty = rect.height - tooltip.offsetHeight - 10;
  tooltip.style.left = tx + 'px';
  tooltip.style.top = ty + 'px';
}
