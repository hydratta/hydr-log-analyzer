/* ═══════════════════════════════════════════════════════════════════
   PARSER DO rFactor 1 (adaptador)
   Expõe a interface comum { id, name, canParse, parse } para js/parsers/index.js.
   A lógica de leitura continua em js/parsers/rfactor1.js.
   ═══════════════════════════════════════════════════════════════════ */

import { parseLogXML } from '../rfactor1.js';
import { decodeRf1 } from './encoding.js';

export default {
  id: 'rfactor1',
  name: 'rFactor 1',
  canParse(text){
    return /<rFactorXML[\s>]/.test(text) && /<RaceResults[\s>]/.test(text);
  },
  decode(buffer){
    return decodeRf1(buffer);
  },
  parse(text, fileName){
    return parseLogXML(text, fileName);
  }
};
