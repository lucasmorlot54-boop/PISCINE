// =====================================================
// storage.js — Lecture / écriture localStorage
// Dépend de DEFAUTS défini dans calculs.js (chargé avant).
// =====================================================

const CLES = {
  reglages:     'piscine_reglages',
  historique1:  'piscine_historique_1',
  historique2:  'piscine_historique_2',
  active:       'piscine_active',
  // Ancienne clé V1 — utilisée uniquement pour la migration
  historiqueV1: 'piscine_historique',
};

// =====================================================
// Réglages (communs aux deux piscines)
// =====================================================

function getReglages() {
  try {
    const stocke = localStorage.getItem(CLES.reglages);
    return stocke ? { ...DEFAUTS, ...JSON.parse(stocke) } : { ...DEFAUTS };
  } catch {
    return { ...DEFAUTS };
  }
}

function sauvegarderReglages(reglages) {
  localStorage.setItem(CLES.reglages, JSON.stringify(reglages));
}

function reinitialiserReglages() {
  localStorage.removeItem(CLES.reglages);
}

// =====================================================
// Piscine active
// =====================================================

/** Retourne l'identifiant de la piscine active ('1' ou '2'). */
function getPiscineActive() {
  return localStorage.getItem(CLES.active) || '1';
}

/** Mémorise la piscine active dans localStorage. */
function setPiscineActive(id) {
  localStorage.setItem(CLES.active, id);
}

// =====================================================
// Historique (séparé par piscine)
// =====================================================

function _clePiscine(piscineId) {
  return piscineId === '2' ? CLES.historique2 : CLES.historique1;
}

/**
 * Migration silencieuse V1→V2 : copie l'ancien historique unique
 * vers la piscine 1 si la clé V1 existe encore.
 */
function _migrerV1() {
  const ancienne = localStorage.getItem(CLES.historiqueV1);
  if (!ancienne) return;
  if (!localStorage.getItem(CLES.historique1)) {
    localStorage.setItem(CLES.historique1, ancienne);
  }
  localStorage.removeItem(CLES.historiqueV1);
}

/**
 * Retourne l'historique de la piscine indiquée (plus récent en premier).
 * @param {string} piscineId - '1' ou '2'
 */
function getHistorique(piscineId) {
  try {
    const stocke = localStorage.getItem(_clePiscine(piscineId));
    return stocke ? JSON.parse(stocke) : [];
  } catch {
    return [];
  }
}

/**
 * Ajoute une mesure en tête de l'historique de la piscine indiquée.
 * @param {number} ph
 * @param {number} chlore
 * @param {'entretien'|'choc'} mode - stocké pour pouvoir recalculer le conseil
 * @param {string} piscineId
 */
function ajouterMesure(ph, chlore, mode, piscineId) {
  const historique = getHistorique(piscineId);
  historique.unshift({
    id: Date.now().toString(),
    date: new Date().toISOString(),
    ph,
    chlore,
    mode,
  });
  localStorage.setItem(_clePiscine(piscineId), JSON.stringify(historique));
}

/**
 * Supprime une mesure par son identifiant.
 * @param {string} id
 * @param {string} piscineId
 */
function supprimerMesure(id, piscineId) {
  const historique = getHistorique(piscineId).filter(m => m.id !== id);
  localStorage.setItem(_clePiscine(piscineId), JSON.stringify(historique));
}

// Migration exécutée une seule fois à chaque chargement de la page
_migrerV1();
