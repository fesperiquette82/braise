// Listes de référence affichées dans l'onglet « Liste ».

// Dietary Inflammatory Index (Shivappa et al., 2014) : score d'effet inflammatoire
// global de chaque paramètre alimentaire. Positif = pro-inflammatoire.
// Valeurs recopiées de l'article : à vérifier dans son tableau 2 avant tout usage sérieux.
export const DII = [
  { name: "Graisses saturées", value: 0.373 },
  { name: "Graisses totales", value: 0.298 },
  { name: "Acides gras trans", value: 0.229 },
  { name: "Énergie (calories)", value: 0.18 },
  { name: "Cholestérol", value: 0.11 },
  { name: "Vitamine B12", value: 0.106 },
  { name: "Glucides", value: 0.097 },
  { name: "Fer", value: 0.032 },
  { name: "Protéines", value: 0.021 },
  { name: "Acides gras mono-insaturés", value: -0.009 },
  { name: "Romarin", value: -0.013 },
  { name: "Riboflavine (B2)", value: -0.068 },
  { name: "Thiamine (B1)", value: -0.098 },
  { name: "Thym, origan", value: -0.102 },
  { name: "Caféine", value: -0.11 },
  { name: "Poivre", value: -0.131 },
  { name: "Anthocyanidines", value: -0.131 },
  { name: "Safran", value: -0.14 },
  { name: "Oméga-6", value: -0.159 },
  { name: "Acide folique (B9)", value: -0.19 },
  { name: "Sélénium", value: -0.191 },
  { name: "Niacine (B3)", value: -0.246 },
  { name: "Alcool (modéré)", value: -0.278 },
  { name: "Oignon", value: -0.301 },
  { name: "Zinc", value: -0.313 },
  { name: "Acides gras polyinsaturés", value: -0.337 },
  { name: "Vitamine B6", value: -0.365 },
  { name: "Vitamine A", value: -0.401 },
  { name: "Ail", value: -0.412 },
  { name: "Flavan-3-ols (thé, cacao)", value: -0.415 },
  { name: "Vitamine E", value: -0.419 },
  { name: "Vitamine C", value: -0.424 },
  { name: "Oméga-3", value: -0.436 },
  { name: "Vitamine D", value: -0.446 },
  { name: "Gingembre", value: -0.453 },
  { name: "Flavonols", value: -0.467 },
  { name: "Magnésium", value: -0.484 },
  { name: "Thé vert ou noir", value: -0.536 },
  { name: "β-carotène", value: -0.584 },
  { name: "Isoflavones (soja)", value: -0.593 },
  { name: "Flavones", value: -0.616 },
  { name: "Fibres", value: -0.663 },
  { name: "Curcuma", value: -0.785 },
];

// Empirical Dietary Inflammatory Pattern (Tabung et al., 2016) : groupes d'aliments
// dont la consommation prédit le mieux les marqueurs inflammatoires (CRP, IL-6, TNF-R2)
// dans de grandes cohortes américaines. C'est un motif statistique, pas un verdict
// sur chaque aliment pris isolément.
export const EDIP = {
  pro: [
    "Viande transformée (charcuterie)",
    "Viande rouge",
    "Abats",
    "Poissons non gras",
    "Céréales raffinées (pain blanc, pâtes blanches…)",
    "Boissons sucrées",
    "Boissons « light » édulcorées",
    "Tomates",
    "Autres légumes (hors légumes verts à feuilles et jaune foncé)",
  ],
  anti: [
    "Légumes verts à feuilles",
    "Légumes jaune foncé (carotte, potiron, patate douce)",
    "Café",
    "Thé",
    "Bière (consommation modérée)",
    "Vin (consommation modérée)",
    "Jus de fruits",
    "Snacks salés",
    "Pizza",
  ],
  note: "Certains groupes surprennent (tomates côté pro, pizza côté anti) : l'EDIP reflète les habitudes de cohortes américaines et la façon dont ces aliments s'y combinent, pas un effet propre démontré.",
};
