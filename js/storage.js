// =====================================================
// storage.js — Lecture / écriture localStorage
// Dépend de DEFAUTS défini dans calculs.js (chargé avant).
// =====================================================

const CLES = {
  reglages: 'piscine_reglages',
  historique: 'piscine_historique',
};

/** Retourne les réglages stockés, fusionnés avec les valeurs par défaut. */
function getReglages() {
  try {
    const stocke = localStorage.getItem(CLES.reglages);
    return stocke ? { ...DEFAUTS, ...JSON.parse(stocke) } : { ...DEFAUTS };
  } catch {
    return { ...DEFAUTS };
  }
}

/** Persiste les réglages dans localStorage. */
function sauvegarderReglages(reglages) {
  localStorage.setItem(CLES.reglages, JSON.stringify(reglages));
}

/** Supprime les réglages (retour aux valeurs par défaut). */
function reinitialiserReglages() {
  localStorage.removeItem(CLES.reglages);
}

/** Retourne l'historique complet (du plus récent au plus ancien). */
function getHistorique() {
  try {
    const stocke = localStorage.getItem(CLES.historique);
    return stocke ? JSON.parse(stocke) : [];
  } catch {
    return [];
  }
}

/**
 * Ajoute une mesure en tête de l'historique.
 * @param {number} ph
 * @param {number} chlore
 */
function ajouterMesure(ph, chlore) {
  const historique = getHistorique();
  historique.unshift({
    id: Date.now().toString(),
    date: new Date().toISOString(),
    ph,
    chlore,
  });
  localStorage.setItem(CLES.historique, JSON.stringify(historique));
}

/**
 * Supprime une mesure par son identifiant.
 * @param {string} id
 */
function supprimerMesure(id) {
  const historique = getHistorique().filter(m => m.id !== id);
  localStorage.setItem(CLES.historique, JSON.stringify(historique));
}
