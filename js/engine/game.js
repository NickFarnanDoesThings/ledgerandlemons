// Game engine: state, ledger, spawning, progression. No DOM code here.
import { ACCOUNTS, TYPES, TEMPORARY, article } from '../data/accounts.js';
import { CHAPTERS } from '../data/chapters/index.js';
import { dr, cr, money } from '../data/helpers.js';

const SAVE_KEY = 'ledger-lemons-v1';

// Tuning knobs.
export const CONFIG = {
  inboxCap: 8,         // max waiting transactions
  baseInterval: 8,     // seconds between new transactions at rate 1
  mastery: 3,          // first-try corrects needed to master a transaction type
  starsFirstTry: 3,
  starsFixed: 1,
  automateCost: (chapterIndex) => 6 + chapterIndex * 4,
};

// ---- Registries built from chapter content ----
export const TEMPLATES = {}, SORTS = {}, UPGRADES = {};
CHAPTERS.forEach((ch, i) => {
  ch.transactions.forEach((t) => (TEMPLATES[t.id] = { ...t, chapter: i, mastery: t.mastery ?? ch.mastery ?? CONFIG.mastery }));
  ch.sorts.forEach((s) => (SORTS[s.id] = { ...s, chapter: i }));
  ch.upgrades.forEach((u) => (UPGRADES[u.id] = { ...u, chapter: i }));
});

// ---- Events ----
const listeners = {};
export const on = (e, fn) => (listeners[e] ||= []).push(fn);
export const emit = (e, d) => (listeners[e] || []).forEach((fn) => fn(d));

// ---- State ----
const fresh = () => ({
  chapter: -1, bal: {}, journal: [], jn: 0, inbox: [], mastery: {}, automated: {}, upgrades: {},
  sortsDone: {}, closes: 0, hideTimer: false, stars: 0, mult: { size: 1, rate: 1 }, period: 1, spawnIn: 5, nextId: 1, seen: {},
});
export const S = (() => {
  try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); if (s) return { ...fresh(), ...s }; } catch {}
  return fresh();
})();
export const save = () => localStorage.setItem(SAVE_KEY, JSON.stringify(S));
export const resetGame = () => { localStorage.removeItem(SAVE_KEY); location.reload(); };
export let paused = false;
export const setPaused = (p) => (paused = p);

// ---- Ledger ----
const signed = (l) => (l.s === 'dr' ? l.v : -l.v);
export const rawBal = (id) => S.bal[id] || 0; // debit-positive
export const balance = (id) => (TYPES[ACCOUNTS[id].type].normal === 'dr' ? rawBal(id) : -rawBal(id));

export function equation() {
  let A = 0, L = 0, E = 0;
  for (const id in S.bal) {
    const t = ACCOUNTS[id].type, b = balance(id);
    if (t === 'asset') A += b; else if (t === 'contra') A -= b;
    else if (t === 'liability') L += b;
    else if (t === 'equity' || t === 'revenue') E += b; else E -= b; // expenses & draws reduce equity
  }
  return { A, L, E };
}
export function incomeStatement() {
  let rev = 0, exp = 0;
  for (const id in S.bal) { const t = ACCOUNTS[id].type; if (t === 'revenue') rev += balance(id); if (t === 'expense') exp += balance(id); }
  return { rev, exp, net: rev - exp, draws: balance('draw') };
}
export function trialBalance() {
  return Object.keys(S.bal).filter((id) => S.bal[id]).sort((a, b) => ACCOUNTS[a].no - ACCOUNTS[b].no)
    .map((id) => ({ id, dr: Math.max(0, S.bal[id]), cr: Math.max(0, -S.bal[id]) }));
}

export function post(lines, memo) {
  for (const l of lines) S.bal[l.a] = rawBal(l.a) + signed(l);
  S.journal.unshift({ n: ++S.jn, period: S.period, memo, lines });
  S.journal.length = Math.min(S.journal.length, 150);
  emit('posted', lines);
}

export const unlockedAccounts = () => CHAPTERS.slice(0, S.chapter + 1).flatMap((c) => c.accounts);

// ---- Making transactions ----
const rand = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const ctx = { rand, pick: (arr) => arr[rand(0, arr.length - 1)], sale: (a, b) => Math.max(1, Math.round(rand(a, b) * S.mult.size)), bal: balance };

function checkBalanced(lines, src) {
  const d = lines.reduce((s, l) => s + signed(l), 0);
  if (d !== 0) console.error(`[content bug] ${src} is unbalanced by ${d}`, lines);
}
const cashDelta = (lines) => lines.filter((l) => l.a === 'cash').reduce((s, l) => s + signed(l), 0);
// Cash after every pending outflow in the inbox is recorded. Keeps cash from going negative.
const projectedCash = () => balance('cash') + S.inbox.reduce((s, i) => s + Math.min(0, cashDelta(i.lines || [])), 0);
const affordable = (lines) => { const d = cashDelta(lines); return d >= 0 || projectedCash() + d >= 0; };

// A template either has make/why, or `variants: [{ name?, icon?, weight?, make, why }]`
// (different scenarios that all count toward the same mastery).
function makeEntry(tpl) {
  const vi = tpl.variants ? tpl.variants.indexOf(pickWeighted(tpl.variants)) : -1;
  const v = vi >= 0 ? tpl.variants[vi] : tpl;
  const r = v.make(ctx);
  if (!r) return null;
  checkBalanced(r.lines, tpl.id);
  if (!affordable(r.lines)) return null; // can't afford right now
  return { id: S.nextId++, kind: 'entry', tpl: tpl.id, seenKey: vi >= 0 ? `${tpl.id}#${vi}` : tpl.id, title: v.name || tpl.name, icon: v.icon || tpl.icon, text: r.text, lines: r.lines, why: v.why };
}
export const isNewItem = (it) => it.tpl && !S.seen[it.seenKey || it.tpl];

function pickWeighted(pool) {
  let n = Math.random() * pool.reduce((s, t) => s + (t.weight || 1), 0);
  return pool.find((t) => (n -= t.weight || 1) < 0) || pool[0];
}

const waitingEntries = () => S.inbox.filter((i) => i.kind === 'entry' && !i.upgrade).length;
export const inboxFull = () => waitingEntries() >= CONFIG.inboxCap;
export const interval = () => CONFIG.baseInterval / S.mult.rate;

// Each tick: one automated transaction posts itself AND one manual one arrives,
// so automation never takes a turn away from the work you still need to practice.
function spawn() {
  const pool = Object.values(TEMPLATES).filter((t) => !t.once && t.chapter <= S.chapter);
  const autoPool = pool.filter((t) => S.automated[t.id]);
  const manualPool = pool.filter((t) => !S.automated[t.id]);
  let any = false;
  const it = autoPool.length && tryMake(autoPool);
  if (it) { post(it.lines, `Auto: ${it.title}`); emit('auto', it); any = true; }
  if (manualPool.length && !inboxFull()) {
    // Types you haven't mastered yet show up 3× as often.
    const m = tryMake(manualPool.map((t) => ((S.mastery[t.id] || 0) < t.mastery ? { ...t, weight: (t.weight || 1) * 3 } : t)));
    if (m) { S.inbox.push(m); any = true; }
  }
  if (any) changed();
}
function tryMake(pool) {
  for (let tries = 0; tries < 8; tries++) { const it = makeEntry(pickWeighted(pool)); if (it) return it; }
  return null;
}

export function tick(dt) {
  if (S.chapter < 0 || paused) return;
  S.spawnIn -= dt;
  if (S.spawnIn <= 0) { S.spawnIn = interval(); spawn(); }
}

// ---- Completing work ----
let readyNotified = false;
function changed() {
  save();
  emit('change');
  if (!readyNotified && chapterComplete()) { readyNotified = true; emit('chapterReady', S.chapter); }
}

export function completeEntry(item, firstTry) {
  post(item.lines, item.title);
  const stars = firstTry ? CONFIG.starsFirstTry : CONFIG.starsFixed;
  S.stars += stars;
  const t = TEMPLATES[item.tpl];
  if (t && !t.once && firstTry) S.mastery[t.id] = (S.mastery[t.id] || 0) + 1;
  if (item.tpl) S.seen[item.seenKey || item.tpl] = true;
  if (item.upgrade) applyUpgrade(item.upgrade);
  removeItem(item);
  return stars;
}
export function completeSort(item, stars) {
  if (item.sort) S.sortsDone[item.sort] = true;
  S.stars += stars;
  removeItem(item);
}
export function removeItem(item) { S.inbox = S.inbox.filter((i) => i.id !== item.id); changed(); }

// ---- Chapters ----
export function chapterGoals(i = S.chapter) {
  const ch = CHAPTERS[i], goals = [];
  if (!ch) return goals;
  ch.sorts.forEach((s) => goals.push({ label: s.title, done: !!S.sortsDone[s.id] }));
  ch.transactions.filter((t) => !t.once && !t.optional).forEach((t) => { // optional = bonus variety, not a chapter goal
    const need = TEMPLATES[t.id].mastery, have = Math.min(S.mastery[t.id] || 0, need);
    goals.push({ label: `Master: ${t.name}`, icon: t.icon, have, need, done: have >= need, tpl: t.id });
  });
  if (ch.closeRequired) goals.push({ label: 'Complete a month-end close', done: S.closes >= ch.closeRequired });
  return goals;
}
export const chapterComplete = () => S.chapter >= 0 && chapterGoals().every((g) => g.done);

export function startChapter(i) {
  S.chapter = i;
  readyNotified = false;
  const ch = CHAPTERS[i], front = [];
  for (const id of ch.start || []) {
    if (id === '@close') front.push(closeItem());
    else { const it = makeEntry(TEMPLATES[id]); if (it) front.push(it); }
  }
  ch.sorts.forEach((s) => front.push({ id: S.nextId++, kind: 'sort', sort: s.id, title: s.title, icon: 'layout-grid', text: s.prompt }));
  S.inbox = [...front, ...S.inbox];
  changed();
  emit('lesson', i);
}

// ---- Automation ----
export const automateCost = (id) => CONFIG.automateCost(TEMPLATES[id].chapter);
export const canAutomate = (id) => !S.automated[id] && (S.mastery[id] || 0) >= TEMPLATES[id].mastery;
export function automate(id) {
  const c = automateCost(id);
  if (!canAutomate(id) || S.stars < c) return;
  S.stars -= c;
  S.automated[id] = true;
  for (const it of S.inbox.filter((i) => i.tpl === id && !i.upgrade)) post(it.lines, `Auto: ${it.title}`);
  S.inbox = S.inbox.filter((i) => i.tpl !== id || i.upgrade);
  changed();
}

// ---- Upgrades ----
const UPGRADE_WHY = 'Equipment is an asset you will use for a long time, so it goes on the Balance Sheet (debit Equipment) rather than being expensed right away. Cash goes down → credit Cash.';
function upgradeEntry(u) {
  return u.make ? u.make(u.cost) : { text: `You buy ${article(u.name)} ${u.name} for ${money(u.cost)} cash.`, lines: [dr('equipment', u.cost), cr('cash', u.cost)] };
}
export function upgradeStatus(id) {
  const u = UPGRADES[id];
  if (S.upgrades[id]) return 'owned';
  if (u.chapter > S.chapter) return 'locked';
  if (S.inbox.some((i) => i.upgrade === id)) return 'pending';
  return affordable(upgradeEntry(u).lines) ? 'buy' : 'poor';
}
export function buyUpgrade(id) {
  if (upgradeStatus(id) !== 'buy') return null;
  const u = UPGRADES[id], r = upgradeEntry(u);
  checkBalanced(r.lines, `upgrade ${id}`);
  const it = { id: S.nextId++, kind: 'entry', upgrade: id, title: `Buy: ${u.name}`, icon: u.icon, text: r.text, lines: r.lines, why: u.why || UPGRADE_WHY };
  S.inbox.unshift(it);
  changed();
  return it;
}
function applyUpgrade(id) {
  const u = UPGRADES[id];
  S.upgrades[id] = true;
  S.mult.size += u.effect.size || 0;
  S.mult.rate += u.effect.rate || 0;
  emit('upgraded', u);
}

// ---- Month-end close ----
const closeItem = () => ({ id: S.nextId++, kind: 'close', title: `Close Month ${S.period}`, icon: 'book-check', text: 'Check the trial balance, sort temporary vs. permanent accounts, then post the closing entry.' });
export const canClose = () => S.chapter >= CHAPTERS.findIndex((c) => c.closeRequired) && !S.inbox.some((i) => i.kind === 'close');
export function requestClose() { if (!canClose()) return null; const it = closeItem(); S.inbox.unshift(it); changed(); return it; }

export function closingLines() {
  const lines = [];
  let sum = 0;
  for (const id of Object.keys(S.bal)) {
    const b = S.bal[id];
    if (!b || !TEMPORARY.includes(ACCOUNTS[id].type)) continue;
    lines.push(b > 0 ? cr(id, b) : dr(id, -b));
    sum += b;
  }
  if (sum > 0) lines.push(dr('capital', sum)); else if (sum < 0) lines.push(cr('capital', -sum));
  return lines;
}
export function completeClose(item, stars) {
  post(closingLines(), `Closing entry: Month ${S.period}`);
  S.closes++;
  S.period++;
  S.stars += stars;
  removeItem(item);
}
