# ESISA Debate Club

Site officiel du **Debate Club ESISA**, conçu pour présenter le club, son bureau et sa vision, tout en permettant aux étudiants de s'inscrire dans l'une des sections du club.

Le projet combine une vitrine éditoriale moderne, une page pédagogique consacrée au débat et un espace d'administration sécurisé pour suivre les inscriptions.

## Aperçu

Le site propose :

- Une page d'accueil orientée découverte et inscription.
- Une présentation claire du débat et de la différence avec le public speaking.
- Une page **Notre bureau** avec les membres et leurs profils Instagram.
- Des liens directs vers l'Instagram officiel et le groupe WhatsApp du club.
- Un formulaire d'inscription responsive avec validation côté client.
- Une confirmation d'inscription personnalisée.
- Un espace admin privé accessible via `/admin`.
- Un tableau de bord avec statistiques, filtres, recherche, export CSV et suivi des inscriptions.

## Fonctionnalités

### Expérience publique

- Design responsive desktop, tablette et mobile.
- Navigation adaptée aux petits écrans avec menu hamburger.
- Direction artistique inspirée du logo : bleu profond, doré et typographie éditoriale.
- Sections en français, arabe et anglais.
- Animations et états de sélection légers.
- Liens vers :
  - Instagram : <https://www.instagram.com/esisa_debateclub/>
  - Groupe WhatsApp : <https://chat.whatsapp.com/GlhCH2SstNFB8k6A8rH98d>

### Inscription

Le formulaire collecte :

- Nom et prénom.
- Numéro de téléphone marocain.
- Niveau d'étude.
- Section souhaitée : française, arabe ou anglaise.
- Expérience préalable en débat ou prise de parole.

Le formulaire inclut :

- Validation instantanée des champs touchés.
- Indicateur de progression.
- Protection honeypot basique contre les soumissions automatisées.
- Détection des numéros déjà inscrits.
- État de chargement et messages d'erreur explicites.

### Administration

L'espace admin est volontairement absent de la navigation publique :

Il permet aux administrateurs authentifiés de :

- Consulter les inscriptions.
- Rechercher par nom, prénom ou téléphone.
- Filtrer par section, niveau et expérience.
- Trier les résultats.
- Ajouter une note et un commentaire.
- Supprimer une inscription.
- Exporter les données au format CSV.
- Visualiser des statistiques et graphiques.

L’accès aux données est réservé aux comptes dont `app_metadata.role` vaut `admin`. Après avoir appliqué `supabase/schema.sql`, attribue ce rôle au compte admin depuis le **SQL Editor** (remplace l’adresse par celle du compte autorisé) :

```sql
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb
where email = 'admin@example.com';
```

Déconnecte puis reconnecte ce compte pour renouveler son jeton. Désactive aussi les inscriptions publiques de comptes dans **Authentication → Settings** : les comptes d’administration doivent être créés par un responsable du projet. Les politiques RLS vérifient le rôle côté base, et l’interface admin n’est qu’un contrôle supplémentaire.

## Stack technique

- [React](https://react.dev/) 18
- [Vite](https://vite.dev/) 6
- [Supabase](https://supabase.com/) pour l'authentification et la base de données
- [Lucide React](https://lucide.dev/) pour les icônes
- [Recharts](https://recharts.org/) pour les visualisations admin
- CSS responsive personnalisé


## Structure du projet

```text
.
├── public/
│   └── logo.png
├── src/
│   ├── components/
│   │   ├── FieldError.jsx
│   │   └── Logo.jsx
│   ├── lib/
│   │   └── supabase.js
│   ├── pages/
│   │   ├── AdminPage.jsx
│   │   ├── BureauPage.jsx
│   │   ├── DebatePage.jsx
│   │   ├── GalleryPage.jsx
│   │   └── RegistrationPage.jsx
│   ├── App.jsx
│   ├── index.css
│   └── main.jsx
├── supabase/
│   ├── gallery_likes.sql
│   └── schema.sql
├── index.html
├── package.json
└── vite.config.js
```

## Licence

Projet développé pour le **Debate Club ESISA**. Tous les éléments de marque et contenus propres au club restent la propriété de leurs ayants droit.

## Galerie photo UEMF Talks

La galerie est accessible à `/galerie`. Elle charge les photos depuis Cloudinary, qui sert des variantes optimisées pour les vignettes et l’aperçu grand format. Pour publier les 28 JPEG :

1. Crée un compte Cloudinary et ouvre **Media Library**. Le nom du cloud est visible dans le tableau de bord Cloudinary (Cloud name).
2. Crée le dossier `club-debat`.
3. Téléverse les 28 JPEG dans le dossier `club-debat`. Définis le **Public ID** de chaque image exactement comme suit : `uemf-talks-s4-01`, `uemf-talks-s4-02`, …, `uemf-talks-s4-28`. Le Public ID ne contient pas le nom du dossier. Garde le format JPEG. Les noms locaux peuvent être différents.
4. Dans le fichier `.env` à la racine du projet, ajoute `VITE_CLOUDINARY_CLOUD_NAME=ton_cloud_name` (tu peux partir de `.env.example`). Cette variable n’est pas un secret. Ne mets jamais une clé API ou un secret Cloudinary dans une variable `VITE_`.
5. Redémarre le serveur Vite. En production, ajoute la même variable d’environnement dans les réglages de build/hébergement, puis redéploie le site.

Cloudinary sert automatiquement les formats et qualités adaptés aux navigateurs (`f_auto,q_auto`) et limite les vignettes à 780 px. L’aperçu demande une image jusqu’à 1800 px; l’original JPEG reste téléchargeable avec le bouton dédié. Le dossier de classement Cloudinary n’entre pas dans l’URL quand le compte utilise les dossiers dynamiques. Conserve une sauvegarde locale des originaux avant l’envoi.

### Activer les likes partagés

1. Vérifie que `.env` contient `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY` pour le même projet Supabase que le site.
2. Dans Supabase, ouvre **SQL Editor**, colle le contenu de `supabase/gallery_likes.sql`, puis clique sur **Run**. Ce script crée les compteurs, conserve un vote par navigateur et active la diffusion des nouveaux compteurs.
3. Redémarre le serveur local (`npm run dev`) ou redéploie le site pour qu’il recharge les variables d’environnement.
4. Ouvre `/galerie` dans deux fenêtres pour vérifier qu’un like et son compteur apparaissent dans les deux.

Le navigateur conserve un identifiant anonyme afin qu’un même navigateur ne compte qu’une fois par photo et puisse retirer son like. Ce mécanisme n’identifie pas réellement les personnes : effacer les données du navigateur ou utiliser un autre appareil permet de voter à nouveau. Une authentification serait nécessaire pour limiter cela par compte utilisateur. Les secrets de service Supabase ne doivent jamais être placés dans une variable `VITE_` ni dans le navigateur.
