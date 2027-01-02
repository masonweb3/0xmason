import assert from 'node:assert/strict';
import { test } from 'node:test';
import { brandIcon, cardImage, esimGuides, esimWall, marquee, offers, pillarGroups, saily } from '../src/lib/offers';

const BLOCKED_OFFER_SLUGS = new Set(['starryblu', 'bybit-eu', 'gate-card', 'mexc-card']);
const BLOCKED_MARQUEE_NAMES = new Set(['Starryblu', 'Bybit EU', 'Gate', 'MEXC']);
const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

test('homepage offers exclude retired or blacklisted cards and carry verified months', () => {
  assert.ok(offers.length >= 4);
  for (const offer of offers) {
    assert.equal(BLOCKED_OFFER_SLUGS.has(offer.slug), false, `blocked slug found: ${offer.slug}`);
    assert.match(offer.verifiedAt, MONTH_PATTERN);
    assert.ok(offer.name.trim().length > 0);
    assert.ok(offer.figure.trim().length > 0);
    assert.ok(offer.perk.trim().length > 0);
    if (offer.brand) assert.doesNotThrow(() => brandIcon(offer.brand!));
    if (offer.card) assert.doesNotThrow(() => cardImage(offer.card!));
  }
  for (const [name] of marquee) {
    assert.equal(BLOCKED_MARQUEE_NAMES.has(name), false, `blocked marquee brand found: ${name}`);
  }
});

test('eSIM quick-reference entries carry verified months, keep-alive facts and valid CDN icons', () => {
  assert.match(saily.verifiedAt, MONTH_PATTERN);
  assert.ok(saily.keepAlive.trim().length > 0);
  assert.doesNotThrow(() => brandIcon('saily'));
  for (const guide of esimGuides) {
    assert.match(guide.verifiedAt, MONTH_PATTERN);
    assert.ok(guide.keepAlive.trim().length > 0);
    for (const brand of guide.brands) assert.doesNotThrow(() => brandIcon(brand));
  }
  for (const column of esimWall) {
    for (const brand of column) assert.doesNotThrow(() => brandIcon(brand));
  }
  const pillarSlugs = pillarGroups.flatMap((g) => g.items.map((item) => item.slug));
  assert.ok(pillarSlugs.includes('crs-2-accounts'));
  assert.ok(pillarSlugs.includes('address-proof-2027'));
  const allCopy = [
    ...offers.flatMap((o) => [o.name, o.requirement, o.figure, o.figureNote, o.perk, o.statusBadge || '', o.statusNote || '']),
    saily.title, saily.note, saily.keepAlive,
    ...esimGuides.flatMap((g) => [g.title, g.note, g.keepAlive]),
    ...pillarGroups.flatMap((g) => [g.title, ...g.items.flatMap((i) => [i.title, i.note])]),
  ].join(' ');
  assert.doesNotMatch(allCopy, /[—–]/, 'Homepage offers and pillar copy must not contain em/en-dashes');
});
