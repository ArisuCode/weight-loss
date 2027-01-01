# NizamFit

**Application mobile de recomposition corporelle 100 % hors-ligne, sans pub, synchronisée aux horaires de prière.**

Conçue mobile-first en **Dark Mode OLED** (`#090D14`, émeraude `#10B981`, cyan `#06B6D4`, ambre `#F59E0B`), NizamFit accompagne une routine réaliste et durable : micro-séries post-prière, séances de renforcement silencieuses à domicile, cardio avec suivi GPS & carte sombre, musique locale intégrée avec audio ducking, nutrition simple sans comptage pénible et suivi visuel de progression.

---

## Fonctionnalités clés

### 1. Aujourd'hui (Dashboard intelligent)
- **Routine Post-Prière hors-ligne (`adhan`) :** calcul astronomique local des 5 prières du jour (**Bamako** par défaut, lat `12.6392`, lon `-8.0029`, méthode `MuslimWorldLeague`, entièrement configurable) présenté sur une timeline visuelle.
  - **Fajr** : Pompes (objectif réglable, défaut 30 reps)
  - **Dhuhr** : Squats (30 reps)
  - **Asr** : Pompes (30 reps)
  - **Maghrib** : Gainage planche (45–60s avec **mini-chrono intégré** dans la carte)
  - **Isha** : Pompes (30 reps)
- Validation en 1 tap avec retour haptique, compteur de **streak**, protection automatique du **jour de repos** (bandeau récupération active).
- Synchronisation des **notifications locales** sur Android (+15 min après chaque prière, séance du soir, pesée hebdomadaire à jeun).
- **Carte « Séance du soir » dynamique** selon le planning hebdomadaire (Lun/Mer/Ven Renfo Chambre · Mar/Jeu/Sam Cardio · Dim Repos).
- Jauge d'**hydratation liquide +250 ml** en 1 tap (objectif 2,5 L) + résumé du volume du jour.

### 2. Séances (Coach Interactif Plein Écran)
- **Phase « Prépare-toi » avant le départ :**
  - Compte à rebours clair **`3 → 2 → 1 → GO !`** déclenché automatiquement au lancement de chaque séance (**Renfo Chambre** et **Cardio / Course**) ainsi qu'avant chaque exercice chronométré non précédé d'un écran de repos.
  - **Aperçu du mouvement toujours lisible** : l'illustration anatomique et les 2 consignes techniques restent pleinement visibles pendant le décompte pour se mettre en position.
  - Boutons discrets **`+3s`** (marge supplémentaire) et **`Passer`** (départ immédiat), avec bips Web Audio `3-2-1` + double bip distinct `GO !`, retour haptique, baisse automatique de la musique (`duckMusic()`) et annonce vocale FR (*« Préparez-vous : … »*).
  - Durée de préparation réglable (**`3s` par défaut / `5s` / `10s`**) dans **Progrès → Réglages**.
- **Player « Renfo Chambre Silencieux » (28 min, 0 saut, Jambes / Dos / Abdos)** en 5 blocs :
  1. **Échauffement (3 min)** : rotations articulaires, squats lents, fentes arrière légères, dos rond / dos creux
  2. **Jambes & Fessiers (3 tours, 60s repos)** : squats bulgares (tempo 3s/1s), pont fessier (pause 2s en haut)
  3. **Dos & Posture (3 tours, 50s repos)** : tirages Superman (W-Pulls), anges inversés au sol
  4. **Abdos & Gainage profond (3 tours, 45s repos)** : Dead Bug, planche active
  5. **Retour au calme (2 min)** : posture de l'enfant, étirement quadriceps gauche/droite (visuel miroir)
- **Guides & Exécution technique :**
  - Écran maintenu actif (**Wake Lock**) pendant toute la séance.
  - Illustrations anatomiques OLED uniformes (`public/assets/exercises/`) et SVG sculptés cohérents.
  - **Modale Guide d'exercice** accessible à tout moment : diagrammes interactifs de trajectoire en 2 phases, instructions pas à pas, erreurs à éviter et lien de démo YouTube optionnel.
  - **2 consignes techniques** précises par exercice + **métronome de tempo** activable (visuel + bip + voix).
  - **Moteur audio Web Audio API natif** (bips `3-2-1`, signal `GO !`, chime fin de repos, zéro MP3 externe) + **coach vocal FR** (`speechSynthesis`, activable/coupable en 1 tap).
  - Chrono circulaire SVG animé (`-15s`, `+15s`, `Pause`, `Passer`).
  - Écran de fin avec **notation de difficulté** (`Facile / Parfait / Dur`), **lest sac à dos (+kg)** et **surcharge progressive automatique** (`+2 reps` / `+5s` si noté *Facile*).
- **Mode Cardio / Course + Suivi GPS en direct :**
  - 3 modes : **Marche rapide**, **Footing** ou **Fractionné** personnalisable (effort / récup / tours).
  - Suivi GPS temps réel (`@capacitor/geolocation`), distance (`m`/`km`), allure moyenne (`/km`), saisie manuelle de secours et carte sombre **Leaflet / tracé OLED hors-ligne**.
  - **Mode Poche OLED** (écran noir pur éco-batterie maintenant le GPS et le Wake Lock actifs).
  - Sauvegarde du parcours et **replay interactif du tracé GPS** depuis l'historique dans l'onglet **Progrès**.

### 3. Musique locale intégrée (`SoundEngine` + `IndexedDB`)
- Import de tes propres fichiers audio (`.mp3`, `.m4a`, `.wav`) stockés **100 % hors-ligne dans `IndexedDB`** (`src/services/musicDb.ts`).
- 3 modes de lecture persistés : **Aléatoire 5×5** (Fisher-Yates Shuffle Bag sans doublon ni répétition immédiate), **Boucle infinie** sur un titre choisi, ou **Coupé**.
- **Crossfade fluide 800 ms** entre les titres à chaque changement d'exercice (optionnel, moteur double platine).
- **Audio Ducking fluide (~25 %)** pendant les bips `3-2-1`, `GO !` et annonces du coach vocal FR, sans jamais couper la musique.
- Barre de contrôle discrète (`MiniMusicBar`) sur l'accueil et dans les lecteurs + contrôles **Media Session API** (écran verrouillé Android).

### 4. Nutrition Simple (Zéro comptage pénible)
- Compteur progressif de **sucre du matin** (`3 → 2 → 1 → 0`).
- Check-list quotidienne : déjeuner familial maîtrisé, zéro boisson sucrée / grignotage, dîner léger et protéiné.
- **Boîte à idées « Dîners pas chers & riches en protéines »** filtrables (`Express`, `Économique`, `Sans cuisson`) avec ingrédients simples et intérêt nutritionnel.

### 5. Progrès & Paramètres
- Graphiques **Recharts AreaChart** à dégradés : Poids (kg), Tour de taille (cm) et vue double courbe + tendance 30 jours.
- Statistiques pompes hebdo/mensuel, séances complétées (avec **replay des tracés GPS**) et **calendrier heatmap** (12 semaines).
- Réglages complets : objectifs quotidiens, **durée de préparation avant départ (`3s / 5s / 10s`)**, planning 7 jours, ville/coordonnées/méthode de prière, réglages **Musique locale (`SoundEngine`)**, notifications locales Android, **Export/Import JSON** complet et réinitialisation sécurisée.

---

## Stack technique

| Couche | Technologies |
| --- | --- |
| Frontend | Vite 8, React 19, TypeScript, Tailwind CSS v4 |
| UI & Animations | Framer Motion, Lucide React, Recharts 3, Dock flottant OLED |
| Cartographie & GPS | Leaflet + fallback canvas/SVG OLED hors-ligne, `@capacitor/geolocation` |
| Horaires de prière | `adhan` (100 % hors-ligne, calcul astronomique local) |
| Audio, Voix & Musique | Web Audio API native, `speechSynthesis` (FR), `SoundEngine` double platine + `IndexedDB` + Media Session API |
| Mobile Android | Capacitor 8 (`core`, `android`, `geolocation`, `local-notifications`, `haptics`, `status-bar`, `app`) |
| Persistance | `src/store/` typé avec `localStorage` versionné + migrations + backup JSON |
| CI/CD | GitHub Actions (`build-apk.yml`) → APK signé auto-publié dans la Release `latest` + tags `v*` |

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
1. Installe Node 22, Java 21 (Temurin) et le SDK Android (API 36).
2. Lance `npm ci`, `npx tsc --noEmit`, `npm run build` et `npx cap sync android`.
3. Incrémente automatiquement `versionCode` / `versionName` et compile l'APK (**Release signé** avec la clé persistante si configurée, sinon Debug).
4. Publie `nizamfit-apk` en artifact, met à jour automatiquement la **GitHub Release `latest`** (`NizamFit.apk`) sur chaque push sur `main` (pour mise à jour directe sur Android sans perte de données), et crée une **Release versionnée** sur les tags `v*`.

### Build local (si Android SDK est installé)

```bash
cd android
./gradlew assembleDebug
# APK généré dans : android/app/build/outputs/apk/debug/app-debug.apk
```

---

## Confidentialité & Données

- **Zéro serveur, zéro compte, zéro publicité, zéro tracker.**
- Toutes les données restent stockées localement sur l'appareil (`localStorage` versionné pour le suivi & réglages, `IndexedDB` pour la bibliothèque musicale locale) et les données de suivi peuvent être exportées/importées au format JSON à tout moment depuis **Progrès → Réglages**.
