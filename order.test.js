import { strict as assert } from "node:assert";
import { test } from "node:test";
import {
  createDemoOrder,
  DEMO_ORDERS_KEY,
  loadDemoOrders,
  saveDemoOrders,
} from "./order.js";

const products = [
  { id: "P01", name: "머그컵", price: 12000 },
];

const demoOrder = createDemoOrder(
  [{ productId: "P01", quantity: 2 }],
  products,
  "DEMO-1",
  "2026-12-17T00:00:00.000Z"
);

function createStorage(value = null) {
  const values = new Map();
  if (value !== null) {
    values.set(DEMO_ORDERS_KEY, value);
  }
  return {
    values,
    getItem(key) {
      return values.has(key) ? values.get(key) : null;
    },
    setItem(key, storedValue) {
      values.set(key, String(storedValue));
    },
  };
}

test("테스트 주문은 공통 장바구니 가격과 배송비를 사용하고 개인정보를 포함하지 않는다", () => {
  assert.deepEqual(demoOrder, {
    id: "DEMO-1",
    createdAt: "2026-12-17T00:00:00.000Z",
    items: [{ productId: "P01", name: "머그컵", price: 12000, quantity: 2 }],
    subtotal: 24000,
    shipping: 3000,
    payable: 27000,
  });
  assert.equal(Object.hasOwn(demoOrder, "buyerName"), false);
  assert.equal(Object.hasOwn(demoOrder, "buyerPhone"), false);
  assert.equal(Object.hasOwn(demoOrder, "buyerAddress"), false);
});

test("테스트 주문을 브라우저 저장소에 저장하고 개인정보 필드를 제외한다", () => {
  const storage = createStorage();
  saveDemoOrders(storage, [{ ...demoOrder, buyerPhone: "010-0000-0000" }]);

  const saved = JSON.parse(storage.values.get(DEMO_ORDERS_KEY));
  assert.equal(saved[0].buyerPhone, undefined);
  assert.deepEqual(loadDemoOrders(storage), [demoOrder]);
});

test("손상되거나 잘못된 테스트 주문 데이터는 오류를 낸다", () => {
  assert.throws(() => loadDemoOrders(createStorage("{")), SyntaxError);
  assert.throws(
    () => loadDemoOrders(createStorage(JSON.stringify([{ ...demoOrder, payable: -1 }]))),
    /테스트 주문 형식이 올바르지 않습니다/
  );
});
