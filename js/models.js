/* ═══════════════════════════════════════════════════════════════════
   MODELOS DE DADOS NORMALIZADOS (contrato entre parsers e o resto do app)
   Apenas documentação (JSDoc): nenhuma lógica aqui.
   Todo parser de jogo (rFactor 1, rFactor 2, AMS2...) deve devolver exatamente esta estrutura.
   Regras gerais:
   - números são number (ou null quando o log não tem o dado); nunca texto numérico;
   - flags são boolean (ou null quando o log não informa);
   - textos vazios no log viram string vazia, exceto onde o campo está marcado como null.
   ═══════════════════════════════════════════════════════════════════ */

/**
 * @typedef {Object} Log
 * @property {string} fileName
 * @property {string} game            - id do parser ('rfactor1', ...)
 * @property {LogMeta} meta
 * @property {Session[]} sessions
 * @property {string} [error]         - preenchido quando o arquivo não pôde ser interpretado
 */

/**
 * @typedef {Object} LogMeta
 * @property {string} serverName
 * @property {string} trackVenue
 * @property {string} trackCourse
 * @property {string} trackEvent
 * @property {string} timeString
 * @property {string} mod
 * @property {string} gameVersion
 * @property {string} vehiclesAllowed
 * @property {number|null} trackLength
 * @property {number|null} raceLaps
 * @property {boolean|null} fixedSetups
 * @property {boolean|null} fixedUpgrades
 * @property {number|null} mechFailRate
 * @property {number|null} damageMult
 * @property {number|null} fuelMult
 * @property {number|null} tireMult
 */

/**
 * @typedef {Object} Session
 * @property {string} tag              - ex.: 'Race', 'Practice1'
 * @property {string} label            - ex.: 'Race', 'Practice 1'
 * @property {Driver[]} drivers
 * @property {Incident[]} incidents
 * @property {ChatMessage[]} chat
 * @property {Penalty[]} penalties
 * @property {Score[]} scores
 * @property {number|null} raceStartEt
 * @property {number|null} minutes       - duração planejada em minutos
 * @property {number|null} lapsPlanned   - voltas planejadas (2147483647 = sem limite no rFactor)
 * @property {string} dateTime
 */

/**
 * @typedef {Object} Driver
 * @property {string} name
 * @property {number} position          - posição final (9999 = sem posição)
 * @property {number|null} gridPos
 * @property {string} carType
 * @property {string} carClass
 * @property {string} carNumber         - identificador do carro (texto, pode ter letras)
 * @property {string} team
 * @property {string} status
 * @property {string} dnfReason
 * @property {number|null} classPosition
 * @property {number|null} points       - pontos do log (quando existirem)
 * @property {number|null} bestLap      - segundos
 * @property {number|null} lapsCount
 * @property {number} pitstops
 * @property {Aids|null} aids
 * @property {Lap[]} laps
 * @property {boolean} isAI            - piloto controlado pela IA (isPlayer=0, sessões offline)
 * @property {number|null} finishTime  - tempo oficial de chegada (segundos), só em corridas terminadas
 * @property {number|null} lastLapEnd  - horário da sessão em que a última volta terminou (estimativa quando não há finishTime)
 */

/**
 * @typedef {Object} Lap
 * @property {number|null} num
 * @property {number|null} time   - segundos (null quando inválido ou ausente)
 * @property {number|null} s1
 * @property {number|null} s2
 * @property {number|null} s3
 * @property {number|null} et     - horário da sessão em que a volta começou (segundos)
 * @property {number|null} pos    - posição na volta
 * @property {boolean} pit        - volta com parada no box
 * @property {number|null} fuel   - fração 0..1 do tanque ou null
 * @property {'player'|'ai'|'mixed'|'unknown'} control - quem pilotou a volta; 'ai' e 'mixed' não contam para recordes
 */

/**
 * @typedef {Object} Aids
 * @property {number|null} tc
 * @property {number|null} abs
 * @property {boolean} stability
 * @property {boolean} autoShift
 * @property {boolean} clutch
 * @property {boolean} autoBlip
 * @property {boolean} autoLift
 * @property {boolean} opposite
 * @property {number|null} steering  - ajuda de direção (nível)
 * @property {number|null} braking   - ajuda de frenagem (nível)
 * @property {boolean} autoPit       - entrada automática nos boxes
 */

/**
 * @typedef {Object} Incident
 * @property {number} et
 * @property {string} raw
 * @property {string|null} driver
 * @property {string} targetLabel
 * @property {string} targetType
 * @property {number} severity    - 0..1
 * @property {boolean} isVehicle
 * @property {number|null} lap
 * @property {string|null} lapSource
 */

/**
 * @typedef {Object} ChatMessage
 * @property {number} et
 * @property {string} raw
 * @property {'chat'|'join'|'leave'} type
 */

/**
 * @typedef {Object} Penalty
 * @property {number} et
 * @property {string} raw
 * @property {string} driver
 * @property {string} action
 * @property {string} type
 * @property {number|null} durationSec
 * @property {number|null} durationLaps
 */

/**
 * @typedef {Object} Score
 * @property {number} et
 * @property {string} raw
 * @property {string} driver
 * @property {number|null} lap
 * @property {number} point
 * @property {number} t
 */

export {};
