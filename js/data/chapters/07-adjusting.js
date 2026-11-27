import { dr, cr, money as $ } from '../helpers.js';

export default {
  id: 'ch7',
  title: 'Adjusting Entries',
  icon: 'wrench',
  business: 'Juice Bar & Café',
  accounts: ['prepaid', 'insurance', 'depexp', 'accumdep', 'unearned', 'wagespay'],
  mastery: 2,
  lesson: [
    `At month-end, accountants make <b>adjusting entries</b> so revenue and expenses land in the right period. This is the <b>matching principle</b>: match expenses to the revenue they helped earn.`,
    `<b>Prepaid expenses</b> (deferrals): you pay up front (an asset), then expense it as it gets used up.<br><b>Unearned revenue</b>: a customer pays up front (a liability), then you recognize revenue as you deliver.`,
    `<b>Accrued expenses</b>: costs you've incurred but haven't paid yet (like wages for the last few days of the month). Record the expense now with a payable.`,
    `<b>Depreciation</b> spreads the cost of equipment over its useful life. You don't credit Equipment directly. You credit <b>Accumulated Depreciation</b>, a <b>contra-asset</b> that sits under Equipment and reduces it. <span class="eq">Equipment − Accumulated Depreciation = Book Value</span>`,
  ],
  sorts: [
    {
      id: 'which_adjustment', title: 'Which kind of adjustment?', prompt: 'Match each situation to its adjusting-entry type.',
      buckets: [{ id: 'pre', label: 'Prepaid expense' }, { id: 'unr', label: 'Unearned revenue' }, { id: 'acc', label: 'Accrual' }, { id: 'dep', label: 'Depreciation' }],
      items: [
        { label: '6 months of insurance paid; 1 month used', bucket: 'pre', why: 'Paid in advance, partly used up → prepaid expense adjustment.' },
        { label: 'Customer prepaid for a party, which just happened', bucket: 'unr', why: 'Cash came first, now it is earned → unearned revenue adjustment.' },
        { label: 'Staff worked the last 3 days; payday is next month', bucket: 'acc', why: 'Expense incurred, not yet paid → accrued expense.' },
        { label: 'The espresso machine is a month older', bucket: 'dep', why: 'Equipment wearing out over time → depreciation.' },
        { label: 'Gift cards sold earlier were redeemed', bucket: 'unr', why: 'You delivered what was prepaid → recognize revenue.' },
        { label: 'Loan interest built up but not paid yet', bucket: 'acc', why: 'Incurred but unpaid → accrued (interest) expense.' },
      ],
    },
  ],
  transactions: [
    {
      id: 'buy_insurance', name: 'Prepay insurance', icon: 'shield', weight: 1,
      make: (g) => { const v = g.rand(6, 15) * 100; return { text: `You pay ${$(v)} cash for 6 months of ${g.pick(['shop', 'liability', 'delivery van', 'food spoilage'])} insurance, starting now.`, lines: [dr('prepaid', v), cr('cash', v)] }; },
      why: "You haven't used the coverage yet, so it's an asset → debit Prepaid Insurance. Cash goes down → credit.",
    },
    {
      id: 'adjust_insurance', name: 'Adjust: insurance used', icon: 'shield', weight: 2,
      make: (g) => { const p = g.bal('prepaid'); if (p < 10) return null; const v = Math.max(5, Math.round(p / 6)); return { text: `Month-end: ${$(v)} of your prepaid insurance has been used up.`, lines: [dr('insurance', v), cr('prepaid', v)] }; },
      why: 'The used-up part becomes an expense → debit Insurance Expense. The asset shrinks → credit Prepaid Insurance. No cash moves in an adjusting entry.',
    },
    {
      id: 'depreciate', name: 'Adjust: depreciation', icon: 'trending-down', weight: 2,
      make: (g) => {
        const e = g.bal('equipment'); if (e < 50) return null;
        const v = Math.max(1, Math.round(e / 60));
        return { text: g.pick([`Month-end: record ${$(v)} of depreciation on your equipment.`, `Your equipment is a month older. Its monthly depreciation works out to ${$(v)}.`, `The accountant's schedule says this month's depreciation on the juicers, fridge and van is ${$(v)}.`]), lines: [dr('depexp', v), cr('accumdep', v)] };
      },
      why: 'Depreciation Expense goes up → debit. Instead of crediting Equipment, credit Accumulated Depreciation, the contra-asset that tracks total wear. Contra-assets increase with credits.',
    },
    {
      id: 'customer_prepay', name: 'Customer prepays', icon: 'gift', weight: 1,
      make: (g) => {
        const v = g.sale(250, 600);
        return { text: g.pick([`A customer pays ${$(v)} cash now for a birthday party you'll cater next week.`, `You sell ${$(v)} of gift cards to a company for their employees' holiday gifts.`, `A wedding planner pays a ${$(v)} deposit for a juice bar at next month's reception.`]), lines: [dr('cash', v), cr('unearned', v)] };
      },
      why: "Cash goes up → debit. You haven't delivered anything yet; you owe them the goods or service → credit Unearned Revenue (liability). Gift cards work the same way.",
    },
    {
      id: 'earn_unearned', name: 'Adjust: revenue earned', icon: 'party-popper', weight: 2,
      variants: [
        {
          weight: 2,
          make: (g) => { const v = g.bal('unearned'); if (v < 5) return null; return { text: `You cater the event that was paid in advance. ${$(v)} of unearned revenue is now earned.`, lines: [dr('unearned', v), cr('sales', v)] }; },
          why: 'You no longer owe the service → debit Unearned Revenue (liability ↓). Now it is earned → credit Sales Revenue.',
        },
        {
          name: 'Partly earned', icon: 'gift', weight: 1,
          make: (g) => {
            const total = g.bal('unearned'); if (total < 10) return null;
            const v = Math.round(total / 2);
            return { text: `Month-end: about half of your prepaid orders and gift cards (${$(v)} of the ${$(total)} you're holding) were redeemed this month.`, lines: [dr('unearned', v), cr('sales', v)] };
          },
          why: 'Only recognize what you actually delivered. Move just that part: debit Unearned Revenue, credit Sales Revenue. The rest stays a liability until it is earned.',
        },
      ],
    },
    {
      id: 'accrue_wages', name: 'Adjust: accrue wages', icon: 'clock', weight: 1,
      make: (g) => { const v = g.rand(150, 400); return { text: g.pick([`Month-end: staff earned ${$(v)} in the last few days. Payday isn't until next month.`, `The month ends on a Wednesday. Your crew has worked ${$(v)} worth of hours since the last payday.`]), lines: [dr('wages', v), cr('wagespay', v)] }; },
      why: "The work happened this month, so the expense belongs here → debit Wages Expense. You owe it → credit Wages Payable. Cash moves later.",
    },
    {
      id: 'pay_accrued', name: 'Pay accrued wages', icon: 'banknote', weight: 1,
      make: (g) => { const v = g.bal('wagespay'); if (v < 5) return null; return { text: `Payday: you pay staff the ${$(v)} of wages accrued last month.`, lines: [dr('wagespay', v), cr('cash', v)] }; },
      why: 'The liability is paid → debit Wages Payable. Cash goes down → credit. No expense now: it was recorded last month when accrued.',
    },
  ],
  upgrades: [
    { id: 'espresso', name: 'Espresso Machine', icon: 'coffee', cost: 12000, effect: { size: 0.6 }, desc: 'Coffee drinks! +60% sale size.' },
  ],
};
