import { filterProducts } from "./search.js?v=20261215";
import {
  MIN_QTY,
  MAX_QTY,
  addItem,
  setQuantity,
  removeItem,
  summarize,
} from "./cart.js";
import { loadCart, saveCart } from "./storage.js";

const productList = document.querySelector("#products");
const message = document.querySelector("#message");
const count = document.querySelector("#count");
const searchInput = document.querySelector("#search");
const resetButton = document.querySelector("#reset");
const cartList = document.querySelector("#cart");
const summary = document.querySelector("#summary");

const state = { cart: [] };
const priceFormatter = new Intl.NumberFormat("ko-KR");
let updateProducts = () => {};

resetButton.addEventListener("click", () => {
  searchInput.value = "";
});
searchInput.addEventListener("input", () => updateProducts());

function renderProducts(products, onAdd) {
  count.textContent = `상품 ${products.length}개`;
  const cards = products.map((product) => {
    const card = document.createElement("li");
    card.className = "product-card";

    const image = document.createElement("div");
    image.className = "product-image";

    const number = document.createElement("span");
    number.className = "product-number";
    number.textContent = product.id;
    image.append(number);

    if (typeof product.image === "string" && product.image.trim() !== "") {
      const picture = document.createElement("img");
      picture.className = "product-photo";
      picture.src = product.image;
      picture.alt = product.name;
      image.append(picture);
    } else {
      const icon = document.createElement("span");
      icon.className = "product-icon sparkle-icon";
      icon.setAttribute("aria-hidden", "true");
      image.append(icon);
    }

    const detail = document.createElement("div");
    detail.className = "product-detail";

    const category = document.createElement("p");
    category.className = "product-category";
    category.textContent = "EUNYUNYU GOODS";

    const name = document.createElement("h3");
    name.textContent = product.name;

    const description = document.createElement("p");
    description.className = "product-description";
    description.textContent = typeof product.description === "string"
      ? product.description
      : "";

    const price = document.createElement("p");
    price.className = "product-price";
    price.textContent = `${priceFormatter.format(product.price)}원`;

    const button = document.createElement("button");
    button.type = "button";
    button.className = "product-button";
    button.textContent = `${String(product.name ?? "")} 담기`;
    button.addEventListener("click", () => onAdd(product.id));
    detail.append(category, name, description, price, button);
    card.append(image, detail);
    return card;
  });

  productList.replaceChildren(...cards);
}

async function loadProducts() {
  try {
    const response = await fetch("./products.json?v=20261216");
    if (!response.ok) {
      message.textContent = `상품 데이터를 불러오지 못했습니다. (HTTP ${response.status})`;
      count.textContent = "상품 0개";
      productList.replaceChildren();
      return;
    }

    const originalProducts = await response.json();
    if (!Array.isArray(originalProducts)) {
      message.textContent = "상품 데이터 형식이 올바르지 않습니다.";
      count.textContent = "상품 0개";
      productList.replaceChildren();
      return;
    }

    const validProducts = originalProducts.filter(
      (product) => (
        product !== null
        && typeof product === "object"
        && Number.isInteger(product.price)
        && product.price >= 0
      )
    );
    const restoredCart = loadCart(localStorage, validProducts);
    state.cart = restoredCart.cart;

    if (validProducts.length === 0) {
      message.textContent = restoredCart.warning || "등록된 상품이 없습니다.";
      count.textContent = "상품 0개";
      productList.replaceChildren();
      return;
    }

    function showSearchMessage(productsToRender) {
      message.textContent = productsToRender.length === 0
        ? "검색 결과가 없습니다. 검색 초기화를 눌러 전체 상품을 보세요."
        : "";
    }

    function renderCart() {
      const rows = state.cart.map((item) => {
        const product = validProducts.find((entry) => entry.id === item.productId);
        if (!product) {
          return null;
        }
        const row = document.createElement("li");

        const description = document.createElement("span");
        description.textContent = `${product.name} ${priceFormatter.format(product.price)}원`;

        const label = document.createElement("label");
        label.textContent = `${product.name} 수량`;
        const quantity = document.createElement("input");
        quantity.type = "number";
        quantity.min = String(MIN_QTY);
        quantity.max = String(MAX_QTY);
        quantity.step = "1";
        quantity.value = String(item.quantity);
        quantity.addEventListener("change", () => {
          update(() => setQuantity(state.cart, item.productId, Number(quantity.value)));
        });
        label.append(quantity);

        const removeButton = document.createElement("button");
        removeButton.type = "button";
        removeButton.textContent = `${product.name} 삭제`;
        removeButton.addEventListener("click", () => {
          update(() => removeItem(state.cart, item.productId));
        });

        row.append(description, label, removeButton);
        return row;
      }).filter((row) => row !== null);

      cartList.replaceChildren(...rows);
      if (rows.length === 0) {
        summary.textContent = "장바구니가 비어 있습니다.";
        return;
      }
      const calculation = summarize(state.cart, validProducts);
      summary.textContent = `소계 ${priceFormatter.format(calculation.subtotal)}원 · 배송비 ${priceFormatter.format(calculation.shipping)}원 · 합계 ${priceFormatter.format(calculation.payable)}원`;
    }

    function update(change) {
      try {
        state.cart = change();
      } catch (error) {
        if (!(error instanceof RangeError)) {
          throw error;
        }
        message.textContent = `${error.message} (${MIN_QTY}~${MAX_QTY} 사이의 정수만 입력할 수 있습니다)`;
        renderCart();
        return;
      }

      saveCart(localStorage, state.cart);
      showSearchMessage(filterProducts(validProducts, searchInput.value));
      renderCart();
    }

    updateProducts = () => {
      const filteredProducts = filterProducts(validProducts, searchInput.value);
      if (filteredProducts.length === 0) {
        message.textContent = "검색 결과가 없습니다. 검색 초기화를 눌러 전체 상품을 보세요.";
        count.textContent = "상품 0개";
        productList.replaceChildren();
        return;
      }

      message.textContent = "";
      renderProducts(filteredProducts, (productId) => {
        update(() => addItem(state.cart, productId));
      });
    };

    resetButton.addEventListener("click", updateProducts);
    renderCart();
    updateProducts();
    if (restoredCart.warning) {
      message.textContent = restoredCart.warning;
    }
  } catch (error) {
    console.error("상품을 불러오는 중 오류가 발생했습니다.", error);
    message.textContent = "상품 데이터를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.";
    count.textContent = "상품 0개";
    productList.replaceChildren();
  }
}

loadProducts();
