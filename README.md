# 🚀 Astro SSR + Cloudflare D1 + Drizzle ORM

Stack haute performance pour un site dynamique, indexable par Google, déployé sur le réseau edge de Cloudflare.

## Stack

| Couche | Technologie |
|---|---|
| Framework | Astro (SSR) |
| Runtime | Cloudflare Workers |
| Base de données | Cloudflare D1 (SQLite) |
| ORM | Drizzle ORM |
| Style | TailwindCSS |
| Langage | TypeScript |

---

## 📦 Installation

```bash
npm install
```

---

## 🗄️ Initialisation de la base de données

### 1. Créer la DB D1 sur Cloudflare

```bash
npx wrangler d1 create my-app-db
```

Copiez l'`id` retourné et remplacez `REMPLACER-PAR-VOTRE-DATABASE-ID` dans `wrangler.toml`.

### 2. Appliquer la migration en local (développement)

```bash
# Applique le SQL dans une DB SQLite locale simulée par wrangler
npx wrangler d1 execute my-app-db --local --file=./drizzle/0000_init.sql
```

### 3. Appliquer la migration en production

```bash
npx wrangler d1 execute my-app-db --remote --file=./drizzle/0000_init.sql
```

### 4. (Optionnel) Vérifier le contenu de la DB locale

```bash
# Lancer une requête SQL directement
npx wrangler d1 execute my-app-db --local --command="SELECT * FROM users;"

# Ou ouvrir Drizzle Studio (UI graphique)
npx drizzle-kit studio
```

---

## 🔑 Créer le premier utilisateur admin

```bash
# Génère un hash PBKDF2 pour "monmotdepasse" et l'insère
npx wrangler d1 execute my-app-db --local --command="
  INSERT INTO users (email, password_hash, created_at)
  VALUES ('admin@example.com', 'HASH_A_GENERER', unixepoch());
"
```

> **Note :** Pour générer le hash, créez un script `scripts/hash.ts` qui utilise la fonction `hashPassword()` de `src/lib/auth.ts` et exécutez-le avec `npx tsx scripts/hash.ts`.

---

## 🛠️ Développement local

```bash
npm run dev
```

Astro démarre avec le proxy Wrangler qui simule le runtime Cloudflare Workers en local (binding D1 inclus).

---

## 🚢 Déploiement

### Sur Cloudflare Pages (recommandé)

```bash
npm run deploy
```

### Variables d'environnement / Secrets

```bash
# Définir un secret (ne jamais mettre dans wrangler.toml)
npx wrangler secret put SESSION_SECRET
```

---

## 📁 Structure du projet

```
├── src/
│   ├── db/
│   │   ├── schema.ts       # Définition des tables Drizzle
│   │   └── index.ts        # Factory getDb()
│   ├── lib/
│   │   └── auth.ts         # Session, hash, vérification
│   ├── layouts/
│   │   └── Base.astro      # Layout partagé
│   └── pages/
│       ├── index.astro     # Accueil (SSR, SEO-friendly)
│       ├── login.astro     # Connexion
│       ├── logout.ts       # Route de déconnexion
│       └── admin/
│           └── index.astro # Dashboard admin (protégé)
├── drizzle/
│   └── 0000_init.sql       # Migration initiale
├── astro.config.mjs        # Config Astro SSR + Cloudflare
├── wrangler.toml           # Config Workers + binding D1
├── drizzle.config.ts       # Config Drizzle Kit
└── env.d.ts                # Types Cloudflare bindings
```

---

## 🔄 Workflow de migration (évolution du schéma)

```bash
# 1. Modifier src/db/schema.ts
# 2. Générer le fichier SQL de migration
npx drizzle-kit generate

# 3. Appliquer en local
npx wrangler d1 migrations apply my-app-db --local

# 4. Appliquer en production
npx wrangler d1 migrations apply my-app-db --remote
```

---

## ⚠️ Points importants pour la production

- **SESSION_SECRET** : Migrer vers des JWT signés avec `crypto.subtle.sign` (HMAC-SHA256).
- **Mot de passe admin** : Utiliser `hashPassword()` de `src/lib/auth.ts` (PBKDF2, 100k itérations).
- **Rate limiting** : Ajouter Cloudflare Rate Limiting sur `/login` et `/api/*`.
- **Cache** : Utiliser `Cache-Control` headers ou Cloudflare Cache Rules pour les pages publiques.
