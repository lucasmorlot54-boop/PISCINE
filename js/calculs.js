// =====================================================
// calculs.js — Logique pure de calcul
// Aucun accès au DOM ni à localStorage.
// Toutes les fonctions sont testables indépendamment.
// =====================================================

/** Valeurs par défaut (partagées avec storage.js chargé après) */
const DEFAUTS = {
  volume: 45,           // m³
  phMin: 7.2,
  phMax: 7.6,
  chloreMin: 0.5,       // mg/L
  chloreMax: 2,         // mg/L
  dosePHPlus: 3.5,      // L / 100 m³ pour corriger 0,2 de pH
  dosePHMoins: 1.2,     // L / 100 m³ pour corriger 0,2 de pH
};

/**
 * Calcule le volume de correcteur pH à verser (en litres).
 * Formule : litres = dose_ref × (volume / 100) × (écart / 0,2)
 * @param {number} phMesure
 * @param {object} reglages
 * @returns {{ action: 'plus'|'moins'|'ok', dose: number, message: string }}
 */
function calculerPH(phMesure, reglages) {
  const { phMin, phMax, dosePHPlus, dosePHMoins, volume } = reglages;

  if (phMesure < phMin) {
    const ecart = phMin - phMesure;
    const litres = dosePHPlus * (volume / 100) * (ecart / 0.2);
    const affichage = litres < 1 ? litres.toFixed(2) : litres.toFixed(1);
    return {
      action: 'plus',
      dose: litres,
      message: `Ajouter environ ${affichage} L de pH+`,
    };
  }

  if (phMesure > phMax) {
    const ecart = phMesure - phMax;
    const litres = dosePHMoins * (volume / 100) * (ecart / 0.2);
    const affichage = litres < 1 ? litres.toFixed(2) : litres.toFixed(1);
    return {
      action: 'moins',
      dose: litres,
      message: `Ajouter environ ${affichage} L de pH−`,
    };
  }

  return {
    action: 'ok',
    dose: 0,
    message: 'pH dans la plage cible. Aucune correction nécessaire.',
  };
}

/**
 * Donne un conseil pour le chlore selon le mode choisi.
 * @param {number} chloreMesure - chlore libre mesuré en mg/L
 * @param {object} reglages
 * @param {'entretien'|'choc'} mode
 * @returns {{ statut: 'bas'|'ok'|'haut'|'choc', conseil: string }}
 */
function conseilChlore(chloreMesure, reglages, mode) {
  const { chloreMin, chloreMax, volume } = reglages;

  if (mode === 'choc') {
    // Dichloro 55%, fourchette 10–15 g/m³
    const bas = Math.round(volume * 10);
    const haut = Math.round(volume * 15);
    return {
      statut: 'choc',
      conseil: `Chlore choc : dissoudre ${bas} à ${haut} g de Dichloro 55 % dans un seau d'eau, puis verser en marchant le long du bassin. Faire tourner la filtration 24 h. Revérifiez avant de vous baigner.`,
    };
  }

  // Mode entretien — galets qualitatif
  if (chloreMesure < chloreMin) {
    const galets = volume <= 25 ? 1 : volume <= 60 ? 2 : 3;
    return {
      statut: 'bas',
      conseil: `Chlore insuffisant. Vérifiez le panier : s'il est vide ou presque vide, ajoutez ${galets} galet(s) de 200 g. Adaptez selon la chaleur et la fréquentation.`,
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
 * @returns {number} - Infinity si aucune mesure
 */
function joursDepuisDerniereMesure(historique) {
  if (!historique || historique.length === 0) return Infinity;
  const dateDerniere = new Date(historique[0].date).getTime();
  return Math.floor((Date.now() - dateDerniere) / (1000 * 60 * 60 * 24));
}
