// =====================================================
// app.js — Interface utilisateur et gestion des événements
// Dépend de calculs.js et storage.js (chargés avant).
// =====================================================

// =====================================================
// Sélecteur de piscine
// =====================================================

function initSelecteurPiscine() {
  const actif = getPiscineActive();
  document.querySelectorAll('.btn-piscine').forEach(btn => {
    btn.classList.toggle('actif', btn.dataset.piscine === actif);
  });
}

document.querySelectorAll('.btn-piscine').forEach(btn => {
  btn.addEventListener('click', () => {
    setPiscineActive(btn.dataset.piscine);
    initSelecteurPiscine();
    mettreAJourBanniere();
    // Rafraîchit l'historique si l'écran est actif
    if (document.getElementById('ecran-historique').classList.contains('actif')) {
      afficherHistorique();
    }
    // Cache les résultats de la session précédente
    document.getElementById('resultats').classList.add('hidden');
  });
});

// =====================================================
// Navigation entre onglets
// =====================================================

function afficherEcran(nomEcran) {
  document.querySelectorAll('.ecran').forEach(el => el.classList.remove('actif'));
  document.querySelectorAll('.nav-btn').forEach(el => el.classList.remove('actif'));

  document.getElementById(`ecran-${nomEcran}`).classList.add('actif');
  document.querySelector(`[data-ecran="${nomEcran}"]`).classList.add('actif');

  if (nomEcran === 'historique') afficherHistorique();
  if (nomEcran === 'reglages')   chargerReglages();
  if (nomEcran === 'mesures')    mettreAJourBanniere();
}

document.querySelectorAll('.nav-btn').forEach(btn => {
  btn.addEventListener('click', () => afficherEcran(btn.dataset.ecran));
});

// =====================================================
// Bannière rappel (≥ 4 jours sans mesure, piscine active)
// =====================================================

function mettreAJourBanniere() {
  const historique = getHistorique(getPiscineActive());
  const jours = joursDepuisDerniereMesure(historique);
  const visible = jours >= 4;
  document.getElementById('banniere-rappel').classList.toggle('hidden', !visible);
  document.body.classList.toggle('avec-banniere', visible);
}

// =====================================================
// Helpers HTML — retournent du HTML pur (sans accès DOM)
// Partagés entre l'écran Mesures et le détail historique.
// =====================================================

function htmlContenuPH(phMesure, resultat, reglages) {
  const estOk = resultat.action === 'ok';
  return `
    <div class="resultat-titre">
      <span class="pastille ${estOk ? 'vert' : 'orange'}"
            title="${estOk ? 'Dans la plage cible' : 'Hors plage cible'}"></span>
      <span>pH mesuré : <strong>${phMesure.toFixed(1)}</strong></span>
      <span class="plage-cible">cible : ${reglages.phMin}–${reglages.phMax}</span>
    </div>
    <p class="resultat-message">${resultat.message}</p>
    ${!estOk ? `<div class="encart-securite">
      ⚠️ <strong>Produit corrosif.</strong> Portez gants et lunettes. Ne mélangez jamais
      les produits entre eux. Versez toujours le produit dans l'eau, jamais l'inverse.
    </div>` : ''}
  `;
}

function htmlContenuChlore(chloreMesure, resultat, reglages) {
  const couleurs = { ok: 'vert', bas: 'orange', haut: 'rouge', choc: 'rouge' };
  const estOk   = resultat.statut === 'ok';
  const estChoc = resultat.statut === 'choc';
  return `
    <div class="resultat-titre">
      <span class="pastille ${couleurs[resultat.statut]}"
            title="${estOk ? 'Dans la plage cible' : 'Hors plage cible'}"></span>
      <span>Chlore mesuré : <strong>${chloreMesure.toFixed(1)} mg/L</strong></span>
      <span class="plage-cible">cible : ${reglages.chloreMin}–${reglages.chloreMax} mg/L</span>
    </div>
    <p class="resultat-message">${resultat.conseil}</p>
    ${estChoc ? `<div class="encart-securite">
      ⚠️ <strong>Produit corrosif.</strong> Portez gants et lunettes. Ne mélangez jamais
      les produits entre eux. Versez toujours le produit dans l'eau, jamais l'inverse.
    </div>` : ''}
  `;
}

// =====================================================
// Écran MESURES
// =====================================================

document.getElementById('form-mesures').addEventListener('submit', function (e) {
  e.preventDefault();

  const phVal    = parseFloat(document.getElementById('input-ph').value);
  const chloreVal = parseFloat(document.getElementById('input-chlore').value);

  if (isNaN(phVal) || isNaN(chloreVal)) {
    alert('Veuillez saisir le pH et le taux de chlore.');
    return;
  }
  if (phVal < 0 || phVal > 14) {
    alert('Le pH doit être compris entre 0 et 14.');
    return;
  }
  if (chloreVal < 0) {
    alert('Le taux de chlore ne peut pas être négatif.');
    return;
  }

  const reglages   = getReglages();
  const modeChlore = document.querySelector('input[name="mode-chlore"]:checked').value;
  const resultPH   = calculerPH(phVal, reglages);
  const resultChlore = conseilChlore(chloreVal, reglages, modeChlore);

  afficherResultatPH(phVal, resultPH, reglages);
  afficherResultatChlore(chloreVal, resultChlore, reglages);

  const zone = document.getElementById('resultats');
  zone.classList.remove('hidden');
  zone.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

  ajouterMesure(phVal, chloreVal, modeChlore, getPiscineActive());

  document.getElementById('banniere-rappel').classList.add('hidden');
  document.body.classList.remove('avec-banniere');
});

function afficherResultatPH(phMesure, resultat, reglages) {
  const el = document.getElementById('resultat-ph');
  el.className = `carte-resultat ${resultat.action === 'ok' ? 'resultat-ok' : 'resultat-avertissement'}`;
  el.innerHTML = htmlContenuPH(phMesure, resultat, reglages);
}

function afficherResultatChlore(chloreMesure, resultat, reglages) {
  const el = document.getElementById('resultat-chlore');
  el.className = `carte-resultat ${resultat.statut === 'ok' ? 'resultat-ok' : 'resultat-avertissement'}`;
  el.innerHTML = htmlContenuChlore(chloreMesure, resultat, reglages);
}

// =====================================================
// Écran HISTORIQUE
// =====================================================

function afficherHistorique() {
  const piscineId = getPiscineActive();
  const historique = getHistorique(piscineId);
  const reglages   = getReglages();
  const conteneur  = document.getElementById('liste-historique');

  if (historique.length === 0) {
    conteneur.innerHTML = '<p class="vide-message">Aucune mesure enregistrée.</p>';
    return;
  }

  conteneur.innerHTML = historique.map(mesure => {
    const date    = new Date(mesure.date);
    const dateStr = date.toLocaleDateString('fr-FR', {
      weekday: 'short', day: 'numeric', month: 'short', year: 'numeric',
    });

    const phOk     = mesure.ph >= reglages.phMin && mesure.ph <= reglages.phMax;
    const chloreOk = mesure.chlore >= reglages.chloreMin && mesure.chlore <= reglages.chloreMax;
    const couleurChlore = chloreOk ? 'vert' : (mesure.chlore > reglages.chloreMax ? 'rouge' : 'orange');

    return `
      <div class="carte-historique" data-id="${mesure.id}">
        <div class="historique-entete">
          <div class="historique-date">${dateStr}</div>
          <div class="historique-valeurs">
            <span class="historique-valeur">
              <span class="pastille ${phOk ? 'vert' : 'orange'}"
                    title="${phOk ? 'pH dans la plage cible' : 'pH hors plage cible'}"></span>
              pH <strong>${mesure.ph.toFixed(1)}</strong>
            </span>
            <span class="historique-valeur">
              <span class="pastille ${couleurChlore}"
                    title="${chloreOk ? 'Chlore dans la plage cible' : 'Chlore hors plage cible'}"></span>
              Chlore <strong>${mesure.chlore.toFixed(1)}</strong> <small>mg/L</small>
            </span>
          </div>
          <div class="historique-actions">
            <span class="chevron" aria-hidden="true">▾</span>
            <button class="btn-supprimer" data-id="${mesure.id}" aria-label="Supprimer cette mesure">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
                   width="20" height="20" aria-hidden="true">
                <polyline points="3 6 5 6 21 6"/>
                <path d="M19 6l-1 14H6L5 6"/>
                <path d="M10 11v6M14 11v6"/>
                <path d="M9 6V4h6v2"/>
              </svg>
            </button>
          </div>
        </div>
        <div class="historique-detail"></div>
      </div>
    `;
  }).join('');

  // Clic sur l'en-tête : déplie/replie le détail avec consignes recalculées
  conteneur.querySelectorAll('.historique-entete').forEach(entete => {
    entete.addEventListener('click', (e) => {
      // Ne pas déclencher si l'utilisateur clique sur le bouton supprimer
      if (e.target.closest('.btn-supprimer')) return;

      const carte    = entete.closest('.carte-historique');
      const detail   = carte.querySelector('.historique-detail');
      const estOuvert = carte.classList.toggle('ouvert');

      // Génère le détail la première fois seulement (lazy)
      if (estOuvert && !detail.dataset.charge) {
        const mesure = historique.find(m => m.id === carte.dataset.id);
        detail.innerHTML = htmlDetailMesure(mesure, reglages);
        detail.dataset.charge = '1';
      }
    });
  });

  // Suppression d'une mesure
  conteneur.querySelectorAll('.btn-supprimer').forEach(btn => {
    btn.addEventListener('click', () => {
      if (confirm('Supprimer cette mesure ?')) {
        supprimerMesure(btn.dataset.id, piscineId);
        afficherHistorique();
      }
    });
  });
}

/**
 * Génère le HTML du détail d'une mesure historique.
 * Les consignes sont recalculées à la volée à partir des valeurs stockées
 * et des réglages actuels — le texte des consignes n'est jamais stocké.
 */
function htmlDetailMesure(mesure, reglages) {
  const mode       = mesure.mode || 'entretien';
  const resultPH   = calculerPH(mesure.ph, reglages);
  const resultChlore = conseilChlore(mesure.chlore, reglages, mode);
  const classePH     = resultPH.action === 'ok'    ? 'resultat-ok' : 'resultat-avertissement';
  const classeChlore = resultChlore.statut === 'ok' ? 'resultat-ok' : 'resultat-avertissement';

  return `
    <div class="detail-resultats">
      <div class="carte-resultat ${classePH}">
        ${htmlContenuPH(mesure.ph, resultPH, reglages)}
      </div>
      <div class="carte-resultat ${classeChlore}">
        ${htmlContenuChlore(mesure.chlore, resultChlore, reglages)}
      </div>
    </div>
  `;
}

// =====================================================
// Écran RÉGLAGES
// =====================================================

function chargerReglages() {
  const r = getReglages();
  document.getElementById('rgl-volume').value      = r.volume;
  document.getElementById('rgl-ph-min').value      = r.phMin;
  document.getElementById('rgl-ph-max').value      = r.phMax;
  document.getElementById('rgl-chlore-min').value  = r.chloreMin;
  document.getElementById('rgl-chlore-max').value  = r.chloreMax;
  document.getElementById('rgl-dose-plus').value   = r.dosePHPlus;
  document.getElementById('rgl-dose-moins').value  = r.dosePHMoins;
}

document.getElementById('form-reglages').addEventListener('submit', function (e) {
  e.preventDefault();

  const r = {
    volume:      parseFloat(document.getElementById('rgl-volume').value),
    phMin:       parseFloat(document.getElementById('rgl-ph-min').value),
    phMax:       parseFloat(document.getElementById('rgl-ph-max').value),
    chloreMin:   parseFloat(document.getElementById('rgl-chlore-min').value),
    chloreMax:   parseFloat(document.getElementById('rgl-chlore-max').value),
    dosePHPlus:  parseFloat(document.getElementById('rgl-dose-plus').value),
    dosePHMoins: parseFloat(document.getElementById('rgl-dose-moins').value),
  };

  const erreurs = [];
  if (isNaN(r.volume) || r.volume <= 0 || r.volume > 1000)
    erreurs.push('Volume invalide (1–1000 m³).');
  if (isNaN(r.phMin) || isNaN(r.phMax) || r.phMin < 0 || r.phMax > 14 || r.phMin >= r.phMax)
    erreurs.push('Plage de pH invalide (0–14, min doit être inférieur au max).');
  if (isNaN(r.chloreMin) || isNaN(r.chloreMax) || r.chloreMin < 0 || r.chloreMax > 20 || r.chloreMin >= r.chloreMax)
    erreurs.push('Plage de chlore invalide (0–20 mg/L, min doit être inférieur au max).');
  if (isNaN(r.dosePHPlus) || r.dosePHPlus <= 0)
    erreurs.push('La dose pH+ doit être supérieure à 0.');
  if (isNaN(r.dosePHMoins) || r.dosePHMoins <= 0)
    erreurs.push('La dose pH− doit être supérieure à 0.');

  if (erreurs.length > 0) {
    alert(erreurs.join('\n'));
    return;
  }

  sauvegarderReglages(r);

  const btn = e.target.querySelector('.btn-primaire');
  const texteOriginal = btn.textContent;
  btn.textContent = 'Réglages enregistrés ✓';
  btn.disabled = true;
  setTimeout(() => {
    btn.textContent = texteOriginal;
    btn.disabled = false;
  }, 2000);
});

document.getElementById('btn-reinit').addEventListener('click', () => {
  if (confirm('Réinitialiser tous les réglages aux valeurs par défaut ?')) {
    reinitialiserReglages();
    chargerReglages();
  }
});

// =====================================================
// Service Worker (PWA hors ligne)
// =====================================================

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

// =====================================================
// Initialisation au chargement
// =====================================================

initSelecteurPiscine();
mettreAJourBanniere();
