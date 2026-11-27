import { dr, cr, money as $ } from '../helpers.js';

export default {
  id: 'ch2',
  title: 'Paying the Bills',
  icon: 'house',
  business: 'Lemonade Kiosk',
  accounts: ['rent', 'utilities', 'draw'],
  lesson: [
    `You've moved into a small kiosk. That means <b>bills</b>: rent and utilities. These are <b>expenses</b>, the costs of running the business to earn revenue.`,
    `<span class="eq">Revenue − Expenses = Net Income</span>Net income is reported on the <b>Income Statement</b>, which covers a period of time (like a month).`,
    `When you, the owner, take money out for personal use, that's an <b>Owner's Draw</b>. It lowers equity, but it is <b>not an expense</b>, because it wasn't spent to earn revenue. Draws don't touch net income.`,
    `Watch the equation bar above the workbench. Expenses and draws both shrink Equity, and Cash shrinks by the same amount, so it stays balanced.`,
  ],
  sorts: [
    {
      id: 'dealer', title: 'Which side increases it?', prompt: 'Does a Debit or a Credit make this account go UP?',
      buckets: [{ id: 'dr', label: 'Debit increases' }, { id: 'cr', label: 'Credit increases' }],
      items: [
        { label: 'Cash', bucket: 'dr', why: 'Assets increase with debits.' },
        { label: 'Rent Expense', bucket: 'dr', why: 'Expenses increase with debits.' },
        { label: "Owner's Draw", bucket: 'dr', why: 'Draws (the D in DEA) increase with debits.' },
        { label: 'Sales Revenue', bucket: 'cr', why: 'Revenue increases with credits.' },
        { label: "Owner's Capital", bucket: 'cr', why: 'Equity increases with credits.' },
        { label: 'Accounts Payable', bucket: 'cr', why: 'Liabilities increase with credits.' },
        { label: 'Equipment', bucket: 'dr', why: 'Equipment is an asset. Assets increase with debits.' },
        { label: 'Bank Loan', bucket: 'cr', why: 'A loan is a liability. Liabilities increase with credits.' },
      ],
    },
    {
      id: 'expense_or_not', title: 'Expense or not?', prompt: 'Does this reduce Net Income?',
      buckets: [{ id: 'exp', label: 'Expense (reduces net income)' }, { id: 'not', label: 'Not an expense' }],
      items: [
        { label: 'Paying the monthly rent', bucket: 'exp', why: 'Rent is a cost of operating: an expense.' },
        { label: 'Owner takes $50 for groceries', bucket: 'not', why: "That's an Owner's Draw. It reduces equity, not net income." },
        { label: 'Buying a new table', bucket: 'not', why: "The table is an asset (Equipment). Its cost becomes expense slowly through depreciation, which you'll meet later." },
        { label: 'The electric bill', bucket: 'exp', why: 'Utilities are an operating expense.' },
        { label: 'Cups used up selling lemonade', bucket: 'exp', why: 'Supplies used up are an expense.' },
        { label: 'Paying back loan principal', bucket: 'not', why: 'Repaying principal just reduces a liability. Only the interest is an expense.' },
      ],
    },
  ],
  transactions: [
    {
      id: 'pay_rent', name: 'Pay rent', icon: 'house', weight: 1,
      variants: [
        {
          weight: 4,
          make: (g) => {
            const [what, lo, hi] = g.pick([["this week's kiosk rent", 120, 180], ['a month of rent on a storage closet for your supplies', 40, 70], ["this weekend's farmers market booth fee", 35, 60]]);
            const v = g.rand(lo, hi);
            return { text: `You pay ${$(v)} cash for ${what}.`, lines: [dr('rent', v), cr('cash', v)] };
          },
          why: 'Rent Expense goes up → debit. Cash (asset) goes down → credit.',
        },
        {
          name: 'Rent refund', icon: 'receipt', weight: 1,
          make: (g) => { const v = g.rand(20, 45); return { text: `The kiosk's air conditioning was broken for two days, so the landlord refunds ${$(v)} of rent in cash.`, lines: [dr('cash', v), cr('rent', v)] }; },
          why: 'Cash comes in → debit Cash. Part of the rent expense is undone, and expenses decrease with a credit → credit Rent Expense. It is not revenue: you did not earn it by selling.',
        },
      ],
    },
    {
      id: 'pay_utilities', name: 'Pay utilities', icon: 'lightbulb', weight: 1,
      variants: [
        {
          weight: 4,
          make: (g) => {
            const [what, lo, hi] = g.pick([['electric', 45, 90], ['water', 20, 40], ['internet', 55, 75], ['electric and water', 70, 130]]);
            const v = g.rand(lo, hi);
            return { text: `You pay this month's ${$(v)} ${what} bill with cash.`, lines: [dr('utilities', v), cr('cash', v)] };
          },
          why: 'Utilities Expense goes up → debit. Cash goes down → credit.',
        },
        {
          name: 'Owner pays a business bill', icon: 'credit-card', weight: 1,
          make: (g) => { const v = g.rand(45, 90); return { text: `The register is short today, so you pay the kiosk's ${$(v)} electric bill with your personal card. You won't pay yourself back.`, lines: [dr('utilities', v), cr('capital', v)] }; },
          why: "It's still the business's expense → debit Utilities Expense. No business cash left. Instead the owner put money in, which grows your stake → credit Owner's Capital.",
        },
      ],
    },
    {
      id: 'owner_draw', name: 'Owner draw', icon: 'wallet', weight: 1,
      variants: [
        {
          weight: 3,
          make: (g) => { const v = 10 * g.rand(5, 12); return { text: `You take ${$(v)} out of the register for personal use.`, lines: [dr('draw', v), cr('cash', v)] }; },
          why: "Owner's Draw goes up with a debit (it's the D in DEA). Cash goes down → credit. No expense is recorded: this wasn't a cost of running the business.",
        },
        {
          name: 'Personal bill, business cash', icon: 'smartphone', weight: 2,
          make: (g) => { const [v, text] = g.pick([[g.rand(45, 85), 'You pay your personal phone bill of AMT with cash from the register.'], [g.rand(40, 120), 'You use AMT of register cash to buy groceries for your family.']]); return { text: text.replace('AMT', $(v)), lines: [dr('draw', v), cr('cash', v)] }; },
          why: "Careful: it looks like an expense, but it's personal, not the business's. Personal spending with business money is an Owner's Draw → debit Draw, credit Cash. Keeping personal and business money separate is called the entity concept.",
        },
        {
          name: 'Owner takes equipment', icon: 'armchair', weight: 1,
          make: (g) => {
            const v = Math.min(g.bal('equipment'), g.rand(40, 80)); if (v < 20) return null;
            return { text: `You take the stand's old ${g.pick(['folding table', 'umbrella', 'cooler'])} home to keep. It's on the books at ${$(v)}.`, lines: [dr('draw', v), cr('equipment', v)] };
          },
          why: "A draw doesn't have to be cash. The owner took an asset → debit Owner's Draw. The business no longer has it → credit Equipment.",
        },
      ],
    },
  ],
  upgrades: [
    { id: 'cooler', name: 'Ice Machine', icon: 'snowflake', cost: 2500, effect: { rate: 0.3 }, desc: 'Cold drinks all day. +30% customers.' },
    { id: 'menu', name: 'Lighted Menu Board', icon: 'clipboard-list', cost: 1500, effect: { size: 0.3 }, desc: 'Upsell large sizes. +30% sale size.' },
  ],
};
