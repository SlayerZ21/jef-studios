# Jëf Studio — Admin Dashboard

Dashboard Next.js + TypeScript + Supabase pour visualiser les conversations du chatbot du portfolio.

---

## Architecture

```
jef studios/
├── portfolio.html        ← portfolio statique (Netlify site #1)
├── styles.css
├── script.js             ← envoie les conversations à Supabase
└── dashboard/            ← admin Next.js (Netlify site #2)
    └── ...
```

---

## 1. Setup Supabase (5 min)

### A. Créer le projet
1. Va sur [supabase.com](https://supabase.com) → New project
2. Note ton **Project URL** et ta **anon public key** (Settings → API)

### B. Créer la table `conversations`
SQL Editor → New query → exécute :

```sql
create table conversations (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz default now(),
  secteur text,
  site_actuel text,
  priorite text,
  completed boolean default false,
  whatsapp_clicked boolean default false,
  user_agent text,
  referrer text
);

-- Active la Row Level Security
alter table conversations enable row level security;

-- Le portfolio (anon) peut INSERT et UPDATE seulement les siennes
create policy "anon insert" on conversations
  for insert to anon with check (true);

create policy "anon update" on conversations
  for update to anon using (true);

-- Les utilisateurs connectés (toi) peuvent tout lire
create policy "auth read" on conversations
  for select to authenticated using (true);

-- Active le realtime pour le dashboard
alter publication supabase_realtime add table conversations;
```

### C. Créer ton compte admin
Authentication → Users → **Add user** → email + password (le tien)

---

## 2. Setup du portfolio statique

Édite `script.js` (à la racine du projet) lignes 4-5 :

```js
const SUPABASE_URL = 'https://xxx.supabase.co';        // ton URL
const SUPABASE_ANON_KEY = 'eyJhbG...';                  // ta anon key
```

C'est tout. Le portfolio enverra automatiquement les conversations dès que quelqu'un interagit avec le chatbot.

---

## 3. Setup du dashboard

### En local
```bash
cd dashboard
npm install
cp .env.local.example .env.local
# édite .env.local avec ton URL et ta anon key
npm run dev
```
→ ouvre http://localhost:3000, login avec ton compte Supabase.

---

## 4. Déploiement Netlify

### Site #1 — Portfolio statique
1. New site from Git → choisir le dossier racine
2. Build command : *(laisser vide)*
3. Publish directory : `.` (racine)
4. Deploy

### Site #2 — Dashboard
1. New site from Git → choisir le dossier `dashboard/`
2. Le `netlify.toml` est déjà configuré
3. Environment variables → ajoute :
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. Deploy

> Le plugin `@netlify/plugin-nextjs` gère Next.js automatiquement.

---

## Données capturées

Pour chaque session du chatbot :
- Date/heure
- Secteur (E-commerce / Créateur / Service local)
- Site actuel (Oui / Non / En projet)
- Priorité (Ventes / Temps / Image)
- Complétée ? (3 questions répondues)
- WhatsApp cliqué ? (a finalisé la redirection)
- User agent + referrer

---

## Stack

- **Frontend dashboard** : Next.js 14 App Router + React 18 + TypeScript
- **Backend** : Supabase (Postgres + Auth + Realtime)
- **Hosting** : Netlify (2 sites)
- **Tracking portfolio** : Fetch direct vers Supabase REST API (zéro dépendance npm sur le portfolio)
