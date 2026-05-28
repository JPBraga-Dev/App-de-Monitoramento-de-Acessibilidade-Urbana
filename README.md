# Acesse Cidade

App de acessibilidade urbana feito em React Native + Expo. A ideia é deixar qualquer pessoa cadastrar locais públicos de Fortaleza e avaliar o quão acessíveis eles são — se tem rampa, calçada decente, piso tátil, vaga PCD e por aí vai. Tudo isso vira mapa, ranking e estatísticas que ajudam quem precisa planejar deslocamento.

[Português](#português) | [English](#english)

---

## Português

### O que dá pra fazer

- **Login / Cadastro / Recuperar senha** — autenticação via Supabase Auth. A redefinição de senha usa deep link com PKCE.
- **Home** — saudação, busca rápida, três cards com totais (locais, nota média, avaliações) e a lista do que foi avaliado mais recente.
- **Mapa** — todos os locais cadastrados com marcador colorido conforme o nível (verde = acessível, laranja = intermediário, vermelho = crítico). Tem filtros pra mostrar só rampas, só calçadas ou só locais 4+.
- **Busca** — campo de texto mais quatro filtros: tipo do local, bairro, nota mínima e critério de acessibilidade.
- **Cadastrar local** — autocomplete de endereço (puxa do OpenStreetMap), botão pra usar o GPS atual e um modal com mapa pra ajustar o ponto no dedo.
- **Avaliar** — checklist de sete critérios (rampa, calçada, sinalização sonora, piso tátil, vaga PCD, elevador, banheiro acessível), nota de 1 a 5 estrelas e comentário.
- **Detalhe do local** — nome, endereço, nota agregada, chips com o que foi aprovado e a lista de comentários de outras pessoas.
- **Ranking** — top de locais com pódio (ouro, prata, bronze nos três primeiros). Filtra por região e mostra os totais no rodapé.
- **Estatísticas por região** — barra de progresso da nota média por bairro e gráfico de colunas com os critérios mais marcados.

### Stack

Nada exótico:

- Expo SDK 54, React Native 0.81, React 19
- React Navigation (Native Stack + Bottom Tabs) com `linking` pra deep link
- Supabase JS v2 (Auth com `flowType: 'pkce'` + PostgREST)
- react-native-maps (Apple Maps no iOS, Google no Android)
- expo-location pro GPS
- Nominatim (OpenStreetMap) pra autocomplete de endereço — não precisa de API key
- react-native-safe-area-context (Dynamic Island, notch, home indicator)
- AsyncStorage pra guardar a sessão

### Como rodar

Precisa de Node 18+ e Expo Go no celular (ou um emulador).

```bash
npm install
```

Cria um `.env` na raiz com as chaves do Supabase:

```env
EXPO_PUBLIC_SUPABASE_URL=https://SEU-PROJETO.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=sua-anon-key
```

E sobe o Metro:

```bash
npm start
```

Daí é só escanear o QR Code com Expo Go (mesma Wi-Fi do PC) ou apertar `a`/`i` pra abrir num emulador. Se a rede do local for chata, `npx expo start --tunnel` resolve.

### Configurando o Supabase

Antes de rodar pela primeira vez você precisa preparar o banco. No SQL Editor do Supabase, na ordem:

1. `backend/schema.sql` — cria as tabelas (places, reviews, regions, accessibility_checklist).
2. `supabase-migration-auth-fk.sql` — aponta as FKs de `places.created_by` e `reviews.user_id` pra `auth.users`. Sem isso o app quebra com FK violation quando alguém tenta cadastrar local.
3. `supabase-policies.sql` — liga o RLS com as policies certas (cada um só edita o que criou).

Depois, em **Authentication → URL Configuration → Redirect URLs**, adiciona `acessibilidadeurbana://**` e `exp+acessibilidadeurbana://**` — sem isso o Supabase rejeita o redirect do deep link de redefinir senha.

Pra apresentação fica mais fácil desabilitar "Confirm email" em **Authentication → Providers → Email**. Senão precisa abrir o email no celular toda hora pra criar conta.

### Sobre o deep link

O fluxo de redefinir senha por email é:

```
resetPasswordForEmail({ redirectTo: 'acessibilidadeurbana://redefinir-senha' })
  -> Supabase manda email
  -> usuário clica
  -> Supabase valida e redireciona pra acessibilidadeurbana://redefinir-senha?code=xxx
  -> app captura via linking, abre TelaRedefinirSenha com o code
  -> exchangeCodeForSession(code) + updateUser({ password })
  -> volta pro Login
```

Importante: **isso não funciona no Expo Go** porque o sistema operacional não conhece o scheme custom. Pra testar de verdade precisa de `eas build` (dev client ou standalone). No Expo Go a gente deixou um link discreto no Login ("Ver tela de redefinição (demo)") que abre a tela em modo preview pra mostrar a UI funcionando.

### Estrutura

```
src/
├── contexts/
│   ├── AuthContext.js        sessão, login/signup/logout
│   └── PlacesContext.js      estado dos locais e ações
├── screens/                  uma tela por arquivo, prefixo Tela*
├── services/
│   ├── supabase.js           cliente com fallback caso .env esteja vazio
│   ├── api.js                cliente HTTP do backend Express (opcional)
│   ├── placesService.js      CRUD de locais + estatísticas agregadas
│   └── reviewsService.js     CRUD de avaliações + checklist
└── theme/styles.js           paleta dark e estilos reutilizáveis
```

### Backend Express

Tem uma API Express em `backend/` que dá pra usar como camada extra (com JWT próprio). Mas não é obrigatória — o app fala direto com o Supabase via PostgREST. Se quiser ligar:

```bash
cd backend
npm install
cp .env.example .env  # preenche
npm run dev
```

E aponta `EXPO_PUBLIC_API_URL` pro endereço dela.

---

## English

Mobile app to map and rate the accessibility of public spaces in Fortaleza, Brazil. People register places, evaluate accessibility criteria (ramps, sidewalks, tactile floor, accessible parking, etc.) and the data feeds a map, ranking and regional stats.

### What it does

- **Login / Sign up / Forgot password** — Supabase Auth. Password reset uses a deep link with PKCE.
- **Home** — greeting, quick search, three cards with totals (places, average rating, reviews) and a list of recently reviewed places.
- **Map** — every registered place with a colored marker by accessibility level (green = accessible, orange = intermediate, red = critical). Filters for ramps only, sidewalks only or 4+ rated places.
- **Search** — text input plus four filter groups: place type, neighborhood, minimum rating, accessibility criterion.
- **Register place** — address autocomplete (OpenStreetMap), a button to use current GPS and a modal with a map to fine-tune the pin.
- **Review** — checklist with seven criteria, 1-5 star rating and an optional comment.
- **Place detail** — name, address, aggregated rating, chips of approved criteria and the list of comments left by others.
- **Ranking** — top places with podium medals (gold/silver/bronze on the top three), region filters and totals at the bottom.
- **Stats by region** — bar chart of average rating per neighborhood and a column chart of most reviewed criteria.

### Stack

Nothing fancy:

- Expo SDK 54, React Native 0.81, React 19
- React Navigation (Native Stack + Bottom Tabs) with `linking` for deep links
- Supabase JS v2 (Auth with `flowType: 'pkce'` + PostgREST)
- react-native-maps (Apple Maps on iOS, Google on Android)
- expo-location for GPS
- Nominatim (OpenStreetMap) for address autocomplete — no API key needed
- react-native-safe-area-context (Dynamic Island, notch, home indicator)
- AsyncStorage for session persistence

### Running it

Needs Node 18+ and Expo Go on your phone (or an emulator).

```bash
npm install
```

Create a `.env` at the project root with your Supabase keys:

```env
EXPO_PUBLIC_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

Then start Metro:

```bash
npm start
```

Scan the QR code with Expo Go (same Wi-Fi as your computer) or press `a`/`i` for an emulator. If you're on a flaky network, `npx expo start --tunnel` usually works.

### Supabase setup

First run, you need to prep the database. In the Supabase SQL Editor, in order:

1. `backend/schema.sql` — creates the tables (places, reviews, regions, accessibility_checklist).
2. `supabase-migration-auth-fk.sql` — retargets the `places.created_by` and `reviews.user_id` FKs to `auth.users`. Without this the app blows up with FK violations whenever someone tries to add a place.
3. `supabase-policies.sql` — enables RLS with the right policies (each user only edits what they own).

After that, in **Authentication → URL Configuration → Redirect URLs**, add `acessibilidadeurbana://**` and `exp+acessibilidadeurbana://**` — otherwise Supabase rejects the password reset redirect.

For a live demo it's easier to disable "Confirm email" in **Authentication → Providers → Email**. Otherwise you'll need to open your inbox on the phone every time you create an account.

### About the deep link

The password reset flow goes:

```
resetPasswordForEmail({ redirectTo: 'acessibilidadeurbana://redefinir-senha' })
  -> Supabase sends an email
  -> user clicks
  -> Supabase verifies and redirects to acessibilidadeurbana://redefinir-senha?code=xxx
  -> app catches it via linking, opens TelaRedefinirSenha with the code
  -> exchangeCodeForSession(code) + updateUser({ password })
  -> back to Login
```

Heads up: **this doesn't work in Expo Go** because the OS doesn't know about the custom scheme. To actually test end-to-end you need an `eas build` (dev client or standalone). For Expo Go we left a small "Ver tela de redefinição (demo)" link on the Login screen that opens the screen in preview mode so you can show the UI working.

### Layout

```
src/
├── contexts/
│   ├── AuthContext.js        session, login/signup/logout
│   └── PlacesContext.js      places state and actions
├── screens/                  one file per screen, Tela* prefix
├── services/
│   ├── supabase.js           client with a graceful fallback when .env is empty
│   ├── api.js                HTTP client for the optional Express backend
│   ├── placesService.js      places CRUD + aggregated stats
│   └── reviewsService.js     reviews CRUD + checklist
└── theme/styles.js           dark palette and shared styles
```

### Optional Express backend

There's a small Express API in `backend/` that you can use as an extra layer (with its own JWT). It's optional — the app talks to Supabase directly via PostgREST. If you want to enable it:

```bash
cd backend
npm install
cp .env.example .env  # fill it in
npm run dev
```

Then point `EXPO_PUBLIC_API_URL` at it.
