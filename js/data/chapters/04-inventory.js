import { dr, cr, money as $ } from '../helpers.js';

export default {
  id: 'ch4',
  title: 'Stocking Inventory',
  icon: 'package',
  business: 'Juice Kiosk',
  accounts: ['inventory', 'cogs'],
  lesson: [
    `You're now reselling bottled juice. Goods bought to resell are <b>Inventory</b>, an <b>asset</b>, while they sit on the shelf.`,
    `When a bottle sells, <b>two things</b> happen: you earn revenue, and the bottle's cost moves from Inventory into <b>Cost of Goods Sold (COGS)</b>, an expense. That's a <b>compound entry</b> with four lines.`,
    `<span class="eq">Sales − COGS = Gross Profit</span>This is the <b>perpetual</b> inventory method: inventory is updated with every sale, the way most software (including FileMaker solutions) tracks it.`,
  ],
  sorts: [
    {
      id: 'inv_or_exp', title: 'Inventory, COGS, or expense?', prompt: 'Where does each cost belong?',
      buckets: [{ id: 'inv', label: 'Inventory (asset)' }, { id: 'cogs', label: 'Cost of Goods Sold' }, { id: 'opex', label: 'Operating Expense' }],
      items: [
        { label: 'Juice bottles waiting on the shelf', bucket: 'inv', why: "Unsold goods are inventory. They're an asset until sold." },
        { label: 'The cost of bottles sold today', bucket: 'cogs', why: 'Once sold, their cost becomes COGS.' },
        { label: 'Kiosk rent', bucket: 'opex', why: 'Rent is an operating expense, not a product cost.' },
        { label: 'Snack bars bought to resell', bucket: 'inv', why: 'Bought for resale → inventory.' },
        { label: 'The cost of snack bars customers bought', bucket: 'cogs', why: 'Sold goods → COGS.' },
        { label: 'Electric bill', bucket: 'opex', why: 'Utilities are an operating expense.' },
      ],
    },
  ],
  transactions: [
    {
      id: 'buy_inventory', name: 'Buy inventory', icon: 'package', weight: 2,
      variants: [
        {
          weight: 3,
          make: (g) => { const v = g.sale(40, 80); return { text: `A distributor delivers ${$(v)} of ${g.pick(['bottled juice', 'snack bars', 'kombucha'])} for resale, on account (pay in 30 days).`, lines: [dr('inventory', v), cr('ap', v)] }; },
          why: "Inventory (asset) goes up → debit. You owe the distributor → credit Accounts Payable. It's not an expense yet: it becomes COGS when sold.",
        },
        {
          name: 'Buy inventory with cash', icon: 'banknote', weight: 2,
          make: (g) => { const v = g.sale(20, 40); return { text: `You pick up ${$(v)} of bottled juice at the warehouse club to resell, paying cash.`, lines: [dr('inventory', v), cr('cash', v)] }; },
          why: 'Still inventory, an asset until sold → debit Inventory. This time you paid right away → credit Cash instead of A/P.',
        },
        {
          name: 'Return to distributor', icon: 'package', weight: 1,
          make: (g) => {
            const v = Math.min(g.bal('ap'), g.bal('inventory'), g.rand(8, 16)); if (v < 5) return null;
            return { text: `A case of juice arrived with broken seals. You send it back to the distributor, who reduces your bill by ${$(v)}.`, lines: [dr('ap', v), cr('inventory', v)] };
          },
          why: 'The goods left → credit Inventory. You owe the distributor less → debit A/P. No cash, no expense: it just reverses part of the purchase.',
        },
      ],
    },
    {
      id: 'sell_inventory', name: 'Sell inventory', icon: 'shopping-bag', weight: 3,
      variants: [
        {
          weight: 4,
          make: (g) => {
            const cost = g.sale(4, 12); if (g.bal('inventory') < cost) return null;
            const price = Math.round(cost * 2);
            return { text: `A customer buys ${g.pick(['bottled juice', 'snack bars', 'a kombucha six-pack'])} for ${$(price)} cash. Those items cost you ${$(cost)}.`, lines: [dr('cash', price), cr('sales', price), dr('cogs', cost), cr('inventory', cost)] };
          },
          why: 'Part 1, the sale: debit Cash, credit Sales Revenue (at the selling price). Part 2, the cost: debit COGS (expense ↑), credit Inventory (asset ↓) at what the items cost you. Gross profit here = price − cost.',
        },
        {
          name: 'Sell inventory on account', icon: 'send', weight: 2,
          make: (g) => {
            const cost = g.sale(10, 20); if (g.bal('inventory') < cost) return null;
            const price = Math.round(cost * 2);
            return { text: `The gym down the street buys ${$(price)} of bottled juice for their front desk and will pay your invoice next week. The juice cost you ${$(cost)}.`, lines: [dr('ar', price), cr('sales', price), dr('cogs', cost), cr('inventory', cost)] };
          },
          why: 'Same two parts as a cash sale, but the customer owes you → debit A/R instead of Cash. The cost side is unchanged: debit COGS, credit Inventory.',
        },
        {
          name: 'Spoiled inventory', icon: 'trash-2', weight: 1,
          make: (g) => {
            const v = Math.min(g.bal('inventory'), g.rand(3, 8)); if (v < 3) return null;
            return { text: `${$(v)} of juice passed its expiration date and gets thrown out.`, lines: [dr('cogs', v), cr('inventory', v)] };
          },
          why: "The juice is gone → credit Inventory. There's no sale, but the cost is still a cost of your goods → debit COGS. Small businesses usually book spoilage and shrinkage to COGS.",
        },
      ],
    },
  ],
  upgrades: [
    { id: 'fridge', name: 'Display Fridge', icon: 'snowflake', cost: 1000, effect: { size: 0.4 }, desc: 'Premium chilled juice. +40% sale size.' },
  ],
};
