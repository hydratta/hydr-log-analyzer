/* ═══════════════════════════════════════════════════════════════════
   Extraído do index.html (Fase 2, lote final): summary.js
   Corpo das funções idêntico ao original (estado e referências vêm por import).
   ═══════════════════════════════════════════════════════════════════ */

import { isSupportDriver } from '../../core/classification.js';
import { generateSessionSummary } from '../../core/summary.js';
import { abrirOverlay, fecharOverlay } from '../a11y.js';
import { summaryModalBody, summaryModalOverlay, summaryModalSubtitle, summaryModalTitle } from '../refs.js';
import { t } from '../../i18n/index.js';

export function openSummaryModal(s){
  const isRetired = d => /dnf|dq|dsq/i.test(d.status || '');
  const suportes     = s.drivers.filter(d =>  isSupportDriver(d));
  const retirantes   = s.drivers.filter(d => !isSupportDriver(d) &&  isRetired(d));
  const competidores = s.drivers.filter(d => !isSupportDriver(d) && !isRetired(d));
  const excluded = new Set([...suportes, ...retirantes].map(d => d.name));

  summaryModalTitle.textContent = '📋 ' + t('sum.modalTitle') + ' — ' + s.label;
  const parts = [];
  if (competidores.length) parts.push(competidores.length + ' finalizadores');
  if (retirantes.length)   parts.push(retirantes.length + ' abandonos');
  if (s.incidents.length)  parts.push(s.incidents.length + ' incidentes');
  if (s.penalties && s.penalties.length) parts.push(s.penalties.length + ' penalidades');
  summaryModalSubtitle.textContent = parts.join(' · ') || 'Análise automática da sessão';

  summaryModalBody.innerHTML = '';

  const filterPanel = document.createElement('div');
  filterPanel.className = 'summaryFilterPanel';
  const header = document.createElement('div');
  header.className = 'summaryFilterHeader';
  const badge = document.createElement('span');
  badge.className = 'summaryFilterBadge';
  const chevron = document.createElement('span');
  chevron.className = 'summaryFilterChevron'; chevron.textContent = '▾';
  header.innerHTML = '<div class="summaryFilterHeaderLeft"><span>👥 Pilotos incluídos na análise</span></div>';
  header.querySelector('.summaryFilterHeaderLeft').appendChild(badge);
  header.appendChild(chevron);
  filterPanel.appendChild(header);

  const body = document.createElement('div'); body.className = 'summaryFilterBody';
  const actions = document.createElement('div'); actions.className = 'summaryFilterActions';
  const btnAll = document.createElement('button'); btnAll.className = 'sortBtn'; btnAll.textContent = '✓ Todos';
  const btnNone = document.createElement('button'); btnNone.className = 'sortBtn'; btnNone.textContent = t('sum.none');
  const btnFinishers = document.createElement('button'); btnFinishers.className = 'sortBtn'; btnFinishers.textContent = '🏁 Só finalizadores';
  actions.appendChild(btnAll); actions.appendChild(btnNone);
  if (suportes.length || retirantes.length) actions.appendChild(btnFinishers);
  body.appendChild(actions); filterPanel.appendChild(body);
  summaryModalBody.appendChild(filterPanel);

  const listWrap = document.createElement('div');
  summaryModalBody.appendChild(listWrap);

  header.onclick = ()=>{
    const open = body.classList.toggle('open');
    chevron.classList.toggle('open', open);
  };
  function updateBadge(){
    const active = s.drivers.filter(d => !excluded.has(d.name)).length;
    badge.textContent = active + '/' + s.drivers.length;
    badge.className = 'summaryFilterBadge' + (active === s.drivers.length ? ' all' : '');
  }
  function renderDriverGrid(){
    body.querySelectorAll('.summaryFilterSeparator, .summaryDriverGrid').forEach(el => el.remove());
    const groups = [
      { label: '🏁 Finalizadores', list: competidores },
      ...(retirantes.length ? [{ label: '🛑 Retirantes (DNF / DQ)', list: retirantes }] : []),
      ...(suportes.length   ? [{ label: '🚗 Safety Car / Suporte', list: suportes }] : [])
    ];
    groups.forEach(g => {
      if (!g.list.length) return;
      const sep = document.createElement('div'); sep.className = 'summaryFilterSeparator'; sep.textContent = g.label;
      body.appendChild(sep);
      const grid = document.createElement('div'); grid.className = 'summaryDriverGrid';
      g.list.forEach(d => {
        const isSupport  = isSupportDriver(d);
        const isRetirant = !isSupport && isRetired(d);
        const isOn = !excluded.has(d.name);
        const row = document.createElement('div');
        row.className = 'summaryDriverRow' + (isOn ? '' : ' excluded');
        const sw = document.createElement('button');
        sw.className = 'summarySwitch' + (isOn ? ' on' : '') + (isOn && isSupport ? ' sc' : '');
        const name = document.createElement('span');
        name.className = 'summaryDriverName'; name.textContent = d.name; name.title = d.name;
        row.appendChild(sw); row.appendChild(name);
        if (isSupport){
          const tag = document.createElement('span'); tag.className = 'summaryDriverTag'; tag.textContent = 'SC';
          row.appendChild(tag);
        } else if (isRetirant){
          const tag = document.createElement('span'); tag.className = 'summaryDriverTag'; tag.textContent = 'DNF';
          tag.style.cssText = 'background:rgba(255,59,59,.15);color:var(--danger);';
          row.appendChild(tag);
        }
        const toggle = ()=>{
          if (excluded.has(d.name)) excluded.delete(d.name); else excluded.add(d.name);
          renderDriverGrid(); updateBadge(); drawInsights();
        };
        row.onclick = toggle;
        grid.appendChild(row);
      });
      body.appendChild(grid);
    });
  }
  function drawInsights(){
    const insights = generateSessionSummary(s, excluded);
    listWrap.innerHTML = '';
    if (!insights.length){ listWrap.innerHTML = '<div class="summaryEmpty">' + t('sum.noData') + '</div>'; return; }
    const list = document.createElement('div'); list.className = 'summaryList';
    insights.forEach(ins => {
      const item = document.createElement('div');
      item.className = 'summaryItem ' + ins.sev;
      item.innerHTML = `<div class="summaryIcon">${ins.icon}</div><div class="summaryText"><div class="summaryTitle">${ins.title}</div><div class="summaryDetail">${ins.detail}</div></div>`;
      list.appendChild(item);
    });
    listWrap.appendChild(list);
  }
  btnAll.onclick = ()=>{ s.drivers.forEach(d => excluded.delete(d.name)); renderDriverGrid(); updateBadge(); drawInsights(); };
  btnNone.onclick = ()=>{ s.drivers.forEach(d => excluded.add(d.name)); renderDriverGrid(); updateBadge(); drawInsights(); };
  btnFinishers.onclick = ()=>{
    suportes.forEach(d => excluded.add(d.name));
    retirantes.forEach(d => excluded.add(d.name));
    competidores.forEach(d => excluded.delete(d.name));
    renderDriverGrid(); updateBadge(); drawInsights();
  };

  renderDriverGrid(); updateBadge(); drawInsights();
  document.body.style.overflow = 'hidden';
  abrirOverlay(summaryModalOverlay, closeSummaryModal);
}

export function closeSummaryModal(){ fecharOverlay(summaryModalOverlay); document.body.style.overflow = ''; }
