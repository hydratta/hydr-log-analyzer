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
export async function parseLog(file, fileName = file.name){
  const text = await file.text();
  const parser = detectGame(text, fileName);
  if (!parser) throw new Error('Formato não reconhecido. Use um log .xml do rFactor 1 (com <rFactorXML> e <RaceResults>).');
  return parser.parse(text, fileName);
}
