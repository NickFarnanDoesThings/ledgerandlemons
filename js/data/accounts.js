// Account types. `normal` = the side that INCREASES the account.
export const TYPES = {
  asset:     { label: 'Asset',       normal: 'dr', color: '#3b82f6', statement: 'Balance Sheet' },
  contra:    { label: 'Contra-Asset', normal: 'cr', color: '#7dd3fc', statement: 'Balance Sheet' },
  liability: { label: 'Liability',   normal: 'cr', color: '#f59e0b', statement: 'Balance Sheet' },
  equity:    { label: 'Equity',      normal: 'cr', color: '#a855f7', statement: 'Balance Sheet' },
  draw:      { label: 'Draw',        normal: 'dr', color: '#d8b4fe', statement: "Owner's Equity" },
  revenue:   { label: 'Revenue',     normal: 'cr', color: '#10b981', statement: 'Income Statement' },
  expense:   { label: 'Expense',     normal: 'dr', color: '#ef4444', statement: 'Income Statement' },
};

// Temporary accounts get closed to Owner's Capital at month-end.
export const TEMPORARY = ['revenue', 'expense', 'draw'];

// Chart of accounts. Add new ones here, then list the id in a chapter's `accounts`.
export const ACCOUNTS = {
  cash:        { no: 1000, name: 'Cash', type: 'asset', desc: 'Money in the register and the bank.' },
  ar:          { no: 1100, name: 'Accounts Receivable', type: 'asset', desc: 'Money customers owe you for things already sold.' },
  inventory:   { no: 1200, name: 'Inventory', type: 'asset', desc: 'Goods you bought to resell, still on the shelf.' },
  prepaid:     { no: 1300, name: 'Prepaid Insurance', type: 'asset', desc: 'Insurance paid in advance that you have not used up yet.' },
  equipment:   { no: 1500, name: 'Equipment', type: 'asset', desc: 'Long-lived things you use to run the business.' },
  accumdep:    { no: 1510, name: 'Accumulated Depreciation', type: 'contra', desc: 'Total wear-and-tear recorded on equipment. Reduces Equipment on the balance sheet.' },
  ap:          { no: 2000, name: 'Accounts Payable', type: 'liability', desc: 'Bills you owe suppliers.' },
  wagespay:    { no: 2100, name: 'Wages Payable', type: 'liability', desc: 'Wages employees earned that you have not paid yet.' },
  payrolltax:  { no: 2150, name: 'Payroll Taxes Payable', type: 'liability', desc: 'Taxes withheld from paychecks that you must send to the government.' },
  salestax:    { no: 2200, name: 'Sales Tax Payable', type: 'liability', desc: 'Sales tax collected from customers, owed to the state.' },
  unearned:    { no: 2300, name: 'Unearned Revenue', type: 'liability', desc: 'Cash received for work you have not done yet.' },
  notes:       { no: 2500, name: 'Notes Payable', type: 'liability', desc: 'Loans owed to the bank.' },
  capital:     { no: 3000, name: "Owner's Capital", type: 'equity', desc: "The owner's stake in the business." },
  draw:        { no: 3100, name: "Owner's Draw", type: 'draw', desc: 'Money the owner takes out for personal use. Reduces equity, but is NOT an expense.' },
  sales:       { no: 4000, name: 'Sales Revenue', type: 'revenue', desc: 'Income earned from selling to customers.' },
  interestinc: { no: 4100, name: 'Interest Income', type: 'revenue', desc: 'Interest the bank pays you.' },
  cogs:        { no: 5000, name: 'Cost of Goods Sold', type: 'expense', desc: 'What the inventory you sold cost you.' },
  supplies:    { no: 6000, name: 'Supplies Expense', type: 'expense', desc: 'Cups, lemons, napkins and other things used up.' },
  rent:        { no: 6100, name: 'Rent Expense', type: 'expense', desc: 'Rent for your space.' },
  utilities:   { no: 6200, name: 'Utilities Expense', type: 'expense', desc: 'Electricity, water, internet.' },
  wages:       { no: 6300, name: 'Wages Expense', type: 'expense', desc: 'The gross pay employees earned.' },
  insurance:   { no: 6400, name: 'Insurance Expense', type: 'expense', desc: 'Insurance used up this period.' },
  depexp:      { no: 6500, name: 'Depreciation Expense', type: 'expense', desc: "This period's share of equipment cost." },
  interestexp: { no: 6600, name: 'Interest Expense', type: 'expense', desc: 'The cost of borrowing money.' },
  bankfees:    { no: 6700, name: 'Bank Fees', type: 'expense', desc: 'Service charges from the bank.' },
};

export const article = (word) => (/^[aeiou]/i.test(word) ? 'an' : 'a');
export const SIDE = { dr: 'Debit', cr: 'Credit' };
