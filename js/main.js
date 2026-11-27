import * as G from './engine/game.js';
import { money } from './data/helpers.js';
import { h, $, modal, toast, floatText, confetti } from './ui/dom.js';
import * as P from './ui/panels.js';
import { icon } from './ui/icons.js';
import * as WB from './ui/workbench.js';

G.on('change', () => { P.renderAll(); WB.syncWithInbox(); });
G.on('lesson', (i) => P.showLesson(i));
G.on('chapterReady', () => { toast([icon('target'), ' Chapter complete! Unlock the next one in Goals.'], 'good'); P.chapterReadyFx(); });
G.on('upgraded', (u) => { toast([icon(u.icon), ` ${u.name} installed!`], 'good'); confetti({ particleCount: 60 }); });
G.on('auto', (it) => toast([icon('bot'), ` ${it.title} recorded automatically`]));
G.on('posted', (lines) => {
  const cash = lines.filter((l) => l.a === 'cash').reduce((s, l) => s + (l.s === 'dr' ? l.v : -l.v), 0);
  if (cash) requestAnimationFrame(() => floatText($('#stat-cash'), `${cash > 0 ? '+' : ''}${money(cash)}`, cash > 0 ? 'good' : 'bad'));
  requestAnimationFrame(() => lines.forEach((l) => document.getElementById(`t-${l.a}`)?.classList.add('flash')));
});

P.renderAll();
WB.render();

if (G.S.chapter < 0) {
  G.setPaused(true);
  modal((close) => [
    h('h2', {}, icon('citrus'), ' Ledger & Lemons'),
    h('p', {}, "You're starting a business from nothing, and you're also its bookkeeper. Every sale, bill, and purchase lands in your Inbox as a transaction to record."),
    h('p', {}, 'Record entries to grow your cash, buy upgrades, and unlock new chapters of accounting: from the basic equation all the way to adjusting entries, closing the books, and bank reconciliations.'),
    h('p', {}, "There's no losing. Wrong answers explain why and let you fix them."),
    h('button', { class: 'btn primary wide', onclick: () => { close(); G.startChapter(0); } }, 'Open for business →'),
  ]);
} else {
  WB.openItem(G.S.inbox[0]);
}

let last = performance.now();
setInterval(() => {
  const now = performance.now();
  G.tick((now - last) / 1000);
  last = now;
  P.updateSpawnBar();
}, 250);
