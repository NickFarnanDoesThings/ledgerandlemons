import { dr, cr, money as $ } from '../helpers.js';

export default {
  id: 'ch6',
  title: 'The Bank Loan',
  icon: 'landmark',
  business: 'Juice Bar',
  accounts: ['notes', 'interestexp'],
  lesson: [
    `To grow faster, you borrow from the bank. A formal loan is recorded as <b>Notes Payable</b>, a liability.`,
    `Each loan payment has two parts: <b>principal</b> (paying down what you borrowed, which reduces the liability) and <b>interest</b> (the cost of borrowing, an <b>expense</b>). One payment, split across two debits.`,
    `On the <b>Balance Sheet</b>, liabilities are split into <b>current</b> (due within a year) and <b>long-term</b> (due later). Lenders and owners care a lot about whether you can pay what's due soon.`,
  ],
  start: ['take_loan'],
  sorts: [
    {
      id: 'current_lt', title: 'Current or long-term?', prompt: 'Classify each liability.',
      buckets: [{ id: 'cur', label: 'Current (due within 1 year)' }, { id: 'lt', label: 'Long-term' }],
      items: [
        { label: 'Supplier bill due in 30 days', bucket: 'cur', why: 'Due within a year → current.' },
        { label: 'Sales tax due next month', bucket: 'cur', why: 'Due soon → current.' },
        { label: 'Loan principal due in 3 years', bucket: 'lt', why: 'Due after one year → long-term.' },
        { label: 'Wages owed for last week', bucket: 'cur', why: 'Due right away → current.' },
        { label: "This year's loan payments", bucket: 'cur', why: 'The portion of a loan due within 12 months is current, even on a long loan.' },
        { label: 'A mortgage due in 2045', bucket: 'lt', why: 'Far in the future → long-term.' },
      ],
    },
  ],
  transactions: [
    {
      id: 'take_loan', name: 'Bank loan', icon: 'landmark', once: true,
      make: () => ({ text: 'The bank approves a $10,000 small-business loan at 12% a year (1% a month) and deposits it in your account.', lines: [dr('cash', 10000), cr('notes', 10000)] }),
      why: "Cash goes up → debit. You now owe the bank → credit Notes Payable. It's not revenue: you didn't earn it.",
    },
    {
      id: 'loan_payment', name: 'Loan payment', icon: 'calendar-days', weight: 1,
      variants: [
        {
          weight: 4,
          make: (g) => {
            const owed = g.bal('notes'); if (owed < 50) return null;
            const interest = Math.max(1, Math.round(owed * 0.01)), principal = Math.min(owed, g.rand(250, 400));
            return { text: `You make this month's loan payment of ${$(principal + interest)}: ${$(principal)} principal and ${$(interest)} interest (1% of the ${$(owed)} balance).`, lines: [dr('notes', principal), dr('interestexp', interest), cr('cash', principal + interest)] };
          },
          why: 'Principal reduces what you owe → debit Notes Payable. Interest is the cost of borrowing → debit Interest Expense. Total cash paid → credit Cash.',
        },
        {
          name: 'Interest-only payment', icon: 'percent', weight: 1,
          make: (g) => {
            const owed = g.bal('notes'); if (owed < 50) return null;
            const interest = Math.max(1, Math.round(owed * 0.01));
            return { text: `This month the bank only requires interest: you pay ${$(interest)} (1% of the ${$(owed)} balance). The loan balance doesn't change.`, lines: [dr('interestexp', interest), cr('cash', interest)] };
          },
          why: "It's all cost of borrowing → debit Interest Expense. Cash goes down → credit Cash. Notes Payable isn't touched because you didn't pay down any principal.",
        },
        {
          name: 'Extra principal payment', icon: 'target', weight: 1,
          make: (g) => {
            const v = Math.min(g.bal('notes'), 100 * g.rand(5, 10)); if (v < 50) return null;
            return { text: `Business is good, so you send the bank an extra ${$(v)} to pay down the loan faster. The bank applies it all to principal.`, lines: [dr('notes', v), cr('cash', v)] };
          },
          why: 'All principal → debit Notes Payable (you owe less). Cash goes down → credit. No expense: repaying borrowed money only shrinks a liability.',
        },
      ],
    },
  ],
  upgrades: [
    {
      id: 'van', name: 'Delivery Van', icon: 'truck', cost: 18000, effect: { rate: 0.6 }, desc: 'Deliver catering all over town. +60% customers. Financed by the bank!',
      make: (c) => ({ text: `You buy a ${$(c)} used delivery van, financed entirely with a new bank note.`, lines: [dr('equipment', c), cr('notes', c)] }),
      why: 'Equipment (asset) goes up → debit. No cash moved: you owe the bank more → credit Notes Payable.',
    },
  ],
};
