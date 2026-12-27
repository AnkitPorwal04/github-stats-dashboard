import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { activityCard } from '../src/svg/cards.mjs';

const day = (date, contributionCount) => ({ date, contributionCount });

test('renders a safe static empty state', () => {
  const svg = activityCard({ days: [] });
  assert.match(svg, /No contribution calendar data available/);
  assert.match(svg, /aria-labelledby="activity-title activity-desc"/);
  assert.doesNotMatch(svg, /NaN|Infinity|<script|animation/);
});
test('zero counts are legitimate and missing dates are unavailable', () => {
  const svg = activityCard({ days: [day('2026-12-26', 0), day('2026-12-27', 0)] });
  assert.match(svg, /0 contributions over 2 available days/);
  assert.match(svg, /2026-12-27: 0 contributions/);
  assert.match(svg, /2026-12-25: unavailable/);
  assert.match(svg, /28 unavailable/);
  assert.doesNotMatch(svg, /NaN|Infinity/);
});
test('spike scales charts without invalid or negative geometry', () => {
  const svg = activityCard({ days: [day('2026-12-27', 123), day('2026-12-01', 4)] });
  assert.match(svg, /127 contributions over 2 available days/);
  assert.match(svg, /2026-12-27: 123 contributions/);
  assert.doesNotMatch(svg, /NaN|Infinity|height="-/);
});
test('last 30 calendar dates only, even when input is out of order', () => {
  const svg = activityCard({ days: [day('2026-12-27', 10), day('2026-11-27', 99), day('2026-11-28', 7), day('2026-02-30', 100), day('2026-12-26', -1)] });
  assert.match(svg, /17 contributions over 2 available days/);
  assert.match(svg, /2026-11-28: 7 contributions/);
  assert.doesNotMatch(svg, /2026-11-27|2026-02-30/);
});
test('real public calendar matches every date and aggregate', () => {
  const stats = JSON.parse(readFileSync(new URL('../docs/data/stats.json', import.meta.url), 'utf8'));
  const latest = stats.timeline.days.slice(-30);
  const svg = activityCard(stats.timeline);
  const total = latest.reduce((sum, d) => sum + d.contributionCount, 0);
  assert.ok(svg.includes(`${total} contributions over 30 available days`));
  for (const entry of latest) assert.ok(svg.includes(`<title>${entry.date}: ${entry.contributionCount} contributions</title>`));
  assert.equal((svg.match(/<title>\d{4}-\d{2}-\d{2}:/g) ?? []).length, 30);
  assert.doesNotMatch(svg, /NaN|Infinity|<script|animation/);
});
