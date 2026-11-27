import { dr, cr, money as $ } from '../helpers.js';

export default {
  id: 'ch5',
  title: 'Staff & Sales Tax',
  icon: 'users',
  business: 'Juice Bar',
  accounts: ['wages', 'payrolltax', 'salestax'],
  lesson: [
    `You've hired staff, and the city now requires you to collect <b>sales tax</b>. Both involve holding money that belongs to <b>someone else</b>.`,
    `<b>Payroll:</b> an employee's <b>gross pay</b> is your Wages Expense. You <b>withhold</b> some of it for taxes and pay them the <b>net pay</b>. The withheld amount is a liability (Payroll Taxes Payable) until you send it to the government.<span class="eq">Gross pay = Net pay + Withholdings</span>`,
    `<b>Sales tax</b> collected from customers is <b>not revenue</b>. You're just holding it for the state, so it's a liability (Sales Tax Payable) until you remit it.`,
  ],
  sorts: [
    {
      id: 'whose_money', title: 'Whose money is it?', prompt: "Is this the business's revenue/expense, or money held for someone else?",
      buckets: [{ id: 'ours', label: 'Revenue or expense' }, { id: 'liab', label: 'Owed to someone else (liability)' }],
      items: [
        { label: 'Sales tax collected on a sale', bucket: 'liab', why: 'It belongs to the state. Sales Tax Payable.' },
        { label: 'Income tax withheld from a paycheck', bucket: 'liab', why: 'It belongs to the government (on the employee\'s behalf). Payroll Taxes Payable.' },
        { label: "Employee's gross wages", bucket: 'ours', why: 'Gross wages are the business\'s Wages Expense.' },
        { label: 'The price of the juice (before tax)', bucket: 'ours', why: 'That part is your Sales Revenue.' },
        { label: 'Wages earned but not yet paid', bucket: 'liab', why: 'You owe the employee: Wages Payable.' },
      ],
    },
  ],
  transactions: [
    {
      id: 'run_payroll', name: 'Run payroll', icon: 'users', weight: 1,
      make: (g) => {
        const hours = g.rand(15, 30), gross = hours * 15, wh = Math.round(gross * 0.2), net = gross - wh;
        const who = g.pick(['Your barista', 'Your cashier', 'Your delivery driver', 'Your weekend helper']);
        return { text: g.pick([
          `Payday! ${who} worked ${hours} hours at $15/hr: ${$(gross)} gross. You withhold ${$(wh)} for taxes and pay them ${$(net)}.`,
          `${who}'s paycheck: ${hours} hrs × $15 = ${$(gross)} gross pay, ${$(wh)} withheld for income and Social Security taxes, ${$(net)} take-home.`,
        ]), lines: [dr('wages', gross), cr('cash', net), cr('payrolltax', wh)] };
      },
      why: 'Wages Expense goes up by the full GROSS amount → debit. Cash goes down by the NET paid → credit. The withheld part is owed to the government → credit Payroll Taxes Payable. Debits (gross) = Credits (net + withheld).',
    },
    {
      id: 'remit_payroll', name: 'Remit payroll tax', icon: 'landmark', weight: 1,
      make: (g) => { const v = g.bal('payrolltax'); if (v < 5) return null; return { text: `You send the ${$(v)} of withheld payroll taxes to the government.`, lines: [dr('payrolltax', v), cr('cash', v)] }; },
      why: 'The liability is paid off → debit Payroll Taxes Payable. Cash goes down → credit. No expense: the expense was recorded as gross wages.',
    },
    {
      id: 'taxed_sale', name: 'Sale with tax', icon: 'calculator', weight: 5,
      variants: [
        {
          weight: 4,
          make: (g) => {
            const price = g.sale(120, 300), tax = Math.round(price * 0.08);
            return { text: `${g.pick(["Today's register total", 'The lunch rush', "Saturday's sales", 'The morning smoothie crowd'])}: ${$(price)} of drinks plus ${$(tax)} sales tax (8%), ${$(price + tax)} collected in cash.`, lines: [dr('cash', price + tax), cr('sales', price), cr('salestax', tax)] };
          },
          why: 'Cash goes up by everything collected → debit. Only the price is revenue → credit Sales Revenue. The tax is owed to the state → credit Sales Tax Payable.',
        },
        {
          name: 'Taxed sale on account', icon: 'send', weight: 1,
          make: (g) => {
            const price = g.sale(300, 600), tax = Math.round(price * 0.08);
            return { text: `You cater a ${$(price)} office lunch and invoice them ${$(price + tax)}, including ${$(tax)} sales tax.`, lines: [dr('ar', price + tax), cr('sales', price), cr('salestax', tax)] };
          },
          why: 'The customer owes the full invoice, tax included → debit A/R. Only the price is revenue → credit Sales Revenue. You owe the tax to the state now, even before the customer pays → credit Sales Tax Payable.',
        },
        {
          name: 'Tax-exempt customer', icon: 'school', weight: 1,
          make: (g) => {
            const price = g.sale(100, 250);
            return { text: `A ${g.pick(['public school', 'nonprofit food bank', 'church youth group'])} buys ${$(price)} of drinks with cash. They show a tax-exempt certificate, so no sales tax is charged.`, lines: [dr('cash', price), cr('sales', price)] };
          },
          why: 'No tax was collected, so there is nothing to owe the state. Just debit Cash and credit Sales Revenue. (In software, an exemption flag on the customer record is what makes this happen.)',
        },
      ],
    },
    {
      id: 'remit_sales_tax', name: 'Remit sales tax', icon: 'landmark', weight: 1,
      make: (g) => { const v = g.bal('salestax'); if (v < 5) return null; return { text: `You pay the state the ${$(v)} of sales tax you collected.`, lines: [dr('salestax', v), cr('cash', v)] }; },
      why: 'Sales Tax Payable (liability) goes down → debit. Cash goes down → credit. It was never your revenue, so no expense either.',
    },
  ],
  upgrades: [
    { id: 'register2', name: 'Walk-in Cooler', icon: 'refrigerator', cost: 9000, effect: { rate: 0.5 }, desc: 'Stock up for big catering orders. +50% customers.' },
  ],
};
