/* ═══════════════════════════════════════════════════════════════════
   TESTES AUTOMÁTICOS DAS FUNÇÕES PURAS (core/, utils/format.js)
   Rodar: npm test   (ou: node --test tests/core.test.js)
   Não precisa de navegador: estas funções não usam DOM.
   ═══════════════════════════════════════════════════════════════════ */

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { eventKey, isEmptyLog, sortLogsByEvent } from '../js/core/events.js';
import { parseLapSeconds, computeConsistency, computeStints, computePitStops } from '../js/core/statistics.js';
import { fmtLapTime } from '../js/utils/format.js';

/* ── helpers de dados de teste ───────────────────────────────── */

const volta = (num, time, extra = {}) => ({
  num, time, s1: null, s2: null, s3: null, et: null, pos: 1, pit: false, fuel: null, control: 'player', ...extra
});

const log = (fileName, trackEvent, timeString, laps = null) => ({
  fileName,
  meta: { trackEvent, timeString, trackVenue: 'Venue', trackCourse: 'Pista' },
  sessions: laps === null ? [] : [{ drivers: [{ laps, lapsCount: laps.length }], incidents: [], chat: [], penalties: [], scores: [] }]
});

/* ── eventos ─────────────────────────────────────────────────── */

test('eventKey usa TrackEvent e cai para pista quando não existe', () => {
  assert.equal(eventKey({ meta: { trackEvent: 'Rnd 08 - Sentul' } }), 'Rnd 08 - Sentul');
  assert.equal(eventKey({ meta: { trackVenue: 'Lola', trackCourse: 'Monza' } }), 'Lola · Monza');
  assert.equal(eventKey({ meta: {} }), 'Sem evento');
  assert.equal(eventKey({}), 'Sem evento');
});

test('sortLogsByEvent agrupa por evento na ordem de aparição e ordena por data dentro do evento', () => {
  const logs = [
    log('b-tarde.xml', 'Rnd 09 - Donington', '2026/10/30 19:36:34'),
    log('a-manha.xml', 'Rnd 08 - Sentul', '2026/10/23 20:32:08'),
    log('a-cedo.xml', 'Rnd 08 - Sentul', '2026/10/23 20:17:38'),
    log('c.xml', 'Rnd 09 - Donington', '2026/10/30 18:00:00'),
  ];
  const ordem = sortLogsByEvent(logs).map(l => l.fileName);
  assert.deepEqual(ordem, ['a-cedo.xml', 'a-manha.xml', 'c.xml', 'b-tarde.xml']);
});

test('sortLogsByEvent não altera o array original', () => {
  const logs = [log('x', 'B', '2026/01/02 10:00:00'), log('y', 'A', '2026/01/01 10:00:00')];
  const copia = logs.slice();
  sortLogsByEvent(logs);
  assert.deepEqual(logs, copia);
});

test('isEmptyLog: sessões sem voltas são vazias; log com erro não é vazio', () => {
  assert.equal(isEmptyLog(log('vazio', 'E', '2026/01/01 10:00:00', [])), true);
  assert.equal(isEmptyLog(log('cheio', 'E', '2026/01/01 10:00:00', [volta(1, 90)])), false);
  assert.equal(isEmptyLog({ fileName: 'quebrado', error: 'falhou', sessions: [] }), false);
});

/* ── voltas e estatísticas ───────────────────────────────────── */

test('parseLapSeconds: número válido, e null para ausente, zero, negativo ou volta da IA', () => {
  assert.equal(parseLapSeconds(volta(1, 91.25)), 91.25);
  assert.equal(parseLapSeconds(volta(1, null)), null);
  assert.equal(parseLapSeconds(volta(1, 0)), null);
  assert.equal(parseLapSeconds(volta(1, -3)), null);
  assert.equal(parseLapSeconds(volta(1, 90, { control: 'ai' })), null);
  assert.equal(parseLapSeconds(volta(1, 90, { control: 'mixed' })), null);
});

test('computeConsistency retorna null com poucas voltas e percentual entre 0 e 100 com voltas suficientes', () => {
  const d = { laps: [volta(1, 95), volta(2, 90), volta(3, 91), volta(4, 92)] };
  assert.equal(computeConsistency({ laps: [volta(2, 90)] }), null);
  const c = computeConsistency(d);
  assert.ok(c.pct >= 0 && c.pct <= 100);
});

test('computeStints e computePitStops usam pit booleano para separar stints', () => {
  const d = { laps: [
    volta(1, 95), volta(2, 90), volta(3, 120, { pit: true }), volta(4, 91), volta(5, 90)
  ] };
  const stints = computeStints(d);
  assert.equal(stints.length, 2);
  assert.equal(stints[0].toLap, 3);
  assert.equal(stints[1].fromLap, 4);
  const pits = computePitStops(d);
  assert.equal(pits.length, 1);
  assert.equal(pits[0].lap, 3);
  assert.ok(pits[0].lost > 0);
});

/* ── formatação ──────────────────────────────────────────────── */

test('fmtLapTime formata número, e devolve "-" para null ou valor inválido', () => {
  assert.equal(fmtLapTime(null), '-');
  assert.equal(fmtLapTime(undefined), '-');
  assert.equal(fmtLapTime(NaN), '-');
  assert.equal(fmtLapTime(-1), '-');
  assert.equal(fmtLapTime(91.25), '1:31.250');
  assert.equal(fmtLapTime(45.5), '45.500');
});
