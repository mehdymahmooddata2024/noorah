// What can happen to a bottle. action: how it changes the number in stock.
export const ACTIONS = [
  { id: 'restock', action: 'add', label: 'New stock arrived' },
  { id: 'return', action: 'add', label: 'Customer returned it' },
  { id: 'sold outside', action: 'remove', label: 'Sold outside the website' },
  { id: 'sent to shop', action: 'remove', label: 'Sent to a shop or reseller' },
  { id: 'gift', action: 'remove', label: 'Gift or sample' },
  { id: 'own use', action: 'remove', label: 'Own use or tester' },
  { id: 'damaged', action: 'remove', label: 'Damaged or lost' },
  { id: 'count', action: 'set', label: 'Set the exact number' },
  { id: 'stop', action: 'stop', label: 'Stop counting this size' }
];

// The words for each reason in the stock history
export const REASONS = {
  order: 'Order', cancelled: 'Order cancelled', restock: 'New stock', return: 'Returned', 'sold outside': 'Sold outside',
  'sent to shop': 'Sent to a shop', gift: 'Gift or sample', 'own use': 'Own use or tester', damaged: 'Damaged or lost',
  count: 'Counted', stopped: 'Stopped counting', deleted: 'Product deleted'
};

export const signed = (n) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');
