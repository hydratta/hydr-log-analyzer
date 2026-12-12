/* ═══════════════════════════════════════════════════════════════════
   Extraído do index.html (Fase 2, lote final): upload.js
   Corpo das funções idêntico ao original (estado e referências vêm por import).
   ═══════════════════════════════════════════════════════════════════ */

import { state } from '../state.js';
import { text } from '../utils/dom.js';
import { esc } from '../utils/format.js';
import { analyzeBtn, fileListEl, loadingScreen, uploadScreen } from './refs.js';

export function addFiles(fileListObj){
  for (const f of fileListObj){
    if (!/\.xml$/i.test(f.name)) continue;
    if (state.selectedFiles.some(x=>x.name===f.name && x.size===f.size)) continue;
    state.selectedFiles.push(f);
  }
  renderFileList();
}

export function renderFileList(){
  fileListEl.innerHTML = '';
  state.selectedFiles.forEach((f, idx)=>{
    const chip = document.createElement('div');
    chip.className='fileChip';
    chip.innerHTML = `<span class="name">📄 ${esc(f.name)}</span>`;
    const btn = document.createElement('button');
    btn.textContent='✕';
    btn.onclick = ()=>{ state.selectedFiles.splice(idx,1); renderFileList(); };
    chip.appendChild(btn);
    fileListEl.appendChild(chip);
  });
  analyzeBtn.disabled = state.selectedFiles.length===0;
}

export function showFatalError(err){
  loadingScreen.style.display='none';
  uploadScreen.style.display='flex';
  let banner = document.getElementById('errorBanner');
  if (!banner){
    banner = document.createElement('div');
    banner.id = 'errorBanner';
    banner.style.cssText = 'max-width:560px;margin:0 auto 14px;background:rgba(255,59,59,.12);border:1px solid var(--danger);color:#ffb0b0;padding:12px 16px;border-radius:2px;font-size:13px;text-align:left;';
    uploadScreen.insertBefore(banner, uploadScreen.firstChild);
  }
  banner.innerHTML = '⚠️ <b>Não foi possível montar o painel.</b><br>Detalhe técnico: ' +
    esc((err && err.message) ? err.message : String(err)) +
    '<br><span class="small">Tente novamente ou envie os arquivos que travaram para ajuste do parser.</span>';
}
