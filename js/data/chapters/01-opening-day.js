import { dr, cr, money as $ } from '../helpers.js';

export default {
  id: 'ch1',
  title: 'Opening Day',
  icon: 'citrus',
  business: 'Lemonade Stand',
  accounts: ['cash', 'equipment', 'capital', 'sales', 'supplies'],
  lesson: [
    `You're opening a lemonade stand, and <b>you</b> are its accountant. Every event that changes the business's money or stuff is a <b>transaction</b>, and each one gets written down as a <b>journal entry</b>.`,
    `<b>The Accounting Equation</b> always holds:<br><span class="eq">Assets = Liabilities + Equity</span><b>Assets</b> are what the business owns (Cash, Equipment). <b>Liabilities</b> are what it owes. <b>Equity</b> is the owner's share (what's left over).`,
    `<b>Debits and Credits</b> are just <b>Left</b> and <b>Right</b>. Every entry has at least one debit and one credit, and <b>total debits must equal total credits</b>. That's "double-entry" bookkeeping, and it keeps the equation balanced.`,
    `Which side makes an account go <b>up</b>? Remember <b>DEA / LER</b>:<br><span class="eq"><b>D</b>ividends/Draws, <b>E</b>xpenses, <b>A</b>ssets → go up with a <b>Debit</b><br><b>L</b>iabilities, <b>E</b>quity, <b>R</b>evenue → go up with a <b>Credit</b></span>`,
    `<b>How to play:</b> transactions pile up in your Inbox. Open one, drag accounts (or click their Dr/Cr buttons) into the Debit and Credit columns, then hit <b>Check</b>. Mistakes are fine: you'll see why and get to fix it. Get each type right on the first try a few times to <b>master</b> it, then spend Know-how to <b>automate</b> it, the way a FileMaker script would.`,
  ],
  start: ['owner_invest'],
  sorts: [
    {
      id: 'classify1',
      title: 'What kind of account is it?',
      prompt: 'Sort each item into its account type.',
      buckets: [
        { id: 'asset', label: 'Asset' }, { id: 'liability', label: 'Liability' },
        { id: 'equity', label: 'Equity' }, { id: 'revenue', label: 'Revenue' }, { id: 'expense', label: 'Expense' },
      ],
      items: [
        { label: 'Cash in the register', bucket: 'asset', why: 'Cash is something the business owns, so it is an asset.' },
        { label: 'Money from selling lemonade', bucket: 'revenue', why: 'Money earned from selling to customers is revenue.' },
        { label: 'The $500 of savings you put in', bucket: 'equity', why: "The owner's investment is equity: the owner's claim on the business." },
        { label: 'Lemons and cups used up', bucket: 'expense', why: 'Things used up to earn revenue are expenses.' },
        { label: 'Folding table', bucket: 'asset', why: 'You own the table and will use it for a long time, so it is an asset (Equipment).' },
        { label: 'Money owed to the lemon supplier', bucket: 'liability', why: 'Anything you owe someone else is a liability.' },
        { label: 'Rent for the park spot', bucket: 'expense', why: 'Rent is a cost of running the business: an expense.' },
        { label: 'A loan from your aunt (to the business)', bucket: 'liability', why: 'A loan has to be paid back, so it is a liability.' },
      ],
    },
  ],
  transactions: [
    {
      id: 'owner_invest', name: 'Owner investment', icon: 'piggy-bank', once: true,
      make: () => {
        const v = 500;
        return { text: `You put ${$(v)} of your own savings into the business to get it started.`, lines: [dr('cash', v), cr('capital', v)] };
      },
      why: "The business's Cash (an asset) goes up: debit. The owner's stake, Owner's Capital (equity), also goes up: credit. Assets and equity both rise by the same amount, so the equation stays balanced.",
    },
    {
      id: 'cash_sale', name: 'Cash sale', icon: 'cup-soda', weight: 8,
      variants: [
        {
          weight: 6,
          make: (g) => {
            // One entry per rush or day, like a register's daily sales summary. Cups are $3.
            const cups = g.sale(12, 30), v = cups * 3;
            const text = g.pick([
              `Saturday morning rush: ${cups} cups at $3 each, ${$(v)} in cash.`,
              `A slow Tuesday afternoon: ${cups} cups sold, ${$(v)} in the cash box.`,
              `The soccer game lets out and the crowd buys ${cups} cups: ${$(v)} cash.`,
              `End of the day: you count ${$(v)} in the cash box from ${cups} cups sold.`,
              `A neighbor buys ${cups} cups for their yard-sale crowd and pays ${$(v)} cash.`,
            ]);
            return { text, lines: [dr('cash', v), cr('sales', v)] };
          },
          why: 'Cash (asset) goes up → debit Cash. You earned it by selling, so Sales Revenue goes up → credit Sales Revenue.',
        },
        {
          name: 'Customer refund', icon: 'undo-2', weight: 1,
          make: (g) => {
            const v = 3 * g.rand(1, 3);
            return { text: g.pick([`A customer says their lemonade was warm. You refund their ${$(v)} in cash.`, `You charged a customer twice by mistake and hand back ${$(v)} cash.`]), lines: [dr('sales', v), cr('cash', v)] };
          },
          why: 'A refund undoes a sale. Sales Revenue goes DOWN, and revenue decreases with a debit → debit Sales Revenue. Cash goes down → credit Cash. (Bigger businesses use a separate "Sales Returns" account so they can see how much they refund.)',
        },
      ],
    },
    {
      id: 'buy_supplies', name: 'Buy supplies', icon: 'shopping-cart', weight: 2,
      variants: [
        {
          weight: 4,
          make: (g) => {
            const v = g.sale(20, 60);
            const what = g.pick(['lemons and sugar', 'a case of 500 paper cups', 'napkins and straws', 'bags of ice', 'lemons, sugar and cups']);
            return { text: `You buy ${$(v)} of ${what} at the warehouse store with cash. They'll be used up this week.`, lines: [dr('supplies', v), cr('cash', v)] };
          },
          why: 'Supplies that get used up quickly are an expense. Expenses go up with a debit → debit Supplies Expense. Cash (asset) goes down → credit Cash.',
        },
        {
          name: 'Supplies or equipment?', icon: 'hammer', weight: 2,
          make: (g) => {
            const [what, lo, hi] = g.pick([['a heavy-duty juicer that should last for years', 110, 160], ['a sturdy insulated drink dispenser', 50, 80], ['a metal cash box', 30, 45], ['a big patio umbrella for shade', 60, 120]]);
            const v = g.rand(lo, hi);
            return { text: `You pay ${$(v)} cash for ${what}.`, lines: [dr('equipment', v), cr('cash', v)] };
          },
          why: "It will last for years, so it's an asset (Equipment), not an expense → debit Equipment. Cash goes down → credit Cash. Rule of thumb: used up soon → expense. Lasts beyond this year → asset.",
        },
        {
          name: 'Returned supplies', icon: 'rotate-ccw', weight: 1,
          make: (g) => {
            const v = g.rand(8, 15);
            return { text: `You return ${$(v)} of unopened cups to the store and get cash back.`, lines: [dr('cash', v), cr('supplies', v)] };
          },
          why: 'Cash comes back in → debit Cash. You are undoing part of an earlier expense, and expenses decrease with a credit → credit Supplies Expense.',
        },
      ],
    },
    {
      // Bonus variety: shows up now and then, but isn't required to finish the chapter.
      id: 'owner_extra', name: 'Owner contribution', icon: 'hand-coins', weight: 1, optional: true,
      variants: [
        {
          make: (g) => { const v = 50 * g.rand(2, 6); return { text: `Business is fun! You put another ${$(v)} of your savings into the stand.`, lines: [dr('cash', v), cr('capital', v)] }; },
          why: "Cash goes up → debit Cash. The owner's stake grows → credit Owner's Capital. Owner money going in is never revenue: you didn't earn it from customers.",
        },
        {
          name: 'Owner contributes equipment', icon: 'snowflake',
          make: (g) => { const v = g.rand(40, 80); return { text: `You bring your own cooler from home (worth ${$(v)}) to use at the stand from now on.`, lines: [dr('equipment', v), cr('capital', v)] }; },
          why: "No cash moved, but the business now owns a cooler → debit Equipment. You contributed it, so your stake grows → credit Owner's Capital.",
        },
      ],
    },
  ],
  upgrades: [
    { id: 'pitcher', name: 'Commercial Juicer', icon: 'citrus', cost: 400, effect: { size: 0.3 }, desc: 'Fresh-squeezed sells faster. +30% sale size.' },
    { id: 'table', name: 'Canopy & Banner', icon: 'signpost', cost: 600, effect: { rate: 0.3 }, desc: 'Shade and a sign people can see. +30% customers.' },
  ],
};
