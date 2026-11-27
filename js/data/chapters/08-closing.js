export default {
  id: 'ch8',
  title: 'Closing the Books',
  icon: 'book-open',
  business: 'Juice Bar & Café',
  accounts: [],
  closeRequired: 1, // number of month-end closes needed to finish this chapter
  lesson: [
    `The month is over. Time for the <b>closing process</b>, a core part of every accounting system.`,
    `<b>1. Trial Balance:</b> list every account's balance in Debit and Credit columns. If total debits ≠ total credits, something was posted wrong. (Open the <b>Ledger</b> tab any time to see yours.)`,
    `<b>2. Financial Statements:</b> the <b>Income Statement</b> (revenue − expenses = net income, for the period), the <b>Statement of Owner's Equity</b> (beginning capital + net income − draws), and the <b>Balance Sheet</b> (assets = liabilities + equity, at a point in time).`,
    `<b>3. Closing Entries:</b> <b>temporary</b> accounts (revenue, expenses, draws) are reset to zero and their net is moved into Owner's Capital. <b>Permanent</b> accounts (assets, liabilities, capital) carry their balances into next month. Many textbooks route this through an "Income Summary" account first. The result is the same.`,
    `A <b>Month-End Close</b> task is in your Inbox. After this chapter you can close any month from the Ledger tab.`,
  ],
  start: ['@close'],
  sorts: [
    {
      id: 'which_statement', title: 'Which statement?', prompt: 'Which financial statement does each item appear on?',
      buckets: [{ id: 'is', label: 'Income Statement' }, { id: 'bs', label: 'Balance Sheet' }, { id: 'oe', label: "Owner's Equity Statement" }],
      items: [
        { label: 'Sales Revenue', bucket: 'is', why: 'Revenue is reported on the Income Statement.' },
        { label: 'Cost of Goods Sold', bucket: 'is', why: 'COGS is an expense: Income Statement.' },
        { label: 'Cash', bucket: 'bs', why: 'Assets are on the Balance Sheet.' },
        { label: 'Accounts Payable', bucket: 'bs', why: 'Liabilities are on the Balance Sheet.' },
        { label: "Owner's Draw", bucket: 'oe', why: "Draws reduce equity on the Statement of Owner's Equity, not the Income Statement." },
        { label: 'Accumulated Depreciation', bucket: 'bs', why: 'A contra-asset, shown under Equipment on the Balance Sheet.' },
        { label: 'Depreciation Expense', bucket: 'is', why: 'An expense: Income Statement.' },
        { label: 'Unearned Revenue', bucket: 'bs', why: "Despite the name it's a liability: Balance Sheet." },
      ],
    },
  ],
  transactions: [],
  upgrades: [
    { id: 'location2', name: 'Second Location', icon: 'store', cost: 60000, effect: { rate: 0.8, size: 0.3 }, desc: 'Open across town. +80% customers, +30% sale size.' },
  ],
};
