export const MIN_QTY = 1;
export const MAX_QTY = 99;

export function isValidQuantity(qty) {
  return Number.isInteger(qty) && qty >= MIN_QTY && qty <= MAX_QTY;
}

function validateQuantity(qty) {
  if (!isValidQuantity(qty)) {
    throw new RangeError(`허용되지 않는 수량: ${String(qty)}`);
  }
}

export function addItem(cart, productId, qty = 1) {
  validateQuantity(qty);
  const item = cart.find((entry) => entry.productId === productId);
  if (!item) {
    return [...cart, { productId, quantity: qty }];
  }

  const quantity = item.quantity + qty;
  validateQuantity(quantity);
  return cart.map((entry) => (
    entry.productId === productId ? { ...entry, quantity } : entry
  ));
}

export function setQuantity(cart, productId, qty) {
  validateQuantity(qty);
  return cart.map((entry) => (
    entry.productId === productId ? { ...entry, quantity: qty } : entry
  ));
}

export function removeItem(cart, productId) {
  return cart.filter((entry) => entry.productId !== productId);
}
