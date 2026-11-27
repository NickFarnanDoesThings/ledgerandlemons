# Ledger & Lemons

An idle-style browser game for learning accounting. You run a growing business and record every transaction it makes.

## Run it

Plain HTML + JavaScript modules, with no build step. Modules need a local server (opening the file directly won't work):

```bash
python3 serve.py
```

Then open http://localhost:5173. To deploy, upload the folder to any static host (e.g. Vercel).

## How it plays

- **Inbox**: transactions arrive over time (a "tick" every few seconds).
- **Workbench**: drag accounts (or click Dr / Cr) into the Debit and Credit columns, then Check. Wrong answers explain why and let you fix them.
- **Mastery**: getting a transaction type right on the first try N times masters it. Master everything in a chapter (plus its sorting games) to unlock the next one.
- **Automation**: spend Know-how to automate a mastered type. It records itself from then on (that's the idle part).
- **Shop**: upgrades grow the business. Buying one means recording its purchase entry.
- **Ledger**: T-accounts, the trial balance, and (from chapter 8) month-end close.

Progress saves to localStorage. ↺ in the top bar resets it.

## Project layout

```
js/data/accounts.js         chart of accounts + account types
js/data/chapters/*.js       ALL learning content: one file per chapter
js/data/chapters/index.js   chapter order
js/data/helpers.js          dr(), cr(), money()
js/engine/game.js           state, ledger, spawning, progression (no DOM)
js/ui/workbench.js          entry builder, sorting game, month-end close
js/ui/panels.js             top bar, equation bar, inbox, side tabs, lesson modal
js/ui/dom.js                tiny DOM/effects helpers + drag and drop
js/ui/icons.js              Lucide icons used by the game, via icon('name')
css/style.css
```

## Adding content

**New account**: add it to `ACCOUNTS` in `js/data/accounts.js`, then list its id in some chapter's `accounts`.

**New transaction type**: add to a chapter's `transactions`:

```js
{
  id: 'refund', name: 'Customer refund', icon: 'undo-2', weight: 1,   // weight = how often it appears
  make: (g) => {                                                // g.rand(a,b), g.sale(a,b) (scales with upgrades), g.bal('ar')
    const v = g.sale(5, 15);
    return { text: `You refund a customer ${money(v)}.`, lines: [dr('sales', v), cr('cash', v)] };  // return null to skip
  },
  why: 'Shown after answering: explain the debit and the credit.',
}
```

Add `once: true` for a one-time transaction and put its id in the chapter's `start` list. Unbalanced entries log a `[content bug]` error in the console.

**New sorting game**: add to a chapter's `sorts`: `{ id, title, prompt, buckets: [{id,label}], items: [{label, bucket, why}] }`.

**New chapter**: copy a chapter file, then add it to `chapters/index.js`. Fields: `id, title, icon, business, accounts, lesson[] (HTML), start[], sorts[], transactions[], upgrades[]`, plus optional `mastery` and `closeRequired`.

**Icons**: `icon` fields are [Lucide](https://lucide.dev/icons/) names. Only icons listed in `js/ui/icons.js` render (unknown names show a plain circle). To add one, copy the inner markup of its SVG from lucide.dev into that file.

**Tuning**: `CONFIG` at the top of `js/engine/game.js` (inbox size, speed, mastery count, Know-how rewards, automation cost).

## Ideas for later

Typing amounts yourself (e.g. calculating net pay), corporations (stock / retained earnings / dividends), periodic inventory & FIFO/LIFO, a statement-builder mini-game, and a "find the posting error" mode.
