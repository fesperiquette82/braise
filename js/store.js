// Panier et historique, conservés dans le navigateur (localStorage).

const BASKET_KEY = "braise.basket.v1";
const HISTORY_KEY = "braise.history.v1";
const HISTORY_MAX = 40;

const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const write = (k, v) => localStorage.setItem(k, JSON.stringify(v));

// Un élément garde un instantané du produit pour fonctionner hors ligne.
export function snapshot(product, result, name) {
  return {
    code: product.code,
    name,
    brand: (product.brands || "").split(",")[0].trim(),
    image: product.image_front_small_url || product.image_front_url || "",
    score: result.score,
    factors: result.factors,
  };
}

export const basket = {
  all: () => read(BASKET_KEY, []),
  add(item) {
    const items = basket.all();
    const found = items.find((i) => i.code === item.code);
    if (found) found.qty = (found.qty || 1) + 1;
    else items.push({ ...item, qty: 1, addedAt: Date.now() });
    write(BASKET_KEY, items);
    return items;
  },
  setQty(code, qty) {
    let items = basket.all();
    if (qty <= 0) items = items.filter((i) => i.code !== code);
    else items = items.map((i) => (i.code === code ? { ...i, qty } : i));
    write(BASKET_KEY, items);
    return items;
  },
  has: (code) => basket.all().some((i) => i.code === code),
  clear: () => write(BASKET_KEY, []),
};

export const history = {
  all: () => read(HISTORY_KEY, []),
  push(item) {
    const items = history.all().filter((i) => i.code !== item.code);
    items.unshift({ ...item, at: Date.now() });
    write(HISTORY_KEY, items.slice(0, HISTORY_MAX));
  },
  clear: () => write(HISTORY_KEY, []),
};
