const CART_KEY = "techgear-cart";

const defaultProducts = [
  { id: "p1", name: "Corsair Vengeance RGB DDR5", price: 129.99, qty: 2 },
  { id: "p2", name: "AMD Ryzen 7 7800X3D", price: 449.0, qty: 1 }
];

const autocompleteCatalog = [
  { name: "Ryzen 7 7800X3D", category: "CPU" },
  { name: "Ryzen 9 7950X", category: "CPU" },
  { name: "Ryzen 5 5600X", category: "CPU" },
  { name: "RTX 4080", category: "GPU" },
  { name: "Corsair 32GB DDR5", category: "RAM" },
  { name: "Samsung 990 PRO 2TB", category: "SSD" }
];

function loadCart() {
  const raw = localStorage.getItem(CART_KEY);
  if (!raw) {
    localStorage.setItem(CART_KEY, JSON.stringify(defaultProducts));
    return [...defaultProducts];
  }

  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [...defaultProducts];
  } catch {
    return [...defaultProducts];
  }
}

function saveCart(cart) {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
}

function cartItemsCount(cart) {
  return cart.reduce((sum, item) => sum + Number(item.qty || 0), 0);
}

function updateCartBadges() {
  const cart = loadCart();
  const count = cartItemsCount(cart);
  document.querySelectorAll(".js-cart-count").forEach((badge) => {
    badge.textContent = String(count);
    badge.style.display = count > 0 ? "grid" : "none";
  });
}

function setupAddToCartButtons() {
  const buttons = document.querySelectorAll(".js-add-to-cart");
  if (!buttons.length) return;

  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.productId;
      const name = btn.dataset.productName;
      const price = Number(btn.dataset.productPrice || 0);
      if (!id || !name || !price) return;

      const cart = loadCart();
      const existing = cart.find((item) => item.id === id);
      if (existing) {
        existing.qty += 1;
      } else {
        cart.push({ id, name, price, qty: 1 });
      }

      saveCart(cart);
      updateCartBadges();
      btn.classList.add("is-added");
      setTimeout(() => btn.classList.remove("is-added"), 350);
    });
  });
}

function formatMoney(value) {
  return `$${value.toFixed(2)}`;
}

function setupCartPage() {
  const cartTable = document.querySelector(".js-cart-table");
  if (!cartTable) return;

  let cart = loadCart();

  const rows = Array.from(cartTable.querySelectorAll("tr[data-cart-id]"));
  rows.forEach((row) => {
    const id = row.dataset.cartId;
    const stored = cart.find((item) => item.id === id);
    if (!stored) return;

    const qtyInput = row.querySelector(".js-qty-input");
    const subtotalCell = row.querySelector(".js-row-subtotal");

    const renderRow = () => {
      if (qtyInput) qtyInput.value = String(stored.qty);
      if (subtotalCell) subtotalCell.textContent = formatMoney(stored.qty * stored.price);
    };

    row.querySelectorAll(".js-qty-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const action = btn.dataset.action;
        if (action === "plus") stored.qty += 1;
        if (action === "minus") stored.qty = Math.max(1, stored.qty - 1);
        renderRow();
        saveCart(cart);
        renderCartSummary(cart);
        updateCartBadges();
      });
    });

    const removeBtn = row.querySelector(".js-remove-item");
    if (removeBtn) {
      removeBtn.addEventListener("click", () => {
        cart = cart.filter((item) => item.id !== id);
        saveCart(cart);
        row.remove();
        renderCartSummary(cart);
        updateCartBadges();
      });
    }

    renderRow();
  });

  renderCartSummary(cart);
}

function renderCartSummary(cart) {
  const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  const shipping = cart.length ? 15 : 0;
  const total = subtotal + shipping;

  const subtotalNode = document.querySelector(".js-summary-subtotal");
  const shippingNode = document.querySelector(".js-summary-shipping");
  const totalNode = document.querySelector(".js-summary-total");
  const itemsNode = document.querySelector(".js-summary-items");

  if (subtotalNode) subtotalNode.textContent = formatMoney(subtotal);
  if (shippingNode) shippingNode.textContent = formatMoney(shipping);
  if (totalNode) totalNode.textContent = formatMoney(total);
  if (itemsNode) itemsNode.textContent = String(cartItemsCount(cart));
}

function setupCatalogFilters() {
  const catalogRoot = document.querySelector(".js-catalog-root");
  if (!catalogRoot) return;

  const cards = Array.from(catalogRoot.querySelectorAll(".js-product-card"));
  const minPriceInput = document.querySelector(".js-filter-price");
  const minPriceLabel = document.querySelector(".js-price-label");
  const resultCount = document.querySelector(".js-results-count");

  const filterCheckboxes = Array.from(document.querySelectorAll(".js-filter-checkbox"));

  const applyFilters = () => {
    const minPrice = Number(minPriceInput?.value || 0);
    if (minPriceLabel) minPriceLabel.textContent = `$${minPrice}`;

    const groups = {
      category: new Set(),
      brand: new Set(),
      rgb: new Set()
    };

    filterCheckboxes.forEach((cb) => {
      if (cb.checked) groups[cb.dataset.group].add(cb.value);
    });

    let visible = 0;
    cards.forEach((card) => {
      const price = Number(card.dataset.price || 0);
      const category = card.dataset.category;
      const brand = card.dataset.brand;
      const rgb = card.dataset.rgb;

      const passPrice = price >= minPrice;
      const passCategory = !groups.category.size || groups.category.has(category);
      const passBrand = !groups.brand.size || groups.brand.has(brand);
      const passRgb = !groups.rgb.size || groups.rgb.has(rgb);

      const show = passPrice && passCategory && passBrand && passRgb;
      card.style.display = show ? "flex" : "none";
      if (show) visible += 1;
    });

    if (resultCount) resultCount.textContent = String(visible);
  };

  minPriceInput?.addEventListener("input", applyFilters);
  filterCheckboxes.forEach((cb) => cb.addEventListener("change", applyFilters));
  applyFilters();
}

function setupAutocomplete() {
  const wrappers = document.querySelectorAll(".js-autocomplete");
  wrappers.forEach((wrap) => {
    const input = wrap.querySelector(".js-autocomplete-input");
    const list = wrap.querySelector(".js-autocomplete-list");
    if (!input || !list) return;

    const render = (term) => {
      const q = term.trim().toLowerCase();
      if (!q) {
        list.classList.remove("is-open");
        list.innerHTML = "";
        return;
      }

      const matches = autocompleteCatalog.filter((item) =>
        item.name.toLowerCase().includes(q)
      ).slice(0, 6);

      if (!matches.length) {
        list.classList.remove("is-open");
        list.innerHTML = "";
        return;
      }

      list.innerHTML = matches
        .map(
          (item) =>
            `<button class="autocomplete-item" type="button" data-value="${item.name}"><span>${item.name}</span><span>${item.category}</span></button>`
        )
        .join("");
      list.classList.add("is-open");
    };

    input.addEventListener("input", () => render(input.value));

    list.addEventListener("click", (event) => {
      const target = event.target.closest(".autocomplete-item");
      if (!target) return;
      input.value = target.dataset.value || "";
      list.classList.remove("is-open");
      list.innerHTML = "";
    });

    document.addEventListener("click", (event) => {
      if (!wrap.contains(event.target)) {
        list.classList.remove("is-open");
      }
    });
  });
}

function setupAccountTabs() {
  const tabLinks = Array.from(document.querySelectorAll(".js-tab-link"));
  const panels = Array.from(document.querySelectorAll(".js-tab-panel"));
  if (!tabLinks.length || !panels.length) return;

  const activate = (target) => {
    tabLinks.forEach((link) => {
      link.classList.toggle("is-active", link.dataset.tabTarget === target);
    });
    panels.forEach((panel) => {
      panel.classList.toggle("is-hidden", panel.dataset.tabPanel !== target);
    });
  };

  tabLinks.forEach((link) => {
    link.addEventListener("click", (event) => {
      if (link.getAttribute("href") === "#") event.preventDefault();
      activate(link.dataset.tabTarget);
    });
  });
}

function setupFaqToggles() {
  document.querySelectorAll(".js-faq-toggle").forEach((btn) => {
    btn.addEventListener("click", () => {
      const answer = btn.closest(".faq-item")?.querySelector(".faq-answer");
      if (!answer) return;
      answer.classList.toggle("is-hidden");
    });
  });
}

document.addEventListener("DOMContentLoaded", () => {
  updateCartBadges();
  setupAddToCartButtons();
  setupCartPage();
  setupCatalogFilters();
  setupAutocomplete();
  setupAccountTabs();
  setupFaqToggles();
});
