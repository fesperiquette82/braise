// Mon placard : épices, huiles, condiments… gardés sur le téléphone.
// Import et export au format Markdown, pour une note Obsidian.
import { normalizeText } from "./scoring.js";

const KEY = "douce.pantry.v1";

export const PANTRY_SUGGESTIONS = [
  "Huile d'olive", "Huile de colza", "Curcuma", "Poivre noir", "Gingembre", "Ail", "Oignon",
  "Cumin", "Cannelle", "Paprika", "Herbes de Provence", "Thym", "Romarin", "Persil", "Basilic",
  "Citron", "Moutarde", "Vinaigre de cidre", "Graines de lin", "Graines de sésame", "Noix", "Amandes",
  "Sel iodé", "Thé vert", "Chocolat noir",
];

const key = (s) => normalizeText(s).replace(/\s+/g, " ").trim();

/** Nettoie une ligne d'inventaire : liens Obsidian, étiquettes, mise en forme, précisions entre parenthèses. */
export function cleanItem(raw) {
  return String(raw || "")
    .replace(/\[\[([^\]|]*)\|([^\]]*)\]\]/g, "$2")
    .replace(/\[\[([^\]]*)\]\]/g, "$1")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/(^|\s)#[\p{L}\p{N}_/-]+/gu, " ")
    .replace(/[*_`~]/g, "")
    .replace(/\([^)]*\)/g, "")
    .replace(/\s+[:–—-]\s+.*$/, "")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^./, (c) => c.toUpperCase());
}

/**
 * Lit une note Markdown (Obsidian) : chaque élément de liste devient un article du placard.
 * Les tâches non cochées (« - [ ] … ») sont considérées comme à racheter, donc absentes.
 */
export function parsePantryMarkdown(md) {
  const items = [];
  const missing = [];
  let text = String(md || "");
  if (text.startsWith("---")) {
    const end = text.indexOf("\n---", 3);
    if (end > 0) text = text.slice(end + 4);
  }
  for (const line of text.split(/\r?\n/)) {
    const m = line.match(/^\s*(?:[-*+]|\d+[.)])\s+(?:\[([ xX])\]\s+)?(.+)$/);
    if (!m) continue;
    const name = cleanItem(m[2]);
    if (!name || name.length > 60) continue;
    (m[1] === " " ? missing : items).push(name);
  }
  const dedup = (list) => [...new Map(list.map((n) => [key(n), n])).values()];
  return { items: dedup(items), missing: dedup(missing) };
}

export function pantryToMarkdown(items, date = new Date()) {
  const day = date.toISOString().slice(0, 10);
  return `---\nmis-a-jour: ${day}\nsource: Douce Assiette\n---\n# Placard\n\nCochez ce que vous avez ; décochez ce qui est à racheter.\n\n`
    + items.map((n) => `- [x] ${n}`).join("\n") + "\n";
}

const read = () => { try { const v = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(v) ? v : []; } catch { return []; } };
const write = (v) => localStorage.setItem(KEY, JSON.stringify(v));

export const pantry = {
  all: read,
  has: (name) => read().some((n) => key(n) === key(name)),
  add(names) {
    const cur = read();
    const seen = new Set(cur.map(key));
    for (const raw of [].concat(names)) {
      const n = cleanItem(raw);
      if (n && !seen.has(key(n))) { cur.push(n); seen.add(key(n)); }
    }
    write(cur);
    return cur;
  },
  remove(name) { write(read().filter((n) => key(n) !== key(name))); },
  clear() { write([]); },
};
