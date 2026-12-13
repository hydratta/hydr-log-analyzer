/* ═══════════════════════════════════════════════════════════════════
   I18N: IDIOMAS DA INTERFACE (pt-BR e en)
   - Idioma inicial: o primeiro idioma preferido do navegador (pt* -> pt-BR, qualquer outro -> en).
   - A escolha feita no botão fica salva no navegador e tem prioridade sobre o automático.
   - t('chave', {var}) devolve o texto; tn('base', n) escolhe singular/plural (base.one / base.other).
   - Textos fixos do HTML usam data-i18n (texto), data-i18n-html (com <b> etc.),
     data-i18n-aria-label, data-i18n-title e data-i18n-tooltip.
   ═══════════════════════════════════════════════════════════════════ */

import en from './en.js';
import ptBR from './pt-BR.js';

const DICIONARIOS = { 'pt-BR': ptBR, en };
const CHAVE_SALVA = 'brf1-lang';
const ouvintes = [];
let idioma = detectarIdioma();

function detectarIdioma(){
  let salvo = null;
  try { salvo = localStorage.getItem(CHAVE_SALVA); } catch (e) { /* navegador sem armazenamento */ }
  if (salvo && DICIONARIOS[salvo]) return salvo;
  const nav = typeof navigator !== 'undefined' ? navigator : {};
  const preferido = (nav.languages && nav.languages[0]) || nav.language || 'en';
  return /^pt/i.test(preferido) ? 'pt-BR' : 'en';
}

/** Idioma atual: 'pt-BR' ou 'en'. */
export function idiomaAtual(){ return idioma; }

/** Texto da chave no idioma atual. Chave ausente cai para o português e depois para a própria chave. */
export function t(chave, vars){
  const texto = DICIONARIOS[idioma][chave] ?? ptBR[chave] ?? chave;
  if (!vars) return texto;
  return texto.replace(/\{(\w+)\}/g, (_, nome) => (vars[nome] !== undefined ? vars[nome] : ''));
}

/** Plural: usa 'base.one' quando n === 1 e 'base.other' nos demais casos. */
export function tn(base, n, vars){
  return t(base + (n === 1 ? '.one' : '.other'), { n, ...(vars || {}) });
}

/** Aplica os textos fixos do HTML (atributos data-i18n-*). */
export function aplicarTextosFixos(raiz = document){
  raiz.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
  raiz.querySelectorAll('[data-i18n-html]').forEach(el => { el.innerHTML = t(el.dataset.i18nHtml); });
  raiz.querySelectorAll('[data-i18n-aria-label]').forEach(el => { el.setAttribute('aria-label', t(el.dataset.i18nAriaLabel)); });
  raiz.querySelectorAll('[data-i18n-title]').forEach(el => { el.setAttribute('title', t(el.dataset.i18nTitle)); });
  raiz.querySelectorAll('[data-i18n-tooltip]').forEach(el => { el.setAttribute('data-tooltip', t(el.dataset.i18nTooltip)); });
  document.documentElement.lang = idioma;
  document.querySelectorAll('.langToggle').forEach(b => { b.textContent = '🌐 ' + t('lang.toggle'); });
}

/** Troca o idioma: salva a escolha, atualiza a tela fixa e avisa quem precisa redesenhar. */
export function definirIdioma(novo){
  if (!DICIONARIOS[novo] || novo === idioma) return;
  idioma = novo;
  try { localStorage.setItem(CHAVE_SALVA, novo); } catch (e) { /* ignora */ }
  aplicarTextosFixos();
  ouvintes.forEach(fn => fn(novo));
}

/** Registra uma função chamada sempre que o idioma muda (para redesenhar o que é gerado por JS). */
export function aoMudarIdioma(fn){ ouvintes.push(fn); }
