// Top bar, equation bar, inbox, and the side tabs.
import { ACCOUNTS, TYPES, SIDE } from '../data/accounts.js';
import { CHAPTERS } from '../data/chapters/index.js';
import { money } from '../data/helpers.js';
import * as G from '../engine/game.js';
import { h, $, mount, modal, confetti } from './dom.js';
import { icon } from './icons.js';
import * as WB from './workbench.js';

let tab = 'goals';

export function renderAll() {
  renderTop(); renderEquation(); renderInbox(); renderSide();
}

function renderTop() {
  const ch = CHAPTERS[Math.max(0, G.S.chapter)];
  const is = G.incomeStatement();
  mount($('#topbar'),
    h('div', { class: 'brand' }, icon('citrus'), ' Ledger & Lemons'),
    h('div', { class: 'biz' }, icon(ch.icon), ` ${ch.business}`, h('small', {}, ` · Month ${G.S.period}`)),
    h('div', { class: 'stats' },
      stat('Cash', money(G.balance('cash')), 'cash'),
      stat('Net income (this month)', money(is.net), is.net < 0 ? 'neg' : ''),
      stat('Know-how', [`${G.S.stars} `, icon('star', 'star')], 'stars')),
    h('button', { class: 'btn ghost small', onclick: confirmReset, title: 'Start over' }, icon('rotate-ccw')));
}
const stat = (label, val, id) => h('div', { class: `stat ${id}`, id: `stat-${id}` }, h('small', {}, label), h('b', {}, val));

function confirmReset() {
  modal((close) => [h('h2', {}, 'Start over?'), h('p', {}, 'This erases your progress and starts a brand-new business.'),
    h('div', { class: 'row' }, h('button', { class: 'btn danger', onclick: G.resetGame }, 'Yes, reset'), h('button', { class: 'btn', onclick: close }, 'Cancel'))]);
}

function renderEquation() {
  const { A, L, E } = G.equation();
  const tot = Math.max(1, Math.abs(A), Math.abs(L) + Math.abs(E));
  const pct = (v) => `${(Math.max(0, v) / tot) * 100}%`;
  mount($('#equation'),
    h('div', { class: 'eqside' }, h('div', { class: 'eqlabel' }, `Assets ${money(A)}`), h('div', { class: 'bar' }, h('i', { class: 'a', style: `width:${pct(A)}` }))),
    h('div', { class: 'eqsign' }, A === L + E ? '=' : '≠'),
    h('div', { class: 'eqside' }, h('div', { class: 'eqlabel' }, `Liabilities ${money(L)}  +  Equity ${money(E)}`),
      h('div', { class: 'bar' }, h('i', { class: 'l', style: `width:${pct(L)}` }), h('i', { class: 'e', style: `width:${pct(E)}` }))));
}

const shown = new Set();
function renderInbox() {
  queueMicrotask(() => G.S.inbox.forEach((i) => shown.add(i.id)));
  const items = G.S.inbox, n = items.filter((i) => i.kind === 'entry' && !i.upgrade).length;
  mount($('#inbox'),
    h('div', { class: 'panel-head' }, h('b', {}, icon('inbox'), ' Inbox'), h('span', {},
      h('button', { class: 'link', title: 'Show or hide the next-customer timer', onclick: () => { G.S.hideTimer = !G.S.hideTimer; G.save(); renderInbox(); } }, G.S.hideTimer ? 'show timer' : 'hide timer'),
      h('small', {}, `  ${n}/${G.CONFIG.inboxCap}`))),
    G.S.hideTimer || G.inboxFull() ? null : h('div', { class: 'spawnbar', title: 'Next transaction' }, h('i', { id: 'spawnfill' })),
    G.inboxFull() ? h('div', { class: 'note' }, 'Inbox full! Customers are waiting. Record some entries (or automate) to keep growing.') : null,
    G.S.chapter >= 0 && !items.length ? h('div', { class: 'note' }, 'Waiting for customers…') : null,
    items.map((it) => h('div', {
      class: `icard ${it.kind} ${shown.has(it.id) ? '' : 'fresh'} ${WB.currentId() === it.id ? 'active' : ''}`,
      onclick: () => { WB.openItem(it); renderInbox(); },
    }, h('span', { class: 'iicon' }, icon(it.icon)),
    h('div', {}, h('b', {}, it.title, it.tpl && !G.S.seen[it.tpl] ? h('span', { class: 'badge new' }, 'NEW') : null), h('small', {}, it.text)))));
}
export function updateSpawnBar() {
  const f = document.getElementById('spawnfill');
  if (f) f.style.width = `${100 - (Math.max(0, G.S.spawnIn) / G.interval()) * 100}%`;
}

// ---------- side tabs ----------
const TABS = { goals: ['target', 'Goals'], shop: ['shopping-bag', 'Shop'], ledger: ['book-open', 'Ledger'], journal: ['scroll-text', 'Journal'], guide: ['graduation-cap', 'Guide'] };
function renderSide() {
  const body = { goals: goalsTab, shop: shopTab, ledger: ledgerTab, journal: journalTab, guide: guideTab }[tab]();
  mount($('#side'),
    h('div', { class: 'tabs' }, Object.entries(TABS).map(([k, v]) => h('button', { class: tab === k ? 'on' : '', onclick: () => { tab = k; renderSide(); } }, icon(v[0]), ' ', v[1]))),
    h('div', { class: 'tabbody' }, body));
}
export const showTab = (t) => { tab = t; renderSide(); };

function goalsTab() {
  const i = G.S.chapter, ch = CHAPTERS[i];
  if (!ch) return null;
  const goals = G.chapterGoals(), next = CHAPTERS[i + 1];
  const automatable = Object.values(G.TEMPLATES).filter((t) => t.chapter <= i && !t.once);
  return [
    h('div', { class: 'chapter-head' }, h('small', {}, `Chapter ${i + 1} of ${CHAPTERS.length}`), h('h3', {}, icon(ch.icon), ` ${ch.title}`),
      h('button', { class: 'link', onclick: () => showLesson(i) }, 'Re-read lesson')),
    h('ul', { class: 'goals' }, goals.map((g) => h('li', { class: g.done ? 'done' : '' }, h('span', {}, g.done ? icon('circle-check', 'good') : icon('circle', 'dim')), h('span', {}, g.label),
      g.need ? h('span', { class: 'pips' }, Array.from({ length: g.need }, (_, k) => h('i', { class: k < g.have ? 'on' : '' }))) : null))),
    G.chapterComplete()
      ? (next ? h('button', { class: 'btn primary wide pulse', onclick: () => G.startChapter(i + 1) }, `Unlock Chapter ${i + 2}: `, icon(next.icon), ` ${next.title} →`)
        : h('div', { class: 'note good' }, icon('trophy'), " You've finished every chapter! Keep growing the business, automate everything, and close more months. New chapters can be added in js/data/chapters/."))
      : h('p', { class: 'muted' }, 'Mastery counts only first-try answers. Mistakes are fine: they still post, you just get fewer ', icon('star', 'star'), '.'),
    h('h4', {}, icon('bot'), ' Automation'),
    h('p', { class: 'muted' }, 'Mastered a transaction? Automate it, like writing a script in FileMaker. It records itself from then on.'),
    h('div', { class: 'autos' }, automatable.map((t) => {
      const have = G.S.mastery[t.id] || 0, cost = G.automateCost(t.id);
      return h('div', { class: 'auto' }, h('span', {}, icon(t.icon), ` ${t.name}`),
        G.S.automated[t.id] ? h('span', { class: 'tag good' }, 'Automated')
          : G.canAutomate(t.id) ? h('button', { class: 'btn small', disabled: G.S.stars < cost, onclick: () => G.automate(t.id) }, `Automate ${cost} `, icon('star', 'star'))
            : h('span', { class: 'tag' }, `${Math.min(have, t.mastery)}/${t.mastery} mastered`));
    })),
  ];
}

function shopTab() {
  const ups = Object.values(G.UPGRADES).filter((u) => u.chapter <= G.S.chapter + 1);
  return [
    h('p', { class: 'muted' }, `Customers: one every ~${G.interval().toFixed(1)}s · Sale size ×${G.S.mult.size.toFixed(1)}. To buy something, you record the purchase entry.`),
    ups.map((u) => {
      const st = G.upgradeStatus(u.id);
      return h('div', { class: `shopitem ${st}` }, h('div', { class: 'sicon' }, icon(u.icon)),
        h('div', {}, h('b', {}, u.name), h('small', {}, u.desc)),
        st === 'owned' ? h('span', { class: 'tag good' }, 'Owned')
          : st === 'locked' ? h('span', { class: 'tag' }, icon('lock'), ' Next chapter')
            : st === 'pending' ? h('span', { class: 'tag' }, 'Record it in Inbox')
              : h('button', { class: 'btn small', disabled: st === 'poor', onclick: () => { const it = G.buyUpgrade(u.id); if (it) { WB.openItem(it); renderInbox(); } } }, money(u.cost)));
    }),
  ];
}

function ledgerTab() {
  const ids = G.unlockedAccounts().sort((a, b) => ACCOUNTS[a].no - ACCOUNTS[b].no);
  const tb = G.trialBalance();
  return [
    h('p', { class: 'muted' }, 'Each account is a T: debits on the left, credits on the right. The balance sits on its normal side.'),
    h('div', { class: 'taccounts' }, ids.map((id) => {
      const acc = ACCOUNTS[id], raw = G.rawBal(id);
      return h('div', { class: 'tacct', id: `t-${id}`, title: acc.desc },
        h('div', { class: 'thead' }, acc.name),
        h('div', { class: 'tbody' }, h('span', {}, raw > 0 ? money(raw) : ''), h('span', {}, raw < 0 ? money(-raw) : '')));
    })),
    h('h4', {}, 'Trial Balance'),
    WB.tbTable(tb, tb.reduce((s, r) => s + r.dr, 0), tb.reduce((s, r) => s + r.cr, 0)),
    G.canClose() ? h('button', { class: 'btn primary wide', onclick: () => { const it = G.requestClose(); WB.openItem(it); renderInbox(); } }, icon('book-check'), ` Close Month ${G.S.period}`) : null,
  ];
}

function journalTab() {
  if (!G.S.journal.length) return h('p', { class: 'muted' }, 'No entries yet.');
  return G.S.journal.slice(0, 40).map((j) => h('div', { class: 'jentry' },
    h('div', { class: 'jhead' }, h('span', {}, `#${j.n} ${j.memo}`), h('small', {}, `M${j.period}`)),
    j.lines.map((l) => h('div', { class: `jl ${l.s}` }, h('span', {}, ACCOUNTS[l.a].name), h('span', {}, l.s === 'dr' ? money(l.v) : ''), h('span', {}, l.s === 'cr' ? money(l.v) : '')))));
}

function guideTab() {
  return [
    h('h4', {}, 'Lessons'),
    CHAPTERS.slice(0, G.S.chapter + 1).map((c, i) => h('button', { class: 'lessonbtn', onclick: () => showLesson(i) }, icon(c.icon), ` ${i + 1}. ${c.title}`)),
    h('h4', {}, 'Chart of Accounts'),
    h('table', { class: 'coa' }, h('tr', {}, h('th', {}, '#'), h('th', {}, 'Account'), h('th', {}, 'Type'), h('th', {}, '↑ with')),
      G.unlockedAccounts().sort((a, b) => ACCOUNTS[a].no - ACCOUNTS[b].no).map((id) => {
        const a = ACCOUNTS[id], t = TYPES[a.type];
        return h('tr', { title: a.desc }, h('td', {}, a.no), h('td', {}, a.name), h('td', { style: `color:${t.color}` }, t.label), h('td', {}, SIDE[t.normal]));
      })),
  ];
}

// ---------- lesson modal ----------
export function showLesson(i) {
  const ch = CHAPTERS[i];
  G.setPaused(true);
  modal((close) => [
    h('small', { class: 'muted' }, `Chapter ${i + 1}`), h('h2', {}, icon(ch.icon), ` ${ch.title}`),
    ch.lesson.map((p) => h('p', { html: p })),
    ch.accounts.length ? h('div', { class: 'newaccts' }, h('small', {}, 'New accounts unlocked: '),
      ch.accounts.map((id) => h('span', { class: 'chip mini' }, ACCOUNTS[id].name))) : null,
    h('button', { class: 'btn primary wide', onclick: close }, "Let's go →"),
  ], { onClose: () => { G.setPaused(false); WB.openItem(G.S.inbox[0]); renderAll(); } });
}

export function chapterReadyFx() { confetti(); showTab('goals'); }
