// Smoke test for the match engine — runs against the seeded defaultProviders
// from legacy.ts. Use: `node scripts/smoke-match-engine.mjs` from the repo root.
//
// We can't import the TS file directly with bare node (it's compiled by Vite),
// so we re-implement the minimum surface needed: this is a behavioral check on
// the LOGIC, validating that real-seed data produces meaningful, discriminating
// scores. If you change the engine, re-run this and confirm:
//   - scores differ across providers (not all 50 / not all 100)
//   - hard-disqualified providers report score=0 with warning text
//   - reasons[] is non-empty on the top match

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');

// Load legacy.ts and pull out just the defaultProviders block. We need the
// seed data to feed the engine — parsing it from TS source keeps the test in
// lockstep with the real defaults.
const legacy = readFileSync(resolve(root, 'src/lib/marketplace/legacy.ts'), 'utf8');

// Quick-and-dirty: extract default providers by eval-ing the array literal.
// (Production-safe because this is a dev-time smoke script, not shipped code.)
const arrStart = legacy.indexOf('const defaultProviders');
// Skip past the TS type annotation `MarketplaceProvider[]` — its `[]` would otherwise
// be picked up as the array literal. Find the `=` first, then the next `[`.
const eqAt = legacy.indexOf('=', arrStart);
const arrOpen = legacy.indexOf('[', eqAt);
let depth = 0;
let arrEnd = -1;
for (let i = arrOpen; i < legacy.length; i++) {
  if (legacy[i] === '[') depth++;
  else if (legacy[i] === ']') {
    depth--;
    if (depth === 0) { arrEnd = i; break; }
  }
}
const arrLiteral = legacy.slice(arrOpen, arrEnd + 1);
// Strip TS-only type annotations (none in defaultProviders literal) and eval.
// eslint-disable-next-line no-eval
const providers = eval(arrLiteral);

// Inline the engine logic (mirrors matchEngine.ts) — keeps this file self-contained.
const BASE_SCORE = 50;
const MAX_RESULTS = 10;

function isPuppyAge(age) {
  if (!age) return false;
  const t = age.trim();
  if (t.includes('גור')) return true;
  const m = t.match(/(\d+(?:\.\d+)?)\s*(?:חודש|חודשים|months?|mo)/i);
  if (m && Number(m[1]) <= 12) return true;
  const y = t.match(/(\d+(?:\.\d+)?)/);
  if (y && !Number.isNaN(Number(y[1])) && Number(y[1]) <= 1) return true;
  return false;
}
function isAnxious(p) {
  return (p.sensitivities || []).includes('touch') || p.main_problem === 'anxiety';
}
function isAggressive(p) { return (p.dog_behavior || []).includes('aggressive'); }
function cityEq(a, b) {
  if (!a || !b) return false;
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

function matchProviders(profile, categorySlug, providers) {
  const candidates = providers.filter(p => p.categoryId === categorySlug && p.isPublished);
  const results = candidates.map(p => {
    const reasons = [], warnings = [];
    let score = BASE_SCORE, disq = false;
    if (isAggressive(profile) && p.accepts_aggression === false) {
      warnings.push('הספק לא מקבל כלבים תוקפניים'); disq = true;
    }
    if (profile.neutered_spayed === false && p.accepts_unneutered === false) {
      warnings.push('הספק לא מקבל כלבים לא מסורסים'); disq = true;
    }
    if (Array.isArray(p.avoids_dog_types) && p.avoids_dog_types.length > 0) {
      const txt = p.avoids_dog_types.filter(Boolean).join(', ');
      if (txt) warnings.push(`שים לב: ${txt}`);
    }
    if (isAggressive(profile) && p.accepts_aggression === undefined) {
      warnings.push('ודא עם הספק שמתאים לכלב ריאקטיבי');
    }
    if (disq) return { provider_id: p.id, score: 0, reasons, warnings };

    if (profile.size && Array.isArray(p.accepts_dog_sizes) && p.accepts_dog_sizes.includes(profile.size)) {
      score += 15; reasons.push('מתאים לגודל הכלב');
    }
    if (profile.energy_level && Array.isArray(p.accepts_energy_levels) && p.accepts_energy_levels.includes(profile.energy_level)) {
      score += 10; reasons.push('מתאים לרמת האנרגיה');
    }
    if (p.accepts_anxious_dogs && isAnxious(profile)) { score += 10; reasons.push('ניסיון עם כלבים חרדתיים'); }
    if (p.accepts_puppies && isPuppyAge(profile.age)) { score += 10; reasons.push('מוסמך לגורים'); }
    if (p.isVerified) { score += 5; reasons.push('ספק מאומת'); }
    if (p.isFeatured) { score += 3; }
    if (p.isRecommendedInCity && cityEq(profile.city, p.city)) { score += 5; reasons.push('מומלץ בעיר שלך'); }
    if (score > 100) score = 100;
    if (score < 0) score = 0;
    return { provider_id: p.id, score, reasons, warnings };
  });
  results.sort((a, b) => b.score - a.score);
  return results.slice(0, MAX_RESULTS);
}

// ── Fixture profiles ──
const sammyTrainee = {
  id: 'dog-1',
  dogName: 'סאמר',
  size: 'medium',
  age: '3 שנים',
  city: 'תל אביב',
  energy_level: 'high',
  dog_behavior: ['friendly'],
  sensitivities: [],
  neutered_spayed: true,
  notes: '',
};

const aggressiveDog = {
  id: 'dog-2',
  dogName: 'רקס',
  size: 'large',
  age: '4 שנים',
  city: 'רעננה',
  dog_behavior: ['aggressive'],
  neutered_spayed: true,
};

const puppy = {
  id: 'dog-3',
  dogName: 'לונה',
  size: 'small',
  age: 'גור',
  city: 'תל אביב',
  dog_behavior: ['friendly'],
  neutered_spayed: true,
};

// Augment seed providers with some realistic acceptance fields for a more
// meaningful smoke run. As of PAW-T9 the seeds carry their own acceptance
// fields, but this harness overrides them where it needs to test a specific
// engine branch (e.g. the "unknown stance" path requires accepts_aggression
// to be undefined on Dani, which is at odds with the seed value).
const augmented = providers.map(p => {
  if (p.id === '1') {
    // dani (training, tel aviv, verified+featured+recommended) — force
    // accepts_aggression to undefined so the "unknown stance" warning branch
    // can be asserted below regardless of what the seed sets.
    return {
      ...p,
      accepts_dog_sizes: ['small', 'medium', 'large'],
      accepts_energy_levels: ['medium', 'high'],
      accepts_puppies: true,
      accepts_anxious_dogs: true,
      accepts_aggression: undefined,
    };
  }
  if (p.id === '6') {
    // beit-hakelev (training, רעננה, verified)
    return { ...p, accepts_dog_sizes: ['small', 'medium'], accepts_aggression: false, accepts_puppies: true };
  }
  return p;
});

function report(label, profile, category) {
  console.log(`\n── ${label} (${profile.dogName}, ${category}) ──`);
  const results = matchProviders(profile, category, augmented);
  if (results.length === 0) { console.log('  no candidates'); return; }
  for (const r of results) {
    const p = augmented.find(x => x.id === r.provider_id);
    console.log(`  ${p.name.padEnd(28)} score=${String(r.score).padStart(3)} reasons=${r.reasons.length} warnings=${r.warnings.length}`);
    if (r.reasons.length) console.log(`    + ${r.reasons.join(', ')}`);
    if (r.warnings.length) console.log(`    ! ${r.warnings.join(' / ')}`);
  }
}

report('Friendly Tel Aviv dog wants training', sammyTrainee, 'training');
report('AGGRESSIVE dog wants training (expect disq on beit-hakelev)', aggressiveDog, 'training');
report('Puppy in Tel Aviv wants training', puppy, 'training');
report('Friendly dog wants boarding (no augmentation on boarding seeds)', sammyTrainee, 'boarding');

// ── Assertions ──
let failures = 0;
function assert(cond, msg) { if (!cond) { console.error(`FAIL: ${msg}`); failures++; } else { console.log(`OK:   ${msg}`); } }

console.log('\n── Assertions ──');
const r1 = matchProviders(sammyTrainee, 'training', augmented);
assert(r1.length >= 1, 'at least one training match for friendly dog');
assert(r1[0].score > 50, 'top friendly-dog match scores above base (50)');
assert(r1[0].reasons.length > 0, 'top match has at least one reason');
// dani is verified+featured+recommended+TLV, sammy is in TLV, size/energy match -> 50+15+10+5+3+5 = 88
assert(r1[0].score >= 80, 'top match (dani in TLV) scores ≥80 with all boosts hitting');

const r2 = matchProviders(aggressiveDog, 'training', augmented);
const beit = r2.find(r => augmented.find(p => p.id === r.provider_id)?.id === '6');
assert(beit && beit.score === 0, 'beit-hakelev (accepts_aggression=false) disqualified for aggressive dog');
assert(beit && beit.warnings.some(w => w.includes('תוקפניים')), 'beit-hakelev disq carries Hebrew aggression warning');
const dani2 = r2.find(r => augmented.find(p => p.id === r.provider_id)?.id === '1');
assert(dani2 && dani2.warnings.some(w => w.includes('ריאקטיבי')), 'dani (accepts_aggression undefined) gets soft reactive warning');

const r3 = matchProviders(puppy, 'training', augmented);
assert(r3.some(r => r.reasons.includes('מוסמך לגורים')), 'puppy match surfaces "מוסמך לגורים" reason');

// Score discrimination — scores must not all be identical (would mean engine is inert)
const distinctScores = new Set(r1.map(r => r.score));
assert(distinctScores.size >= 2 || r1.length === 1, `training results have ≥2 distinct scores (got ${[...distinctScores].join(',')})`);

console.log(`\n${failures === 0 ? 'ALL ASSERTIONS PASSED' : `${failures} ASSERTION(S) FAILED`}`);
process.exit(failures === 0 ? 0 : 1);
