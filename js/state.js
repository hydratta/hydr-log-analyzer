/* ═══════════════════════════════════════════════════════════════════
   ESTADO COMPARTILHADO DO APP (arquivos carregados, sessão ativa, comparação aberta)
   Substitui as variáveis globais let do script principal (Fase 2).
   ═══════════════════════════════════════════════════════════════════ */

export const state = {
  selectedFiles: [],
  analyzedLogs: [],
  activeState: {fileIdx:0, sessionIdx:0, tabIdx:0, chartTabIdx:0},
  compareSession: null
};
