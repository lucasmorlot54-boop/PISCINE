// =====================================================
// calculs.js — Logique pure de calcul
// Aucun accès au DOM ni à localStorage.
// Toutes les fonctions sont testables indépendamment.
// =====================================================

/** Valeurs par défaut (partagées avec storage.js chargé après) */
const DEFAUTS = {
  volume: 45,         // m³
  phMin: 7.0,
  phMax: 7.4,
  chloreMin: 1,       // mg/L
  chloreMax: 3,       // mg/L
  dosePHPlus: 10,     // g/m³ par 0,1 de variation de pH
  dosePHMoins: 10,
};

/**
 * Calcule la correction de pH à apporter.
 * @param {number} phMesure - valeur mesurée
 * @param {object} reglages - réglages utilisateur (volume, phMin, phMax, doses)
 * @returns {{ action: 'plus'|'moins'|'ok', dose: number, message: string }}
 */
function calculerPH(phMesure, reglages) {
  const { phMin, phMax, dosePHPlus, dosePHMoins, volume } = reglages;

  if (phMesure < phMin) {
    const ecart = phMin - phMesure;
    const dose = Math.round((ecart / 0.1) * dosePHPlus * volume);
    return {
      action: 'plus',
      dose,
      message: `Ajouter environ ${dose} g de pH+`,
    };
  }

  if (phMesure > phMax) {
    const ecart = phMesure - phMax;
    const dose = Math.round((ecart / 0.1) * dosePHMoins * volume);
    return {
      action: 'moins',
      dose,
      message: `Ajouter environ ${dose} g de pH−`,
    };
  }

  return {
    action: 'ok',
    dose: 0,
    message: 'pH dans la plage cible. Aucune correction nécessaire.',
  };
}

/**
 * Donne un conseil qualitatif pour les galets de chlore.
 * Pas de dosage au gramme — dissolution lente, ajustement par l'utilisateur.
 * @param {number} chloreMesure - chlore libre mesuré en mg/L
 * @param {object} reglages
 * @returns {{ statut: 'bas'|'ok'|'haut', conseil: string }}
 */
function conseilChlore(chloreMesure, reglages) {
  const { chloreMin, chloreMax, volume } = reglages;

  if (chloreMesure < chloreMin) {
    // Nombre de galets indicatif selon le volume du bassin
    const galets = volume <= 25 ? 1 : volume <= 60 ? 2 : 3;
    return {
      statut: 'bas',
      conseil: `Chlore insuffisant. Vérifiez le panier : s'il est vide ou presque vide, ajoutez ${galets} galet(s). Adaptez selon la chaleur et la fréquentation.`,
    };
  }

  if (chloreMesure > chloreMax) {
    return {
      statut: 'haut',
      conseil: "Chlore élevé. N'ajoutez pas de galets. Laissez agir le soleil et revérifiez dans 24 à 48 h.",
    };
  }

  return {
    statut: 'ok',
    conseil: 'Chlore dans la plage cible. Surveillez le niveau des galets dans le panier.',
  };
}

/**
 * Calcule le nombre de jours écoulés depuis la dernière mesure.
 * @param {Array} historique - tableau trié du plus récent au plus ancien
 * @returns {number} - nombre de jours (Infinity si aucune mesure)
 */
function joursDepuisDerniereMesure(historique) {
  if (!historique || historique.length === 0) return Infinity;
  const dateDerniere = new Date(historique[0].date).getTime();
  return Math.floor((Date.now() - dateDerniere) / (1000 * 60 * 60 * 24));
}
