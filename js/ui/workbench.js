// The center panel: journal-entry builder, sorting game, and month-end close.
import { ACCOUNTS, TYPES, TEMPORARY, SIDE, article } from '../data/accounts.js';
import { money } from '../data/helpers.js';
import * as G from '../engine/game.js';
import { h, $, mount, floatText, toast } from './dom.js';
import { icon } from './icons.js';

let cur = null; // the item open on the bench, plus its working state
const root = () => $('#workbench');

export function openItem(item) {
  if (!item) { cur = null; return render(); }
  if (item.kind === 'entry') cur = { item, placed: [], mistakes: 0, shown: false, feedback: [], hint: false };
  else if (item.kind === 'sort') cur = { item, sort: makeSortState(G.SORTS[item.sort], (stars) => { G.completeSort(item, stars); }) };
  else if (item.kind === 'close') cur = { item, step: 'tb' };
  render();
}
export const currentId = () => cur?.item.id;
export function syncWithInbox() {
  // If the open item vanished (e.g. automated) and isn't finished, clear the bench.
  if (cur && !cur.done && !cur.sort?.done && !G.S.inbox.some((i) => i.id === cur.item.id)) cur = null, render();
}
const openNext = () => openItem(G.S.inbox.find((i) => i.kind !== 'close') || G.S.inbox[0]);

export function render() {
  const el = root();
  if (!cur) return mount(el, emptyView());
  if (cur.item.kind === 'entry') mount(el, entryView());
  else if (cur.item.kind === 'sort') mount(el, header(cur.item), sortView(cur.sort));
  else mount(el, closeView());
}

function emptyView() {
  const n = G.S.inbox.length;
  return h('div', { class: 'empty' },
    h('div', { class: 'big' }, icon(n ? 'inbox' : 'coffee')),
    h('h2', {}, n ? 'Pick something from your Inbox' : 'All caught up!'),
    h('p', {}, n ? 'Click a card on the left to start recording it.' : 'New transactions will arrive as customers come in. Check the Shop and Goals tabs while you wait.'),
    n ? h('button', { class: 'btn primary', onclick: openNext }, 'Open next →') : null);
}
const header = (item) => h('div', { class: 'txcard' }, h('div', { class: 'txicon' }, icon(item.icon)), h('div', {}, h('h2', {}, item.title), h('p', {}, item.text)));

// ================= Journal entry =================
const key = (l) => l.a + '|' + l.s;

function place(a, s) {
  if (cur.done || cur.placed.some((p) => p.a === a && p.s === s)) return;
  cur.placed.push({ a, s, st: null });
  render();
}
function unplace(i) { if (cur.done) return; cur.placed.splice(i, 1); render(); }

function explainWrong(p, expected) {
  const acc = ACCOUNTS[p.a], t = TYPES[acc.type];
  const e = expected.find((l) => l.a === p.a);
  if (e) {
    const up = e.s === t.normal;
    return `<b>${acc.name}</b> belongs on the <b>${SIDE[e.s]}</b> side. It's ${article(t.label)} ${t.label} account, which increases with a ${SIDE[t.normal]}. Here it <b>${up ? 'goes up' : 'goes down'}</b>, so it's a ${SIDE[e.s]}.`;
  }
  return `<b>${acc.name}</b> isn't part of this transaction. Ask yourself: did ${acc.name} actually change? (${acc.desc})`;
}
function hintMissing(l) {
  const t = TYPES[ACCOUNTS[l.a].type];
  return `Still missing on the <b>${SIDE[l.s]}</b> side: ${article(t.label)} <b>${t.label}</b> account that ${l.s === t.normal ? 'increases' : 'decreases'}.`;
}

function check() {
  const exp = cur.item.lines, expKeys = new Set(exp.map(key));
  const fb = [];
  for (const p of cur.placed) {
    p.st = expKeys.has(key(p)) ? 'ok' : 'bad';
    if (p.st === 'bad') fb.push(explainWrong(p, exp));
  }
  const placedKeys = new Set(cur.placed.map(key));
  for (const l of exp) if (!placedKeys.has(key(l)) && !cur.placed.some((p) => p.a === l.a)) fb.push(hintMissing(l));
  if (!cur.placed.length) fb.splice(0, fb.length, 'Drag accounts into the Debit and Credit columns first (or use the Dr / Cr buttons on each account).');
  if (fb.length) { cur.mistakes++; cur.feedback = fb; return render(); }
  succeed();
}
function showAnswer() {
  cur.shown = true;
  cur.placed = cur.item.lines.map((l) => ({ a: l.a, s: l.s, st: 'ok' }));
  cur.feedback = [];
  render();
  root().querySelector('.why')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}
function confirmShown() { succeed(); }

function succeed() {
  const firstTry = cur.mistakes === 0 && !cur.shown;
  cur.placed.forEach((p) => (p.st = 'ok'));
  cur.done = true;
  cur.stars = G.completeEntry(cur.item, firstTry);
  cur.firstTry = firstTry;
  render();
  floatText(root().querySelector('.check-row'), [`+${cur.stars} `, icon('star', 'star')], 'star');
}

function lineAmount(p) {
  const l = cur.item.lines.find((x) => x.a === p.a && x.s === p.s);
  return p.st === 'ok' && l ? money(l.v) : '';
}

function dropZone(side) {
  const lines = cur.placed.map((p, i) => ({ p, i })).filter(({ p }) => p.s === side);
  const zone = h('div', {
    class: 'jcol', 'data-side': side,
  },
  h('div', { class: 'jcol-head' }, SIDE[side], h('small', {}, side === 'dr' ? ' (left)' : ' (right)')),
  lines.map(({ p, i }) => {
    const acc = ACCOUNTS[p.a];
    return h('div', { class: `jline ${p.st || ''}` },
      h('span', { class: 'jname' }, acc.name), h('span', { class: 'jamt' }, lineAmount(p)),
      cur.done ? null : h('button', { class: 'x', title: 'Remove', onclick: () => unplace(i) }, '×'));
  }),
  lines.length ? null : h('div', { class: 'jplaceholder' }, 'Drop an account here'));
  return zone;
}

function palette() {
  const ids = G.unlockedAccounts();
  const groups = {};
  for (const id of ids) (groups[ACCOUNTS[id].type] ||= []).push(id);
  return h('div', { class: 'palette' }, Object.keys(TYPES).filter((t) => groups[t]).map((t) =>
    h('div', { class: 'pgroup' },
      h('div', { class: 'pgroup-head', style: `color:${TYPES[t].color}` }, `${TYPES[t].label}`, h('small', {}, ` ↑ ${SIDE[TYPES[t].normal]}`)),
      groups[t].sort((a, b) => ACCOUNTS[a].no - ACCOUNTS[b].no).map((id) => {
        const acc = ACCOUNTS[id];
        return h('div', {
          class: 'chip', title: `${acc.no} · ${acc.desc}`,
          drag: { to: '.jcol', drop: (zone) => place(id, zone.dataset.side) },
        }, h('span', { class: 'chipname' }, acc.name),
        h('span', { class: 'chipbtns' },
          h('button', { onclick: () => place(id, 'dr'), title: 'Debit' }, 'Dr'),
          h('button', { onclick: () => place(id, 'cr'), title: 'Credit' }, 'Cr')));
      }))));
}

function entryView() {
  const { item } = cur;
  const isNew = item.tpl && !G.S.seen[item.tpl] && !cur.done;
  const t = G.TEMPLATES[item.tpl];
  const hintText = () => {
    const types = [...new Set(item.lines.map((l) => TYPES[ACCOUNTS[l.a].type].label))];
    return `This touches ${item.lines.length} lines and these account types: <b>${types.join(', ')}</b>. For each one, ask: did it go up or down?`;
  };
  const total = (s) => item.lines.filter((l) => l.s === s).reduce((a, l) => a + l.v, 0);
  return h('div', { class: 'entry' },
    h('div', { class: 'txcard' }, h('div', { class: 'txicon' }, icon(item.icon)),
      h('div', {}, h('h2', {}, item.title, isNew ? h('span', { class: 'badge new' }, 'NEW') : null,
        G.S.automated[item.tpl] ? h('span', { class: 'badge' }, icon('bot')) : null),
      h('p', {}, item.text))),
    h('div', { class: 'journal' }, dropZone('dr'), dropZone('cr')),
    cur.done ? h('div', { class: 'balanced' }, `Debits ${money(total('dr'))} = Credits ${money(total('cr'))}  `, icon('scale'), ' Balanced') : null,
    h('div', { class: 'check-row' },
      cur.done
        ? h('button', { class: 'btn primary', onclick: openNext }, G.S.inbox.length ? 'Next transaction →' : 'Done')
        : cur.shown
          ? h('button', { class: 'btn primary', onclick: confirmShown }, 'Got it, post it')
          : [h('button', { class: 'btn primary', onclick: check }, 'Check'),
             h('button', { class: 'btn', onclick: () => { cur.placed = []; cur.feedback = []; render(); } }, 'Clear'),
             h('button', { class: 'btn ghost', onclick: () => { cur.hint = true; render(); } }, icon('lightbulb'), ' Hint'),
             cur.mistakes ? h('button', { class: 'btn ghost', onclick: showAnswer }, 'Show me the answer') : null]),
    cur.hint && !cur.done ? h('div', { class: 'hint', html: hintText() }) : null,
    cur.feedback.length ? h('div', { class: 'feedback bad' }, h('b', {}, 'Not quite. Here is what to fix:'), h('ul', {}, cur.feedback.map((f) => h('li', { html: f })))) : null,
    cur.done || cur.shown ? h('div', { class: `feedback good why` },
      cur.done ? h('div', { class: 'win' }, icon('circle-check'), cur.firstTry ? [` Perfect, first try! +${cur.stars} `, icon('star', 'star')] : [` Posted! +${cur.stars} `, icon('star', 'star'), ' (first-try answers count toward mastery)']) : h('b', {}, 'Here is the correct entry:'),
      h('p', { html: `<b>Why:</b> ${item.why}` }),
      t && !t.once && cur.done ? h('div', { class: 'mastery-line' }, `Mastery: ${Math.min(G.S.mastery[t.id] || 0, t.mastery)} / ${t.mastery}`, (G.S.mastery[t.id] || 0) >= t.mastery && !G.S.automated[t.id] ? '  · Ready to automate in Goals' : '') : null) : null,
    cur.done ? null : palette());
}

// ================= Sorting game =================
function makeSortState(def, onDone) {
  return { def, onDone, placed: {}, selected: null, misses: new Set(), msg: null, done: false };
}
function trySort(st, idx, bucket) {
  const it = st.def.items[idx];
  const b = st.def.buckets.find((x) => x.id === bucket);
  if (it.bucket === bucket) { st.placed[idx] = bucket; st.msg = { ok: true, text: `<b>${it.label}</b> → ${b.label}. ${it.why}` }; }
  else { st.misses.add(idx); const right = st.def.buckets.find((x) => x.id === it.bucket); st.msg = { ok: false, text: `Not ${b.label}. <b>${it.label}</b> goes in <b>${right.label}</b>: ${it.why} Drop it there to continue.` }; }
  st.selected = null;
  if (Object.keys(st.placed).length === st.def.items.length) {
    st.done = true;
    st.stars = Math.max(1, st.def.items.length - st.misses.size);
    st.onDone(st.stars);
  }
  render();
}
function sortView(st) {
  const { def } = st;
  const itemChip = (it, i) => h('div', {
    class: `schip ${st.selected === i ? 'sel' : ''} ${st.misses.has(i) && st.placed[i] == null ? 'missed' : ''}`,
    onclick: () => { st.selected = st.selected === i ? null : i; render(); },
    drag: { to: '.bucket', drop: (bucket) => trySort(st, i, bucket.dataset.bucket) },
  }, it.label);
  const pool = def.items.map((it, i) => (st.placed[i] == null ? itemChip(it, i) : null)).filter(Boolean);
  return h('div', { class: 'sort' },
    h('p', { class: 'prompt' }, def.prompt, st.done ? '' : ' Drag each card into a bin, or click a card and then a bin.'),
    st.done ? null : h('div', { class: 'spool' }, pool),
    h('div', { class: 'buckets', style: `grid-template-columns:repeat(${def.buckets.length},1fr)` }, def.buckets.map((b) => {
      const el = h('div', {
        class: `bucket ${st.selected != null ? 'armed' : ''}`, 'data-bucket': b.id,
        onclick: () => st.selected != null && trySort(st, st.selected, b.id),
      }, h('div', { class: 'bucket-head' }, b.label),
      def.items.map((it, i) => (st.placed[i] === b.id ? h('div', { class: `schip placed ${st.misses.has(i) ? 'was-missed' : ''}` }, it.label) : null)));
      return el;
    })),
    st.msg ? h('div', { class: `feedback ${st.msg.ok ? 'good' : 'bad'}`, html: st.msg.text }) : null,
    st.done && !st.noFinish ? h('div', { class: 'feedback good' }, h('div', { class: 'win' }, icon('party-popper'), ` Sorted! +${st.stars} `, icon('star', 'star')),
      h('button', { class: 'btn primary', onclick: openNext }, G.S.inbox.length ? 'Next →' : 'Done')) : null);
}

// ================= Month-end close =================
function closeView() {
  const tb = G.trialBalance();
  const tdr = tb.reduce((s, r) => s + r.dr, 0), tcr = tb.reduce((s, r) => s + r.cr, 0);
  const parts = [header(cur.item), h('div', { class: 'steps' }, ['1. Trial Balance', '2. Temporary vs Permanent', '3. Close'].map((s, i) =>
    h('span', { class: ['tb', 'sort', 'post'].indexOf(cur.step) >= i ? 'on' : '' }, s)))];

  if (cur.step === 'tb') {
    parts.push(h('p', {}, 'A trial balance lists every account with its debit or credit balance. If the totals match, the ledger is in balance.'),
      tbTable(tb, tdr, tcr),
      h('div', { class: `feedback ${tdr === tcr ? 'good' : 'bad'}` }, tdr === tcr ? [icon('scale'), ` Debits (${money(tdr)}) = Credits (${money(tcr)}). The books balance, because every entry you posted balanced.`] : 'Out of balance!'),
      h('button', { class: 'btn primary', onclick: () => {
        const items = tb.filter((r) => r.id !== 'capital').map((r) => {
          const acc = ACCOUNTS[r.id], t = TYPES[acc.type], temp = TEMPORARY.includes(acc.type);
          return { label: acc.name, bucket: temp ? 'temp' : 'perm', why: `${acc.name} is ${article(t.label)} ${t.label}: ${temp ? 'temporary. It measures this month only, so it resets to zero.' : 'permanent. Its balance carries into next month.'}` };
        });
        if (!items.length) { cur.step = 'post'; return render(); }
        cur.sort = makeSortState({ prompt: 'Which accounts get closed (reset to zero) at month-end?', buckets: [{ id: 'temp', label: 'Temporary (close it)' }, { id: 'perm', label: 'Permanent (carry forward)' }], items }, (stars) => { cur.sortStars = stars; cur.step = 'post'; });
        cur.sort.noFinish = true;
        cur.step = 'sort'; render();
      } }, 'Next: sort the accounts →'));
  } else if (cur.step === 'sort') {
    parts.push(sortView(cur.sort));
  } else {
    const is = G.incomeStatement(), lines = G.closingLines();
    parts.push(
      h('div', { class: 'statements' },
        h('div', { class: 'stmt' }, h('h3', {}, `Income Statement · Month ${G.S.period}`),
          row('Revenue', is.rev), row('− Expenses', is.exp), row('= Net Income', is.net, 'total')),
        h('div', { class: 'stmt' }, h('h3', {}, "Owner's Equity"),
          row('Beginning capital', G.balance('capital')), row('+ Net Income', is.net), row('− Draws', is.draws), row('= Ending capital', G.balance('capital') + is.net - is.draws, 'total'))),
      h('p', {}, 'The closing entry zeroes every temporary account and moves the net amount into Owner\'s Capital:'),
      h('div', { class: 'closing-lines' }, lines.map((l) => h('div', { class: `cl ${l.s}` }, h('span', {}, (l.s === 'cr' ? '      ' : '') + ACCOUNTS[l.a].name), h('span', {}, `${l.s === 'dr' ? 'Dr' : 'Cr'} ${money(l.v)}`)))),
      cur.done
        ? h('div', { class: 'feedback good' }, h('div', { class: 'win' }, icon('book-check'), ` Month closed! Welcome to Month ${G.S.period}. +${cur.stars} `, icon('star', 'star')), h('button', { class: 'btn primary', onclick: openNext }, 'Back to work →'))
        : h('button', { class: 'btn primary', onclick: () => {
          cur.stars = (cur.sortStars || 1) + 5; cur.done = true;
          G.completeClose(cur.item, cur.stars); toast([icon('book-check'), ' Books closed'], 'good'); render();
        } }, 'Post closing entry'));
  }
  return h('div', { class: 'close' }, parts);
}
const row = (label, v, cls = '') => h('div', { class: `srow ${cls}` }, h('span', {}, label), h('span', {}, money(v)));
function tbTable(tb, tdr, tcr) {
  return h('table', { class: 'tb' }, h('tr', {}, h('th', {}, 'Account'), h('th', {}, 'Debit'), h('th', {}, 'Credit')),
    tb.map((r) => h('tr', {}, h('td', {}, `${ACCOUNTS[r.id].no} ${ACCOUNTS[r.id].name}`), h('td', {}, r.dr ? money(r.dr) : ''), h('td', {}, r.cr ? money(r.cr) : ''))),
    h('tr', { class: 'total' }, h('td', {}, 'Totals'), h('td', {}, money(tdr)), h('td', {}, money(tcr))));
}
export { tbTable };
