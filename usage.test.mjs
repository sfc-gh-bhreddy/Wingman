import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateEvent, UsageInputError, toJson, pageUrl, shouldTrackPageView } from './lib/usage-validate.ts';
import { USAGE_EVENT_TYPES } from './lib/usage-types.ts';

const base = { eventType: 'page_view', sessionId: 'abc-123' };

test('a minimal page_view validates', () => {
  const e = validateEvent(base);
  assert.equal(e.eventType, 'page_view');
  assert.equal(e.sessionId, 'abc-123');
  assert.equal(e.path, null);
});

test('unknown event types are rejected', () => {
  assert.throws(() => validateEvent({ ...base, eventType: 'drop_table' }), UsageInputError);
  assert.throws(() => validateEvent({ ...base, eventType: '' }), UsageInputError);
  assert.throws(() => validateEvent({}), UsageInputError);
});

test('all declared event types are accepted', () => {
  for (const t of USAGE_EVENT_TYPES) {
    assert.equal(validateEvent({ ...base, eventType: t }).eventType, t);
  }
});

test('a missing session id is rejected', () => {
  assert.throws(() => validateEvent({ eventType: 'page_view' }), UsageInputError);
  assert.throws(() => validateEvent({ ...base, sessionId: '   ' }), UsageInputError);
});

test('long path and action are capped, not rejected', () => {
  const e = validateEvent({ ...base, path: '/x'.repeat(900), action: 'a'.repeat(500) });
  assert.equal(e.path.length, 512);
  assert.equal(e.action.length, 128);
});

test('an unparseable client timestamp becomes null rather than failing', () => {
  assert.equal(validateEvent({ ...base, clientTs: 'not-a-date' }).clientTs, null);
  assert.equal(validateEvent({ ...base, clientTs: '2026-11-19T10:00:00.000Z' }).clientTs, '2026-11-19T10:00:00.000Z');
});

test('details and filters are serialised; junk becomes null', () => {
  assert.equal(validateEvent({ ...base, details: { rows: 5 } }).details, '{"rows":5}');
  assert.equal(validateEvent({ ...base, details: 'nope' }).details, null);
  assert.equal(validateEvent({ ...base, details: {} }).details, null);
  assert.equal(validateEvent({ ...base, filters: { region: 'ALL' } }).filters, '{"region":"ALL"}');
});

test('oversized and circular payloads are dropped, not thrown', () => {
  assert.equal(toJson({ big: 'x'.repeat(5000) }), null);
  const circular = {};
  circular.self = circular;
  assert.equal(toJson(circular), null);
});

test('page urls keep the query string', () => {
  assert.equal(pageUrl('/uncovered', ''), '/uncovered');
  assert.equal(pageUrl('/uncovered', 'district=NY'), '/uncovered?district=NY');
});

test('page views dedupe on an unchanged url but fire on a real navigation', () => {
  // Guards React strict-mode double-fire and filter re-renders.
  assert.equal(shouldTrackPageView(null, '/'), true);
  assert.equal(shouldTrackPageView('/', '/'), false);
  assert.equal(shouldTrackPageView('/', '/uncovered'), true);
  // A query change is a real navigation (district drill-downs).
  assert.equal(shouldTrackPageView('/uncovered', '/uncovered?district=NY'), true);
});
