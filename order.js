import { filterProducts } from "./search.js";
import {
  MAX_QTY,
  MIN_QTY,
  addItem,
  removeItem,
  setQuantity,
  summarize,
  toLines,
} from "./cart.js";
import { loadCart, saveCart } from "./storage.js";

export const DEMO_ORDERS_KEY = "eunyunyu-demo-orders";

function isDemoOrder(order) {
  return order !== null
    && typeof order === "object"
    && typeof order.id === "string"
    && order.id.length > 0
    && typeof order.createdAt === "string"
    && Number.isFinite(Date.parse(order.createdAt))
    && Array.isArray(order.items)
    && order.items.every((item) => (
      item !== null
      && typeof item === "object"
      && typeof item.productId === "string"
      && typeof item.name === "string"
      && Number.isInteger(item.price)
      && item.price >= 0
      && Number.isInteger(item.quantity)
      && item.quantity >= MIN_QTY
      && item.quantity <= MAX_QTY
    ))
    && Number.isInteger(order.subtotal)
    && order.subtotal >= 0
    && Number.isInteger(order.shipping)
    && order.shipping >= 0
    && Number.isInteger(order.payable)
    && order.payable >= 0;
}

function sanitizeDemoOrder(order) {
  return {
    id: order.id,
    createdAt: order.createdAt,
    items: order.items.map(({ productId, name, price, quantity }) => ({
      productId,
      name,
      price,
      quantity,
    })),
    subtotal: order.subtotal,
    shipping: order.shipping,
    payable: order.payable,
  };
}

export function createDemoOrder(cart, products, id, createdAt = new Date().toISOString()) {
  if (!Array.isArray(cart) || cart.length === 0) {
    throw new RangeError("장바구니가 비어 있습니다.");
  }
  if (typeof id !== "string" || id.length === 0 || !Number.isFinite(Date.parse(createdAt))) {
    throw new TypeError("테스트 주문 정보가 올바르지 않습니다.");
  }

  const lines = toLines(cart, products);
  const totals = summarize(cart, products);
  return {
    id,
    createdAt,
    items: lines.map(({ productId, name, price, qty }) => ({
      productId,
      name,
      price,
      quantity: qty,
    })),
    subtotal: totals.subtotal,
    shipping: totals.shipping,
    payable: totals.payable,
  };
}

export function loadDemoOrders(storage) {
  const saved = storage.getItem(DEMO_ORDERS_KEY);
  if (saved === null) {
    return [];
  }
  const orders = JSON.parse(saved);
  if (!Array.isArray(orders) || !orders.every(isDemoOrder)) {
    throw new TypeError("저장된 테스트 주문 형식이 올바르지 않습니다.");
  }
  return orders.map(sanitizeDemoOrder);
}

export function saveDemoOrders(storage, orders) {
  if (!Array.isArray(orders) || !orders.every(isDemoOrder)) {
    throw new TypeError("저장할 테스트 주문 형식이 올바르지 않습니다.");
  }
  storage.setItem(DEMO_ORDERS_KEY, JSON.stringify(orders.map(sanitizeDemoOrder)));
}

function initializePage() {
  const searchInput = document.querySelector("#searchInput");
  const resetSearchButton = document.querySelector("#resetSearchBtn");
  const productCount = document.querySelector("#productCount");
  const productsList = document.querySelector("#productsList");
  const cartList = document.querySelector("#cartList");
  const cartSummary = document.querySelector("#cartSummary");
  const orderForm = document.querySelector("#orderForm");
  const ordersList = document.querySelector("#ordersList");
  const pageStatus = document.querySelector("#pageStatus");
  const priceFormatter = new Intl.NumberFormat("ko-KR");
  const state = {
    products: [],
    cart: [],
    orders: [],
    canSaveCart: true,
    canSaveOrders: true,
  };

  function setStatus(message, isError = false) {
    pageStatus.textContent = message;
    pageStatus.dataset.error = String(isError);
  }

  function renderProducts() {
    const filtered = filterProducts(state.products, searchInput.value);
    productCount.textContent = `상품 ${filtered.length}개`;
    if (filtered.length === 0) {
      const empty = document.createElement("p");
      empty.className = "empty-msg";
      empty.textContent = "검색어에 맞는 상품이 없어요.";
      productsList.replaceChildren(empty);
      return;
    }

    const cards = filtered.map((product) => {
      const card = document.createElement("article");
      card.className = "product-card";
      const image = document.createElement("img");
      image.src = product.image;
      image.alt = product.name;
      image.loading = "lazy";

      const details = document.createElement("div");
      details.className = "product-detail";
      const name = document.createElement("span");
      name.className = "product-name";
      name.textContent = product.name;
      const description = document.createElement("p");
      description.className = "product-description";
      description.textContent = typeof product.description === "string"
        ? product.description
        : "";
      const price = document.createElement("span");
      price.className = "product-price";
      price.textContent = `${priceFormatter.format(product.price)}원`;
      const addButton = document.createElement("button");
      addButton.type = "button";
      addButton.className = "button button-primary";
      addButton.textContent = "장바구니에 담기";
      addButton.disabled = !state.canSaveCart;
      addButton.addEventListener("click", () => {
        updateCart(() => addItem(state.cart, product.id));
      });
      details.append(name, description, price, addButton);
      card.append(image, details);
      return card;
    });
    productsList.replaceChildren(...cards);
  }

  function renderCart() {
    const rows = state.cart.map((item) => {
      const product = state.products.find((entry) => entry.id === item.productId);
      if (!product) {
        return null;
      }

      const row = document.createElement("li");
      row.className = "cart-row";
      const info = document.createElement("div");
      info.className = "cart-info";
      const name = document.createElement("span");
      name.className = "cart-name";
      name.textContent = product.name;
      const price = document.createElement("span");
      price.className = "cart-price";
      price.textContent = `${priceFormatter.format(product.price)}원 × ${item.quantity}개 = ${priceFormatter.format(product.price * item.quantity)}원`;
      info.append(name, price);

      const controls = document.createElement("div");
      controls.className = "cart-controls";
      const quantity = document.createElement("input");
      quantity.type = "number";
      quantity.min = String(MIN_QTY);
      quantity.max = String(MAX_QTY);
      quantity.step = "1";
      quantity.value = String(item.quantity);
      quantity.setAttribute("aria-label", `${product.name} 수량`);
      quantity.disabled = !state.canSaveCart;
      quantity.addEventListener("change", () => {
        updateCart(() => setQuantity(state.cart, product.id, Number(quantity.value)));
      });
      const removeButton = document.createElement("button");
      removeButton.type = "button";
      removeButton.className = "button button-secondary";
      removeButton.textContent = "삭제";
      removeButton.disabled = !state.canSaveCart;
      removeButton.addEventListener("click", () => {
        updateCart(() => removeItem(state.cart, product.id));
      });
      controls.append(quantity, removeButton);
      row.append(info, controls);
      return row;
    }).filter((row) => row !== null);

    if (rows.length === 0) {
      const empty = document.createElement("li");
      empty.className = "empty-msg";
      empty.textContent = "장바구니가 비어 있어요. 상품을 골라보세요.";
      cartList.replaceChildren(empty);
      cartSummary.textContent = "소계 0원 · 배송비 0원 · 합계 0원";
      return;
    }

    cartList.replaceChildren(...rows);
    const totals = summarize(state.cart, state.products);
    cartSummary.textContent = `소계 ${priceFormatter.format(totals.subtotal)}원 · 배송비 ${priceFormatter.format(totals.shipping)}원 · 합계 ${priceFormatter.format(totals.payable)}원`;
  }

  function renderOrders() {
    if (state.orders.length === 0) {
      const empty = document.createElement("p");
      empty.className = "empty-msg";
      empty.textContent = "아직 테스트 주문이 없습니다.";
      ordersList.replaceChildren(empty);
      return;
    }

    const cards = state.orders.map((order) => {
      const card = document.createElement("article");
      card.className = "order-item";
      const header = document.createElement("div");
      header.className = "order-item-header";
      const id = document.createElement("strong");
      id.textContent = `주문번호 ${order.id}`;
      const date = document.createElement("time");
      date.dateTime = order.createdAt;
      date.textContent = new Intl.DateTimeFormat("ko-KR", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(new Date(order.createdAt));
      header.append(id, date);

      const items = document.createElement("ul");
      for (const item of order.items) {
        const line = document.createElement("li");
        line.textContent = `${item.name} ${item.quantity}개 · ${priceFormatter.format(item.price * item.quantity)}원`;
        items.append(line);
      }
      const total = document.createElement("p");
      total.className = "order-total";
      total.textContent = `소계 ${priceFormatter.format(order.subtotal)}원 · 배송비 ${priceFormatter.format(order.shipping)}원 · 합계 ${priceFormatter.format(order.payable)}원`;
      card.append(header, items, total);
      return card;
    });
    ordersList.replaceChildren(...cards);
  }

  function updateCart(change) {
    let nextCart;
    try {
      nextCart = change();
    } catch (error) {
      if (!(error instanceof RangeError)) {
        throw error;
      }
      setStatus(`${error.message} (${MIN_QTY}~${MAX_QTY} 사이의 정수만 입력할 수 있습니다)`, true);
      renderCart();
      return;
    }

    try {
      saveCart(localStorage, nextCart);
    } catch (error) {
      console.error("장바구니 저장에 실패했습니다.", error);
      setStatus("장바구니를 저장하지 못했습니다. 브라우저 저장 공간을 확인해 주세요.", true);
      return;
    }
    state.cart = nextCart;
    renderCart();
    setStatus("");
  }

  function submitDemoOrder(event) {
    event.preventDefault();
    if (!state.canSaveOrders || !state.canSaveCart) {
      setStatus("브라우저 저장소를 사용할 수 없어 테스트 주문을 저장하지 못합니다.", true);
      return;
    }
    if (state.cart.length === 0) {
      setStatus("장바구니에 상품을 먼저 담아주세요.", true);
      return;
    }

    const order = createDemoOrder(
      state.cart,
      state.products,
      `DEMO-${crypto.randomUUID().slice(0, 8).toUpperCase()}`
    );
    const nextOrders = [order, ...state.orders];
    try {
      saveDemoOrders(localStorage, nextOrders);
    } catch (error) {
      console.error("테스트 주문 저장에 실패했습니다.", error);
      setStatus("테스트 주문을 저장하지 못했습니다. 브라우저 저장 공간을 확인해 주세요.", true);
      return;
    }

    state.orders = nextOrders;
    let cartCleared = true;
    try {
      saveCart(localStorage, []);
    } catch (error) {
      cartCleared = false;
      console.error("주문 후 장바구니를 비우지 못했습니다.", error);
    }
    state.cart = [];
    orderForm.reset();
    renderCart();
    renderOrders();
    setStatus(cartCleared
      ? "테스트 주문이 이 브라우저에 저장됐습니다. 실제 주문이나 결제는 진행되지 않았습니다."
      : "테스트 주문 요약은 저장됐지만 장바구니를 비우지 못했습니다. 페이지를 새로고침하지 마세요.",
    !cartCleared);
  }

  searchInput.addEventListener("input", renderProducts);
  resetSearchButton.addEventListener("click", () => {
    searchInput.value = "";
    renderProducts();
  });
  orderForm.addEventListener("submit", submitDemoOrder);

  async function loadPage() {
    let response;
    let products;
    try {
      response = await fetch("./products.json?v=20261216");
      if (!response.ok) {
        throw new Error(`상품 데이터를 불러오지 못했습니다. (HTTP ${response.status})`);
      }
      products = await response.json();
    } catch (error) {
      console.error("상품을 불러오는 중 오류가 발생했습니다.", error);
      setStatus(error.message || "상품 데이터를 불러오지 못했습니다.", true);
      productCount.textContent = "상품 0개";
      productsList.replaceChildren();
      orderForm.querySelector("button[type='submit']").disabled = true;
      return;
    }

    if (!Array.isArray(products)) {
      setStatus("상품 데이터 형식이 올바르지 않습니다.", true);
      productCount.textContent = "상품 0개";
      orderForm.querySelector("button[type='submit']").disabled = true;
      return;
    }
    state.products = products.filter((product) => (
      product !== null
      && typeof product === "object"
      && typeof product.id === "string"
      && typeof product.name === "string"
      && typeof product.image === "string"
      && Number.isInteger(product.price)
      && product.price >= 0
    ));

    try {
      const restored = loadCart(localStorage, state.products);
      state.cart = restored.cart;
      if (restored.warning) {
        setStatus(restored.warning, true);
      }
    } catch (error) {
      state.canSaveCart = false;
      console.error("장바구니를 불러오지 못했습니다.", error);
      setStatus("장바구니 저장소를 사용할 수 없습니다.", true);
    }

    try {
      state.orders = loadDemoOrders(localStorage);
    } catch (error) {
      state.canSaveOrders = false;
      console.error("테스트 주문 내역을 불러오지 못했습니다.", error);
      setStatus("테스트 주문 내역을 불러오지 못했습니다. 저장 데이터 형식을 확인해 주세요.", true);
    }

    orderForm.querySelector("button[type='submit']").disabled = (
      !state.canSaveCart || !state.canSaveOrders
    );
    renderProducts();
    renderCart();
    renderOrders();
  }

  loadPage();
}

if (typeof document !== "undefined") {
  initializePage();
}
