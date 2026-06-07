// =====================================================
// app.js — Interface utilisateur et gestion des événements
// Dépend de calculs.js et storage.js (chargés avant).
// =====================================================

// --- Navigation entre onglets ---

function afficherEcran(nomEcran) {
  document.querySelectorAll('.ecran').forEach(el => el.classList.remove('actif'));
  document.querySelectorAll('.nav-btn').forEach(el => el.classList.remove('actif'));

  document.getElementById(`ecran-${nomEcran}`).classList.add('actif');
  document.querySelector(`[data-ecran="${nomEcran}"]`).classList.add('actif');

  // Rafraîchir le contenu spécifique à chaque écran
  if (nomEcran === 'historique') afficherHistorique();
  if (nomEcran === 'reglages') chargerReglages();
  if (nomEcran === 'mesures') mettreAJourBanniere();
}

document.querySelectorAll('.nav-btn').forEach(btn => {
  btn.addEventListener('click', () => afficherEcran(btn.dataset.ecran));
});

// --- Bannière rappel (≥ 4 jours sans mesure) ---

function mettreAJourBanniere() {
  const historique = getHistorique();
  const jours = joursDepuisDerniereMesure(historique);
  const visible = jours >= 4;
  document.getElementById('banniere-rappel').classList.toggle('hidden', !visible);
  document.body.classList.toggle('avec-banniere', visible);
}

// =====================================================
// Écran MESURES
// =====================================================

document.getElementById('form-mesures').addEventListener('submit', function (e) {
  e.preventDefault();

  const phVal = parseFloat(document.getElementById('input-ph').value);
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

  const reglages = getReglages();
  const modeChlore = document.querySelector('input[name="mode-chlore"]:checked').value;
  const resultPH = calculerPH(phVal, reglages);
  const resultChlore = conseilChlore(chloreVal, reglages, modeChlore);

  afficherResultatPH(phVal, resultPH, reglages);
  afficherResultatChlore(chloreVal, resultChlore, reglages);

  const zone = document.getElementById('resultats');
  zone.classList.remove('hidden');
  zone.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

  ajouterMesure(phVal, chloreVal);

  // La bannière n'a plus de raison d'être affichée
  document.getElementById('banniere-rappel').classList.add('hidden');
  document.body.classList.remove('avec-banniere');
});

function afficherResultatPH(phMesure, resultat, reglages) {
  const el = document.getElementById('resultat-ph');
  const estOk = resultat.action === 'ok';

  el.className = `carte-resultat ${estOk ? 'resultat-ok' : 'resultat-avertissement'}`;
  el.innerHTML = `
    <div class="resultat-titre">
      <span class="pastille ${estOk ? 'vert' : 'orange'}" title="${estOk ? 'Dans la plage cible' : 'Hors plage cible'}"></span>
      <span>pH mesuré : <strong>${phMesure.toFixed(1)}</strong></span>
      <span class="plage-cible">cible : ${reglages.phMin}–${reglages.phMax}</span>
    </div>
    <p class="resultat-message">${resultat.message}</p>
    ${!estOk ? `<div class="encart-securite">
      ⚠️ <strong>Produit corrosif.</strong> Portez gants et lunettes. Ne mélangez jamais les produits entre eux. Versez toujours le produit dans l'eau, jamais l'inverse.
    </div>` : ''}
  `;
}

function afficherResultatChlore(chloreMesure, resultat, reglages) {
  const el = document.getElementById('resultat-chlore');
  const couleurs = { ok: 'vert', bas: 'orange', haut: 'rouge', choc: 'rouge' };
  const estOk = resultat.statut === 'ok';
  const estChoc = resultat.statut === 'choc';

  el.className = `carte-resultat ${estOk ? 'resultat-ok' : 'resultat-avertissement'}`;
  el.innerHTML = `
    <div class="resultat-titre">
      <span class="pastille ${couleurs[resultat.statut]}" title="${estOk ? 'Dans la plage cible' : 'Hors plage cible'}"></span>
      <span>Chlore mesuré : <strong>${chloreMesure.toFixed(1)} mg/L</strong></span>
      <span class="plage-cible">cible : ${reglages.chloreMin}–${reglages.chloreMax} mg/L</span>
    </div>
    <p class="resultat-message">${resultat.conseil}</p>
    ${estChoc ? `<div class="encart-securite">
      ⚠️ <strong>Produit corrosif.</strong> Portez gants et lunettes. Ne mélangez jamais les produits entre eux. Versez toujours le produit dans l'eau, jamais l'inverse.
    </div>` : ''}
  `;
}

// =====================================================
// Écran HISTORIQUE
// =====================================================

function afficherHistorique() {
  const historique = getHistorique();
  const reglages = getReglages();
  const conteneur = document.getElementById('liste-historique');

  if (historique.length === 0) {
    conteneur.innerHTML = '<p class="vide-message">Aucune mesure enregistrée.</p>';
    return;
  }

  conteneur.innerHTML = historique.map(mesure => {
    const date = new Date(mesure.date);
    const dateStr = date.toLocaleDateString('fr-FR', {
      weekday: 'short', day: 'numeric', month: 'short', year: 'numeric',
    });

    const phOk = mesure.ph >= reglages.phMin && mesure.ph <= reglages.phMax;
    const chloreOk = mesure.chlore >= reglages.chloreMin && mesure.chlore <= reglages.chloreMax;
    // Chlore trop élevé → rouge ; trop bas → orange
    const couleurChlore = chloreOk ? 'vert' : (mesure.chlore > reglages.chloreMax ? 'rouge' : 'orange');

    return `
      <div class="carte-historique">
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
        <button class="btn-supprimer" data-id="${mesure.id}" aria-label="Supprimer cette mesure">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="20" height="20"
               aria-hidden="true">
            <polyline points="3 6 5 6 21 6"/>
            <path d="M19 6l-1 14H6L5 6"/>
            <path d="M10 11v6M14 11v6"/>
            <path d="M9 6V4h6v2"/>
          </svg>
        </button>
      </div>
    `;
  }).join('');

  conteneur.querySelectorAll('.btn-supprimer').forEach(btn => {
    btn.addEventListener('click', () => {
      if (confirm('Supprimer cette mesure ?')) {
        supprimerMesure(btn.dataset.id);
        afficherHistorique();
      }
    });
  });
}

// =====================================================
// Écran RÉGLAGES
// =====================================================

function chargerReglages() {
  const r = getReglages();
  document.getElementById('rgl-volume').value = r.volume;
  document.getElementById('rgl-ph-min').value = r.phMin;
  document.getElementById('rgl-ph-max').value = r.phMax;
  document.getElementById('rgl-chlore-min').value = r.chloreMin;
  document.getElementById('rgl-chlore-max').value = r.chloreMax;
  document.getElementById('rgl-dose-plus').value = r.dosePHPlus;
  document.getElementById('rgl-dose-moins').value = r.dosePHMoins;
}

document.getElementById('form-reglages').addEventListener('submit', function (e) {
  e.preventDefault();

  const r = {
    volume:     parseFloat(document.getElementById('rgl-volume').value),
    phMin:      parseFloat(document.getElementById('rgl-ph-min').value),
    phMax:      parseFloat(document.getElementById('rgl-ph-max').value),
    chloreMin:  parseFloat(document.getElementById('rgl-chlore-min').value),
    chloreMax:  parseFloat(document.getElementById('rgl-chlore-max').value),
    dosePHPlus: parseFloat(document.getElementById('rgl-dose-plus').value),
    dosePHMoins:parseFloat(document.getElementById('rgl-dose-moins').value),
  };

  // Validation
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

  // Feedback visuel temporaire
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
// Enregistrement du Service Worker (PWA hors ligne)
// =====================================================

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      // Le SW est optionnel — l'app fonctionne sans
    });
  });
}

// =====================================================
// Initialisation au chargement
// =====================================================

mettreAJourBanniere();
