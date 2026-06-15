// PAW-T9 positive-path smoke (AP-T12 / AP-T13): verifies the three NEW
// category seeds (sport / exhibitions / pet-sitter) actually surface in the
// match engine with non-zero, meaningful scores, and that the seed
// accepts_* fields differentiate behavior across plausible dog profiles.
//
// Inline-mirrors the engine logic (same as smoke-match-engine.mjs) so it
// runs with plain node and stays in lockstep with the seed source.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');
const legacy = readFileSync(resolve(root, 'src/lib/marketplace/legacy.ts'), 'utf8');

const arrStart = legacy.indexOf('const defaultProviders');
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
const providers = eval(legacy.slice(arrOpen, arrEnd + 1));

const BASE_SCORE = 50;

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
function isAnxious(p) { return (p.sensitivities || []).includes('touch') || p.main_problem === 'anxiety'; }
function isAggressive(p) { return (p.dog_behavior || []).includes('aggressive'); }
function cityEq(a, b) { return !!a && !!b && a.trim().toLowerCase() === b.trim().toLowerCase(); }

function matchProviders(profile, categorySlug, providers) {
  return providers
    .filter(p => p.categoryId === categorySlug && p.isPublished)
    .map(p => {
      const reasons = [], warnings = [];
      let score = BASE_SCORE, disq = false;
      if (isAggressive(profile) && p.accepts_aggression === false) { warnings.push('agg-disq'); disq = true; }
      if (profile.neutered_spayed === false && p.accepts_unneutered === false) { warnings.push('unneut-disq'); disq = true; }
      if (Array.isArray(p.avoids_dog_types) && p.avoids_dog_types.length > 0) warnings.push('avoids-flag');
      if (isAggressive(profile) && p.accepts_aggression === undefined) warnings.push('agg-soft');
      if (disq) return { provider_id: p.id, name: p.name, score: 0, reasons, warnings };
      if (profile.size && Array.isArray(p.accepts_dog_sizes) && p.accepts_dog_sizes.includes(profile.size)) { score += 15; reasons.push('size'); }
      if (profile.energy_level && Array.isArray(p.accepts_energy_levels) && p.accepts_energy_levels.includes(profile.energy_level)) { score += 10; reasons.push('energy'); }
      if (p.accepts_anxious_dogs && isAnxious(profile)) { score += 10; reasons.push('anxious'); }
      if (p.accepts_puppies && isPuppyAge(profile.age)) { score += 10; reasons.push('puppy'); }
      if (p.isVerified) { score += 5; reasons.push('verified'); }
      if (p.isFeatured) { score += 3; reasons.push('featured'); }
      if (p.isRecommendedInCity && cityEq(profile.city, p.city)) { score += 5; reasons.push('city'); }
      if (score > 100) score = 100;
      return { provider_id: p.id, name: p.name, score, reasons, warnings };
    })
    .sort((a, b) => b.score - a.score);
}

console.log(`\nLoaded ${providers.length} providers from seed.`);
const byCat = {};
for (const p of providers) byCat[p.categoryId] = (byCat[p.categoryId] || 0) + 1;
console.log('Category coverage:', byCat);

// ── Fixtures ──
const sportyDog = { id: 'd-sport', dogName: 'אקלא', size: 'large', age: '3 שנים', energy_level: 'high', dog_behavior: ['friendly'], neutered_spayed: true };
const showDog   = { id: 'd-show',  dogName: 'בלה',  size: 'medium', age: '4 שנים', energy_level: 'medium', dog_behavior: ['friendly'], neutered_spayed: true };
const anxiousLittle = { id: 'd-sit', dogName: 'מילי', size: 'small', age: '8 שנים', energy_level: 'low', sensitivities: ['touch'], main_problem: 'anxiety', dog_behavior: ['friendly'], neutered_spayed: true, city: 'רמת גן' };
const aggressiveShow = { id: 'd-agg', dogName: 'רוקי', size: 'large', age: '5 שנים', energy_level: 'medium', dog_behavior: ['aggressive'], neutered_spayed: true };
const unneuteredShow = { id: 'd-unn', dogName: 'מקס', size: 'medium', age: '3 שנים', energy_level: 'medium', dog_behavior: ['friendly'], neutered_spayed: false };

function show(label, profile, cat) {
  console.log(`\n── ${label} ──`);
  const rs = matchProviders(profile, cat, providers);
  if (rs.length === 0) { console.log('  (no candidates)'); return rs; }
  for (const r of rs) {
    console.log(`  ${r.name.padEnd(34)} score=${String(r.score).padStart(3)} reasons=[${r.reasons.join(',')}] warnings=[${r.warnings.join(',')}]`);
  }
  return rs;
}

const r_sport = show('Sporty large dog → sport', sportyDog, 'sport');
const r_show  = show('Show-medium dog → exhibitions', showDog, 'exhibitions');
const r_sit   = show('Anxious small dog → pet-sitter', anxiousLittle, 'pet-sitter');
const r_agg   = show('Aggressive dog → exhibitions (expect disq)', aggressiveShow, 'exhibitions');
const r_unn   = show('Unneutered dog → exhibitions (expect disq)', unneuteredShow, 'exhibitions');

// ── Assertions ──
let failures = 0;
function assert(cond, msg) { if (!cond) { console.error(`FAIL: ${msg}`); failures++; } else { console.log(`OK:   ${msg}`); } }

console.log('\n── Assertions ──');

// Category coverage
assert(byCat['sport'] >= 1, 'sport category has at least 1 published seed');
assert(byCat['exhibitions'] >= 1, 'exhibitions category has at least 1 published seed');
assert(byCat['pet-sitter'] >= 1, 'pet-sitter category has at least 1 published seed');

// Positive-path: each new category returns a non-disqualified match for the matching dog
assert(r_sport.length >= 1 && r_sport[0].score > BASE_SCORE, 'sport surfaces a non-disqualified match for a sporty dog');
assert(r_show.length >= 1 && r_show[0].score > BASE_SCORE, 'exhibitions surfaces a non-disqualified match for a show-eligible dog');
assert(r_sit.length >= 1 && r_sit[0].score > BASE_SCORE, 'pet-sitter surfaces a non-disqualified match for an anxious small dog');

// Sport accepts puppies, but not aggression — verify the seed reflects that
const sport0 = r_sport[0];
assert(sport0.reasons.includes('size'), 'sport top match boosts on size for large sporty dog');
assert(sport0.reasons.includes('energy'), 'sport top match boosts on energy for high-energy dog');

// Pet-sitter: anxious + size boosts should both fire for our small anxious dog
const sit0 = r_sit[0];
assert(sit0.reasons.includes('size'), 'pet-sitter top match boosts on size for small dog');
assert(sit0.reasons.includes('anxious'), 'pet-sitter top match boosts on anxious for anxious dog');

// Exhibitions: aggressive dog must be disqualified (score=0)
assert(r_agg.length >= 1 && r_agg[0].score === 0, 'exhibitions disqualifies aggressive dog');
assert(r_unn.length >= 1 && r_unn[0].score === 0, 'exhibitions disqualifies unneutered dog');

console.log(`\n${failures === 0 ? 'ALL NEW-CAT ASSERTIONS PASSED' : `${failures} NEW-CAT ASSERTION(S) FAILED`}`);
process.exit(failures === 0 ? 0 : 1);
