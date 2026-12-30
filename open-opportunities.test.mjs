import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { mapOpenOpportunities, nearCloseOpportunities, windowCutoff } from './lib/open-opportunities.ts';

const raw = (id, over = {}) => ({
  OPPORTUNITY_ID: id, ACCOUNT_ID: `acct-${id}`, ACCOUNT_NAME: `Account ${id}`, REGION: 'CommAcqEast',
  STAGE_NAME: 'Negotiation', OPPORTUNITY_TYPE: 'New Business', CLOSE_DATE: '2026-12-31', ...over,
});
const today = new Date('2026-12-30T12:00:00Z');

test('mapping keeps one row per opportunity and blanks "None" text', () => {
  const rows = mapOpenOpportunities([raw('a', { LEAD_SE: 'None', USE_CASES: ' ' }), raw('a'), raw('b', { LEAD_SE: 'Pat' })]);
  assert.equal(rows.length, 2);
  assert.equal(rows[0].leadSe, null);
  assert.equal(rows[0].useCases, null);
  assert.equal(rows[1].leadSe, 'Pat');
});

test('window is a rolling cutoff from today, not hard-coded dates', () => {
  assert.equal(windowCutoff(today), '2027-01-29');
  assert.equal(windowCutoff(today, 5), '2027-01-04');
});

test('near-close keeps overdue and in-window New Business, drops later ones and no-date rows', () => {
  const opps = mapOpenOpportunities([
    raw('overdue', { CLOSE_DATE: '2026-12-01' }),
    raw('soon', { CLOSE_DATE: '2027-01-20' }),
    raw('later', { CLOSE_DATE: '2027-03-01' }),
    raw('nodate', { CLOSE_DATE: null }),
    raw('renewal', { OPPORTUNITY_TYPE: 'Renewal', CLOSE_DATE: '2027-01-10' }),
  ]);
  assert.deepEqual(nearCloseOpportunities(opps, today).map((o) => o.opportunityId), ['overdue', 'soon']);
  assert.deepEqual(nearCloseOpportunities(opps, today, true).map((o) => o.opportunityId), ['overdue', 'soon', 'renewal']);
});

test('open opportunities stay out of deal totals and exports', async () => {
  const types = await readFile(new URL('./lib/types.ts', import.meta.url), 'utf8');
  const csv = await readFile(new URL('./lib/csv.ts', import.meta.url), 'utf8');
  const agg = await readFile(new URL('./lib/aggregate.ts', import.meta.url), 'utf8');
  for (const src of [types, csv, agg]) assert.doesNotMatch(src, /OpenOpportunity|open-opportunities/);
  const data = await readFile(new URL('./lib/data.ts', import.meta.url), 'utf8');
  assert.match(data, /DT_AGG_WINGMATE/);
  assert.doesNotMatch(data.match(/export const DEALS_SQL = `[\s\S]*?`;/)[0], /V_WINGMAN_OPEN_OPPORTUNITIES/);
});
