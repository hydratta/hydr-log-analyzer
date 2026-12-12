/* ═══════════════════════════════════════════════════════════════════
   PARSER DO rFactor 1 (adaptador)
   Expõe a interface comum { id, name, canParse, parse } para js/parsers/index.js.
   A lógica de leitura continua em js/parsers/rfactor1.js.
   ═══════════════════════════════════════════════════════════════════ */

import { parseLogXML } from '../rfactor1.js';

export default {
  id: 'rfactor1',
  name: 'rFactor 1',
  canParse(text){
    return /<rFactorXML[\s>]/.test(text) && /<RaceResults[\s>]/.test(text);
  },
  parse(text, fileName){
    return parseLogXML(text, fileName);
  }
};
