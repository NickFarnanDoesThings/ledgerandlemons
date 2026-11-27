import { dr, cr, money as $ } from '../helpers.js';

export default {
  id: 'ch9',
  title: 'Bank Reconciliation',
  icon: 'search-check',
  business: 'Juice Bar Chain',
  accounts: ['bankfees', 'interestinc'],
  lesson: [
    `Your books say Cash is one number; the bank statement says another. A <b>bank reconciliation</b> explains every difference so both arrive at the same <b>adjusted balance</b>.`,
    `<b>Adjust the BANK side</b> for things the bank doesn't know about yet: <b>deposits in transit</b> (add) and <b>outstanding checks</b> (subtract). No journal entry needed: the bank will catch up.`,
    `<b>Adjust the BOOK side</b> for things you didn't know about until you saw the statement: <b>bank fees</b>, <b>interest earned</b>, <b>NSF (bounced) checks</b>, and your own errors. Each of these <b>needs a journal entry</b>.`,
    `In accounting software, this is the "Reconcile" screen: tick off matched items, and whatever is left over becomes adjusting entries.`,
  ],
  sorts: [
    {
      id: 'bank_or_book', title: 'Bank side or book side?', prompt: 'Where does this reconciling item get adjusted?',
      buckets: [{ id: 'bank', label: 'Bank side (no entry)' }, { id: 'book', label: 'Book side (journal entry)' }],
      items: [
        { label: 'Deposit made last night, not on statement', bucket: 'bank', why: 'Deposit in transit: the bank just hasn\'t recorded it yet.' },
        { label: 'Check you wrote that hasn\'t cleared', bucket: 'bank', why: 'Outstanding check: already in your books, bank will catch up.' },
        { label: 'Monthly service fee', bucket: 'book', why: 'You learned about it from the statement → record Bank Fees.' },
        { label: 'Interest the bank paid you', bucket: 'book', why: 'Record it in your books → Interest Income.' },
        { label: 'Customer\'s check bounced (NSF)', bucket: 'book', why: 'Your books counted that cash. Reverse it back to A/R.' },
        { label: 'You recorded a $54 check as $45', bucket: 'book', why: 'Your error, so fix your books.' },
      ],
    },
  ],
  transactions: [
    {
      id: 'bank_fee', name: 'Bank fee', icon: 'landmark', weight: 1,
      make: (g) => { const [what, lo, hi] = g.pick([['monthly service fee', 15, 30], ['wire transfer fee', 25, 35], ['check-printing charge', 30, 60], ['monthly card-processing fee', 80, 180]]); const v = g.rand(lo, hi); return { text: `The bank statement shows a ${$(v)} ${what} you hadn't recorded.`, lines: [dr('bankfees', v), cr('cash', v)] }; },
      why: 'Bank Fees (expense) go up → debit. The bank already took the cash → credit Cash.',
    },
    {
      id: 'interest_earned', name: 'Interest earned', icon: 'trending-up', weight: 1,
      make: (g) => { const v = g.rand(2, 15); return { text: g.pick([`The bank statement shows ${$(v)} of interest paid into your account.`, `Your savings account earned ${$(v)} of interest this month, according to the statement.`]), lines: [dr('cash', v), cr('interestinc', v)] }; },
      why: 'Cash goes up → debit. You earned it → credit Interest Income (revenue). It is a separate account from Sales Revenue because it is not from your main business.',
    },
    {
      id: 'nsf_check', name: 'Bounced check (NSF)', icon: 'undo-2', weight: 1,
      variants: [
        {
          weight: 2,
          make: (g) => { const v = g.sale(150, 350); return { text: `A ${$(v)} check from a catering customer bounced (NSF). They still owe you.`, lines: [dr('ar', v), cr('cash', v)] }; },
          why: "The cash you recorded never really arrived → credit Cash. The customer owes you again → debit Accounts Receivable.",
        },
        {
          name: 'Bounced check + bank fee', icon: 'landmark', weight: 1,
          make: (g) => {
            const v = g.sale(150, 350), fee = g.rand(25, 35);
            return { text: `A ${$(v)} customer check bounced, and the bank also charged you a ${$(fee)} returned-check fee. Cash went down ${$(v + fee)} in total.`, lines: [dr('ar', v), dr('bankfees', fee), cr('cash', v + fee)] };
          },
          why: 'Two debits: the customer owes you the check amount again → debit A/R. The bank fee is your cost → debit Bank Fees. One credit for all the cash that left → credit Cash.',
        },
      ],
    },
    {
      // Bonus variety: book-side errors found during reconciliation. Not required to finish the chapter.
      id: 'book_error', name: 'Fix a book error', icon: 'search', weight: 1, optional: true,
      variants: [
        {
          name: 'Transposed check amount',
          make: (g) => {
            const h = g.rand(1, 2), a = g.rand(5, 9), b = g.rand(1, a - 1), actual = h * 100 + a * 10 + b, booked = h * 100 + b * 10 + a;
            return { text: `Reconciling, you find the ${$(actual)} utility check cleared the bank, but you recorded it as ${$(booked)}. Digits swapped!`, lines: [dr('utilities', actual - booked), cr('cash', actual - booked)] };
          },
          why: 'You under-recorded by the difference. Add the missing expense → debit Utilities Expense, and the missing cash outflow → credit Cash. Tip: a difference that divides evenly by 9 often means swapped digits.',
        },
        {
          name: 'Deposit recorded twice',
          make: (g) => { const v = g.sale(150, 350); return { text: `Reconciling, you find a ${$(v)} cash sale deposit was entered in the books twice. The bank only got it once.`, lines: [dr('sales', v), cr('cash', v)] }; },
          why: 'Reverse the duplicate: revenue was overstated → debit Sales Revenue. Cash was overstated → credit Cash.',
        },
      ],
    },
  ],
  upgrades: [
    { id: 'franchise', name: 'Franchise Kit', icon: 'building-2', cost: 80000, effect: { rate: 1, size: 0.5 }, desc: 'Go big. +100% customers, +50% sale size.' },
  ],
};
