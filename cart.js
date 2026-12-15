export const MIN_QTY = 1;
export const MAX_QTY = 99;
export const FREE_SHIPPING_MIN = 30000;
export const SHIPPING_FEE = 3000;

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

export function toLines(cart, products) {
  return cart.map((entry) => {
    const product = products.find((item) => item.id === entry.productId);
    if (!product) {
      throw new Error(`알 수 없는 상품: ${String(entry.productId)}`);
    }
    return {
      productId: entry.productId,
      name: product.name,
      price: product.price,
      qty: entry.quantity,
    };
  });
}

export function total(lines) {
  return lines.reduce((sum, line) => {
    validateQuantity(line.qty);
    return sum + line.price * line.qty;
  }, 0);
}

export function shippingFee(subtotal) {
  if (subtotal === 0 || subtotal >= FREE_SHIPPING_MIN) {
    return 0;
  }
  return SHIPPING_FEE;
}

export function summarize(cart, products) {
  const subtotal = total(toLines(cart, products));
  const discount = 0;
  const shipping = shippingFee(subtotal);
  return { subtotal, discount, shipping, payable: subtotal - discount + shipping };
}
