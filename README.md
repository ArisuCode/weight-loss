# NizamFit

**Application mobile de recomposition corporelle 100 % hors-ligne, sans pub, synchronisée aux horaires de prière.**

Conçue mobile-first en **Dark Mode OLED** (`#090D14`, émeraude `#10B981`, cyan `#06B6D4`, ambre `#F59E0B`), NizamFit accompagne une routine réaliste et durable : micro-séries post-prière, séances de renforcement silencieuses à domicile, cardio guidé, nutrition simple sans comptage pénible et suivi visuel de progression.

---

## Fonctionnalités clés

### 1. Aujourd'hui (Dashboard intelligent)
- **Routine Post-Prière hors-ligne (`adhan`) :** calcul astronomique local des 5 prières du jour (**Bamako** par défaut, lat `12.6392`, lon `-8.0029`, méthode `MuslimWorldLeague`, entièrement configurable).
  - **Fajr** : Pompes (objectif réglable, défaut 30 reps)
  - **Dhuhr** : Squats (30 reps)
  - **Asr** : Pompes (30 reps)
  - **Maghrib** : Gainage planche (45–60s avec **mini-chrono intégré** dans la carte)
  - **Isha** : Pompes (30 reps)
- Validation en 1 tap avec retour haptique, compteur de **streak**, protection automatique du **jour de repos** (bandeau récupération active).
- Bouton de synchronisation des **notifications locales (+15 min après chaque prière)** sur Android.
- **Carte "Séance du soir" dynamique** selon le planning hebdomadaire (Lun/Mer/Ven Renfo Chambre · Mar/Jeu/Sam Cardio · Dim Repos).
- Widget **hydratation +250 ml** en 1 tap (objectif 2.5 L) + résumé du volume du jour.

### 2. Séances (Coach Interactif Plein Écran)
- **Player "Renfo Chambre Silencieux" (28 min, sans sauts, Jambes / Dos / Abdos)** en 5 blocs :
  1. **Échauffement (3 min)** : rotations articulaires, squats lents, fentes arrière légères, dos rond / dos creux
  2. **Jambes & Fessiers (3 tours, 60s repos)** : squats bulgares (tempo 3s/1s), pont fessier (pause 2s en haut)
  3. **Dos & Posture (3 tours, 50s repos)** : tirages Superman (W-Pulls), anges inversés au sol
  4. **Abdos & Gainage profond (3 tours, 45s repos)** : Dead Bug, planche active
  5. **Retour au calme (2 min)** : posture de l'enfant, étirement quadriceps gauche/droite
- **Exigences techniques intégrées :**
  - Écran maintenu actif (**Wake Lock**) pendant toute la séance.
  - Illustrations vectorielles uniformes OLED (`public/assets/exercises/`) + SVG anatomiques animés en boucle.
  - **2 consignes techniques** précises par exercice.
  - **Métronome de tempo** activable (visuel + bip + voix).
  - **Moteur audio natif Web Audio API** (bips 3-2-1, chime fin de repos, zéro MP3 externe) + **voix coach FR** (`speechSynthesis`, désactivable en 1 clic).
  - Chrono circulaire SVG animé (`-15s`, `+15s`, `Pause`, `Passer`).
  - Écran de fin avec **notation de difficulté** (`Facile / Parfait / Dur`), **lest sac à dos (+kg)** et **surcharge progressive automatique** (`+2 reps` / `+5s` si noté *Facile*).
- **Mode Cardio / Course :** Marche rapide, Footing ou Fractionné personnalisable (effort/repos/tours) avec chrono plein écran et journal de ressenti.

### 3. Nutrition Simple (Zéro comptage pénible)
- Compteur progressif de **sucre du matin** (`3 → 2 → 1 → 0`).
- Check-list quotidienne : déjeuner familial maîtrisé, zéro boisson sucrée / grignotage, dîner léger et protéiné.
- **Boîte à idées "Dîners pas chers & riches en protéines"** filtrables (`Express`, `Économique`, `Sans cuisson`) avec ingrédients simples et intérêt nutritionnel.

### 4. Progrès & Paramètres
- Graphiques **Recharts** : Poids (kg), Tour de taille (cm) et vue double courbe + tendance 30 jours.
- Statistiques pompes hebdo/mensuel, séances complétées et **calendrier heatmap** (12 semaines, style GitHub contributions).
- Réglages complets : objectifs, planning 7 jours, ville/coordonnées/méthode de prière, notifications locales Android, **Export/Import JSON** complet et réinitialisation sécurisée.

---

## Stack technique

| Couche | Technologies |
| --- | --- |
| Frontend | Vite 8, React 19, TypeScript, Tailwind CSS v4 |
| UI & Animations | Framer Motion, Lucide React, Recharts 3 |
| Horaires de prière | `adhan` (100 % hors-ligne, calcul astronomique local) |
| Audio & Voix | Web Audio API native + `speechSynthesis` (FR) |
| Mobile Android | Capacitor 8 (`core`, `android`, `local-notifications`, `haptics`, `status-bar`, `app`) |
| Persistance | `src/store/` typé avec `localStorage` versionné + migrations + backup JSON |
| CI/CD | GitHub Actions (`build-apk.yml`) → APK Debug + Releases sur tags `v*` |

---

## Développement local

**Prérequis :** Node.js 22+ et npm.

```bash
npm install
npm run dev
```

L'application démarre sur `http://127.0.0.1:5173`.

### Vérification & build de production

```bash
npx tsc --noEmit
npm run build
```

---

## Packaging Android (Capacitor) & Build APK

Synchroniser le bundle web avec le projet Android natif :

```bash
npm run cap:sync
```

### Build automatique via GitHub Actions (sans Android Studio local)
Le workflow [`.github/workflows/build-apk.yml`](.github/workflows/build-apk.yml) :
1. Installe Node 22, Java 21 (Temurin) et le SDK Android.
2. Lance `npm ci`, `npx tsc --noEmit`, `npm run build` et `npx cap sync android`.
3. Compile l'APK via `./gradlew assembleDebug`.
4. Publie `nizamfit-debug-apk` en artifact téléchargeable (et crée automatiquement une **GitHub Release** lors d'un tag `v*`, ex. `git tag v1.0.0 && git push --tags`).

### Build local (si Android SDK est installé)

```bash
cd android
./gradlew assembleDebug
# APK généré dans : android/app/build/outputs/apk/debug/app-debug.apk
```

---

## Confidentialité & Données

- **Zéro serveur, zéro compte, zéro publicité, zéro tracker.**
- Toutes les données restent stockées localement sur l'appareil (`localStorage` versionné) et peuvent être exportées/importées au format JSON à tout moment depuis l'onglet **Progrès → Réglages**.
