/* ═══════════════════════════════════════════════════════════════════
   REGISTRO DE PARSERS DE JOGOS
   Cada jogo é um objeto { id, name, canParse(text, fileName), parse(text, fileName) }.
   Para suportar um novo jogo: criar js/parsers/<jogo>/index.js e registrá-lo em main.js.
   ═══════════════════════════════════════════════════════════════════ */

const parsers = [];

/** Registra um parser de jogo. A ordem de registro define a prioridade. */
export function register(parser){
  parsers.push(parser);
}

/** Devolve o primeiro parser registrado que reconhece o texto, ou null. */
export function detectGame(text, fileName){
  return parsers.find(p => p.canParse(text, fileName)) || null;
}

/**
 * Lê o arquivo, detecta o jogo e devolve o log normalizado (ver js/models.js).
 * Lança erro claro se nenhum parser reconhecer o arquivo.
 */
/**
 * Lê o arquivo, detecta o jogo e devolve o log normalizado.
 * A detecção usa uma leitura UTF-8 tolerante (as tags são ASCII). Se o parser tiver
 * decode(buffer), ele decide a codificação real do arquivo (ex.: rFactor 1 tem acentos
 * numa codificação própria); senão, o texto UTF-8 é usado.
 */
export async function parseLog(file, fileName = file.name){
  const buffer = await file.arrayBuffer();
  const probe = new TextDecoder('utf-8').decode(buffer);
  const parser = detectGame(probe, fileName);
  if (!parser) throw new Error('Formato não reconhecido. Use um log .xml do rFactor 1 (com <rFactorXML> e <RaceResults>).');
  const text = typeof parser.decode === 'function' ? parser.decode(buffer) : probe;
  return parser.parse(text, fileName);
}
