import { dr, cr, money as $ } from '../helpers.js';

export default {
  id: 'ch3',
  title: 'Selling on Credit',
  icon: 'receipt',
  business: 'Lemonade Kiosk & Catering',
  accounts: ['ar', 'ap'],
  lesson: [
    `Offices nearby want catering, and they'll pay with an <b>invoice</b>. Your suppliers will send <b>bills</b> instead of asking for cash up front.`,
    `<b>Accounts Receivable (A/R)</b> is an asset: money customers owe you.<br><b>Accounts Payable (A/P)</b> is a liability: money you owe suppliers.`,
    `This is <b>accrual accounting</b>: record revenue when you <b>earn</b> it and expenses when you <b>incur</b> them, no matter when the cash moves. When the customer pays later, no new revenue is recorded. You just swap A/R for Cash.`,
    `In software terms (think FileMaker), an invoice record creates the A/R debit, and a payment record applied to it creates the Cash debit / A/R credit.`,
  ],
  sorts: [
    {
      id: 'accrual', title: 'Is it revenue yet?', prompt: 'Under accrual accounting, do you record revenue right now?',
      buckets: [{ id: 'now', label: 'Record revenue now' }, { id: 'no', label: 'Not revenue (now)' }],
      items: [
        { label: 'Catering delivered, customer will pay next week', bucket: 'now', why: 'You earned it when you delivered. Record revenue and A/R now.' },
        { label: 'Customer pays the invoice from last week', bucket: 'no', why: 'Revenue was recorded when earned. Collecting just converts A/R into Cash.' },
        { label: 'Cash sale at the kiosk today', bucket: 'now', why: 'Earned and paid today: revenue now.' },
        { label: 'Customer pays in advance for a party next month', bucket: 'no', why: "You haven't earned it yet. That's Unearned Revenue, a liability (coming in a later chapter)." },
        { label: 'Owner invests more money', bucket: 'no', why: 'Owner investment is equity, never revenue.' },
        { label: 'Bank lends you $1,000', bucket: 'no', why: 'A loan is a liability. You have to pay it back.' },
      ],
    },
  ],
  transactions: [
    {
      id: 'credit_sale', name: 'Sale on account', icon: 'send', weight: 4,
      variants: [
        {
          weight: 4,
          make: (g) => {
            const v = g.sale(120, 350);
            return { text: g.pick([`You cater a meeting for the office next door and send them a ${$(v)} invoice, due in 2 weeks.`, `The dentist's office orders ${$(v)} of lemonade for their patients. You deliver it and invoice them.`, `A school bake sale takes ${$(v)} of lemonade now and promises to pay at month-end.`]), lines: [dr('ar', v), cr('sales', v)] };
          },
          why: 'You earned revenue → credit Sales Revenue. You did not get cash yet; you got a promise to pay, so A/R (asset) goes up → debit A/R.',
        },
        {
          name: 'Part cash, part invoice', icon: 'calculator', weight: 1,
          make: (g) => {
            const v = g.sale(200, 450), now = Math.round(v / 2);
            return { text: `You cater a ${$(v)} office party. They pay ${$(now)} cash today and you invoice the remaining ${$(v - now)}.`, lines: [dr('cash', now), dr('ar', v - now), cr('sales', v)] };
          },
          why: 'All of it was earned today → credit Sales Revenue for the full amount. Split the debits by what you received: debit Cash for the part paid, and debit A/R for the part still owed. Two debits, one credit, still balanced.',
        },
      ],
    },
    {
      id: 'collect_ar', name: 'Collect payment', icon: 'inbox', weight: 3,
      variants: [
        {
          weight: 4,
          make: (g) => {
            const owed = g.bal('ar'); if (owed < 20) return null;
            const v = Math.min(owed, g.sale(120, 350));
            return { text: g.pick([`A catering customer pays ${$(v)} toward their invoice.`, `A check for ${$(v)} arrives in the mail for last week's invoice.`, `The office next door pays their ${$(v)} balance in cash.`]), lines: [dr('cash', v), cr('ar', v)] };
          },
          why: 'Cash goes up → debit Cash. They owe you less, so A/R goes down → credit A/R. No revenue: it was already recorded when you sent the invoice.',
        },
        {
          name: 'Invoice reduced', icon: 'scissors', weight: 1,
          make: (g) => {
            const v = Math.min(g.bal('ar'), g.rand(15, 40)); if (v < 15) return null;
            return { text: `A catering customer says one jug arrived spilled. You knock ${$(v)} off their unpaid invoice.`, lines: [dr('sales', v), cr('ar', v)] };
          },
          why: 'You earned less than you recorded, so Sales Revenue goes down → debit (revenue decreases with debits). They owe you less → credit A/R. No cash moves.',
        },
      ],
    },
    {
      id: 'bill_on_account', name: 'Supplier bill', icon: 'mail', weight: 2,
      variants: [
        {
          weight: 3,
          make: (g) => { const v = g.sale(60, 180); return { text: `The supplier delivers ${$(v)} of ${g.pick(['lemons and cups', 'sugar and napkins', 'ice and straws'])} (used this week) with a bill due in 30 days.`, lines: [dr('supplies', v), cr('ap', v)] }; },
          why: "Supplies Expense goes up → debit. You haven't paid yet; you owe it, so Accounts Payable (liability) goes up → credit A/P.",
        },
        {
          name: 'Utility bill arrives', icon: 'lightbulb', weight: 2,
          make: (g) => { const [what, lo, hi] = g.pick([['electric', 45, 90], ['water', 20, 40], ['internet', 55, 75]]); const v = g.rand(lo, hi); return { text: `This month's ${$(v)} ${what} bill arrives. It's due in 3 weeks.`, lines: [dr('utilities', v), cr('ap', v)] }; },
          why: "You used the electricity this month, so the expense belongs to this month → debit Utilities Expense, even though you haven't paid. You owe it → credit A/P. That's accrual accounting.",
        },
        {
          name: 'Equipment on account', icon: 'hammer', weight: 1,
          make: (g) => { const v = g.rand(300, 550); return { text: `You buy a ${$(v)} commercial blender from a restaurant supplier. They'll bill you in 30 days.`, lines: [dr('equipment', v), cr('ap', v)] }; },
          why: 'It lasts for years → debit Equipment (asset), not an expense. You owe the supplier → credit A/P. Same liability, different debit.',
        },
      ],
    },
    {
      id: 'pay_ap', name: 'Pay a bill', icon: 'circle-dollar-sign', weight: 2,
      variants: [
        {
          weight: 4,
          make: (g) => {
            const owed = g.bal('ap'); if (owed < 20) return null;
            const v = Math.min(owed, g.sale(100, 300));
            return { text: g.pick([`You pay ${$(v)} of what you owe suppliers.`, `You write a ${$(v)} check to the lemon supplier for last month's bill.`]), lines: [dr('ap', v), cr('cash', v)] };
          },
          why: 'You owe less, so A/P (liability) goes down → debit. Cash goes down → credit. The expense was already recorded when the bill came in.',
        },
        {
          name: 'Supplier credit', icon: 'citrus', weight: 1,
          make: (g) => {
            const v = Math.min(g.bal('ap'), g.rand(10, 30)); if (v < 10) return null;
            return { text: `Some delivered lemons were moldy. The supplier gives you a ${$(v)} credit, so you owe them less.`, lines: [dr('ap', v), cr('supplies', v)] };
          },
          why: 'You owe less → debit A/P. Part of the supplies expense is undone → credit Supplies Expense. No cash moves.',
        },
      ],
    },
  ],
  upgrades: [
    { id: 'cardreader', name: 'POS System & Tablets', icon: 'credit-card', cost: 3500, effect: { rate: 0.4 }, desc: 'Take cards and track sales. +40% customers.' },
  ],
};
