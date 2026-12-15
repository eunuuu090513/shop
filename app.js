import { filterProducts } from "./search.js";

const productList = document.querySelector("#products");
const message = document.querySelector("#message");
const searchInput = document.querySelector("#search");
const resetButton = document.querySelector("#reset");
const cartSummary = document.querySelector("#cart-summary");

const priceFormatter = new Intl.NumberFormat("ko-KR");
const cart = [{ productId: "P01", quantity: 2 }];
const productsById = new Map();

resetButton.addEventListener("click", () => {
  searchInput.value = "";
});

function updateCartSummary() {
  const items = cart
    .filter((item) => item.quantity > 0)
    .map((item) => {
      const product = productsById.get(item.productId);
      const name = product?.name ?? item.productId;
      return `${name} ${item.quantity}개`;
    });

  cartSummary.textContent = items.length > 0
    ? `장바구니: ${items.join(" · ")}`
    : "장바구니가 비어 있습니다.";
}

function addToCart(productId) {
  const item = cart.find((cartItem) => cartItem.productId === productId);
  if (item) {
    item.quantity += 1;
  } else {
    cart.push({ productId, quantity: 1 });
  }
  updateCartSummary();
}

function renderProducts(products) {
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
      icon.className = "product-icon";
      icon.textContent = "✳";
      icon.setAttribute("aria-hidden", "true");
      image.append(icon);
    }

    const detail = document.createElement("div");
    detail.className = "product-detail";

    const category = document.createElement("p");
    category.className = "product-category";
    category.textContent = "BARAM EVERYDAY";

    const name = document.createElement("h3");
    name.textContent = product.name;

    const price = document.createElement("p");
    price.className = "product-price";
    price.textContent = `${priceFormatter.format(product.price)}원`;

    const button = document.createElement("button");
    button.type = "button";
    button.className = "product-button";
    button.textContent = `${String(product.name ?? "")} 담기`;
    button.addEventListener("click", () => addToCart(product.id));

    detail.append(category, name, price, button);
    card.append(image, detail);
    return card;
  });

  productList.replaceChildren(...cards);
}

async function loadProducts() {
  try {
    const response = await fetch("./products.json");
    if (!response.ok) {
      message.textContent = `상품 데이터를 불러오지 못했습니다. (HTTP ${response.status})`;
      productList.replaceChildren();
      return;
    }

    const originalProducts = await response.json();
    if (!Array.isArray(originalProducts)) {
      message.textContent = "상품 데이터 형식이 올바르지 않습니다.";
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

    if (validProducts.length === 0) {
      message.textContent = "등록된 상품이 없습니다.";
      productList.replaceChildren();
      return;
    }

    productsById.clear();
    validProducts.forEach((product) => productsById.set(product.id, product));
    updateCartSummary();

    function updateProducts() {
      const filteredProducts = filterProducts(validProducts, searchInput.value);
      if (filteredProducts.length === 0) {
        message.textContent = "검색 결과가 없습니다. 검색 초기화를 눌러 전체 상품을 보세요.";
        productList.replaceChildren();
        return;
      }

      message.textContent = "";
      renderProducts(filteredProducts);
    }

    searchInput.addEventListener("input", updateProducts);
    resetButton.addEventListener("click", updateProducts);
    updateProducts();
  } catch (error) {
    console.error("상품을 불러오는 중 오류가 발생했습니다.", error);
    message.textContent = "상품 데이터를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.";
    productList.replaceChildren();
  }
}

loadProducts();
