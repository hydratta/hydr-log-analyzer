/* ═══════════════════════════════════════════════════════════════════
   rFactor 1: DECODIFICAÇÃO DOS LOGS
   Os logs declaram UTF-8, mas gravam acentos numa codificação própria de 2 bytes
   (ex.: "votação" = 76 6F 74 61 BE 87 BF 86 6F). A tabela abaixo foi montada a partir
   dos logs reais da liga (contexto de cada sequência). Sequências desconhecidas viram "�".
   ═══════════════════════════════════════════════════════════════════ */

const RF1_PAIRS = {
  'BE87': 'ç',   // "traçado", "votação"
  'BEA0': 'á',   // "está"
  'BEA1': 'í',   // "veículo"
  'BEAF': 'é',   // "+ 3 é 13" (inferido de 1 ocorrência)
  'BF86': 'ã',   // "votação", "não"
  'BF87': 'Ã',   // "NÃO"
  'BFA4': 'õ'    // "atualizações"
};

const hex2 = n => n.toString(16).toUpperCase().padStart(2, '0');

/** Decodifica bytes no formato legado do rFactor 1 (ASCII + pares BE/BF xx). */
function decodeLegacy(bytes){
  const out = [];
  for (let i = 0; i < bytes.length; i++){
    const b = bytes[i];
    if (b < 0x80){ out.push(String.fromCharCode(b)); continue; }
    if ((b === 0xBE || b === 0xBF) && i + 1 < bytes.length && bytes[i + 1] >= 0x80){
      out.push(RF1_PAIRS[hex2(b) + hex2(bytes[i + 1])] || '�');
      i++;
      continue;
    }
    out.push(String.fromCharCode(b)); // byte isolado: Latin-1
  }
  return out.join('');
}

/** Texto do log: UTF-8 válido é usado como está; senão, usa a decodificação legada. */
export function decodeRf1(buffer){
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(buffer);
  } catch (e) {
    return decodeLegacy(new Uint8Array(buffer));
  }
}
