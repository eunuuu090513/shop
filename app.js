import { filterProducts } from "./search.js";

const productList = document.querySelector("#products");
let message = document.querySelector("#message");
const searchInput = document.querySelector("#search");
const resetButton = document.querySelector("#reset");

if (!message) {
  message = document.createElement("p");
  message.id = "message";
  message.setAttribute("role", "status");
  productList.before(message);
}

const photoFiles = {
  P01: "mug_photo.png",
  P02: "pouch_photo.png",
  P03: "desk_scene.png",
};
const priceFormatter = new Intl.NumberFormat("ko-KR");

function renderProducts(products) {
  const cards = products
    .filter((product) => (
      product !== null
      && typeof product === "object"
      && Number.isInteger(product.price)
      && product.price >= 0
    ))
    .map((product) => {
      const card = document.createElement("li");
      card.className = "product-card";

      const image = document.createElement("div");
      image.className = "product-image";

      const number = document.createElement("span");
      number.className = "product-number";
      number.textContent = product.id;

      image.append(number);
      const photoFile = photoFiles[product.id];
      if (photoFile) {
        const picture = document.createElement("img");
        picture.className = "product-photo";
        picture.src = `images/${photoFile}`;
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

      detail.append(category, name, price);
      card.append(image, detail, button);
      return card;
    });

  if (cards.length === 0) {
    message.textContent = "등록된 상품이 없습니다.";
    productList.replaceChildren();
    return;
  }

  message.textContent = "";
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

    renderProducts(originalProducts);

    searchInput.addEventListener("input", () => {
      const filteredProducts = filterProducts(originalProducts, searchInput.value);
      if (filteredProducts.length === 0) {
        message.textContent = "검색 결과가 없습니다. 검색 초기화를 눌러 전체 상품을 보세요.";
        productList.replaceChildren();
        return;
      }

      renderProducts(filteredProducts);
    });

    resetButton.addEventListener("click", () => {
      searchInput.value = "";
      message.textContent = "";
      renderProducts(originalProducts);
    });
  } catch (error) {
    console.error("상품을 불러오는 중 오류가 발생했습니다.", error);
    message.textContent = "상품 데이터를 불러오지 못했습니다.";
    productList.replaceChildren();
  }
}

loadProducts();
