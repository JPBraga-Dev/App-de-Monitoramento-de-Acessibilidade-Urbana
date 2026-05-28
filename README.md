# Acesse Cidade — App de Monitoramento de Acessibilidade Urbana

[Português](#-português) | [English](#-english)

---

## 🇧🇷 Português

Aplicativo mobile para mapear, avaliar e descobrir locais públicos em Fortaleza com foco em acessibilidade urbana. Cada usuário pode cadastrar locais, avaliar critérios de acessibilidade e consultar estatísticas por região.

### ✨ Funcionalidades

| Tela | Descrição |
| --- | --- |
| **Login** | Autenticação por e-mail e senha via Supabase Auth. |
| **Cadastro de Usuário** | Criação de conta com confirmação de e-mail obrigatória e aceite de Termos de Uso. |
| **Recuperar Senha** | Envio de link de redefinição via e-mail (PKCE). |
| **Redefinir Senha** | Deep link `acessibilidadeurbana://redefinir-senha?code=...` que troca o `code` por sessão e permite definir nova senha. |
| **Home** | Saudação personalizada, barra de busca rápida, cards de estatísticas gerais (total de locais, nota média, total de avaliações) e lista de locais avaliados recentemente. |
| **Mapa de Acessibilidade** | Mapa interativo com marcadores coloridos (verde/laranja/vermelho) por nível de acessibilidade. Filtros por critério (rampas, calçadas, 4+ estrelas). |
| **Busca e Filtros** | Busca textual + 4 grupos de filtros: tipo do local, bairro, nota mínima e critério de acessibilidade. |
| **Cadastro de Local** | Autocomplete de endereço via Nominatim/OpenStreetMap, captura via GPS, seleção de ponto no mapa em modal interativo. |
| **Avaliação** | Checklist com 7 critérios (rampa, calçada, sinalização sonora, piso tátil, vaga PCD, elevador, banheiro acessível) + nota de 1 a 5 estrelas e comentário opcional. |
| **Detalhe do Local** | Dados completos do local, nota agregada, chips de critérios aprovados, lista de comentários de outros usuários e botão fixo para avaliar. |
| **Ranking** | Top de locais ordenados por nota, com medalhas de pódio (🏆 ouro, 🥈 prata, 🥉 bronze) e rodapé com estatísticas gerais. Filtros por região. |
| **Estatísticas por Região** | Barras de desempenho médio por bairro e gráfico de colunas com critérios mais avaliados. |

### 🧱 Stack Técnica

- **Expo SDK 54** + **React Native 0.81** + **React 19**
- **React Navigation** (Native Stack + Bottom Tabs) com `linking` config para deep links
- **Supabase JS v2** (Auth com `flowType: 'pkce'` + Database PostgREST)
- **react-native-maps** (Apple Maps no iOS, Google Maps no Android)
- **expo-location** para GPS
- **Nominatim (OpenStreetMap)** para geocoding/autocomplete de endereços
- **react-native-safe-area-context** para suporte a Dynamic Island, notch e home indicator
- **AsyncStorage** para persistência de sessão

### 📁 Estrutura

```
src/
├── contexts/
│   ├── AuthContext.js        # Sessão Supabase, login, signup, logout
│   └── PlacesContext.js      # Estado dos locais e ações compartilhadas
├── screens/
│   ├── TelaLogin.js
│   ├── TelaCriarConta.js
│   ├── TelaRecuperarSenha.js
│   ├── TelaRedefinirSenha.js
│   ├── TelaHome.js
│   ├── TelaInicial.js        # Mapa
│   ├── TelaBuscarLocais.js
│   ├── TelaCadastroLocal.js
│   ├── TelaAvaliar.js
│   ├── TelaDetalheLocal.js
│   ├── TelaRanking.js
│   └── TelaEstatisticasRegiao.js
├── services/
│   ├── supabase.js           # Cliente com fallback gracioso
│   ├── api.js                # Cliente HTTP do backend opcional
│   ├── placesService.js      # CRUD de locais + estatísticas agregadas
│   └── reviewsService.js     # CRUD de avaliações + checklist
└── theme/
    └── styles.js             # Paleta dark e estilos compartilhados
```

### 🚀 Como Executar

#### Pré-requisitos

- Node.js 18+
- Expo Go no celular **ou** emulador Android/iOS
- Projeto Supabase configurado (veja [seção Supabase](#-configuração-do-supabase))

#### Passos

```bash
# 1. Instale as dependências
npm install

# 2. Crie o arquivo .env na raiz
cat > .env << 'EOF'
EXPO_PUBLIC_SUPABASE_URL=https://SEU-PROJETO.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=sua-anon-key
EOF

# 3. Inicie o Metro
npm start

# 4. Escaneie o QR Code com Expo Go (celular físico) ou aperte 'a'/'i' para emulador
```

### 🗄️ Configuração do Supabase

1. Rode [backend/schema.sql](backend/schema.sql) no SQL Editor do Supabase para criar as tabelas.
2. Rode [supabase-migration-auth-fk.sql](supabase-migration-auth-fk.sql) para apontar FKs de `places.created_by` e `reviews.user_id` para `auth.users` (sem isso, o cadastro de locais falha com FK violation).
3. Rode [supabase-policies.sql](supabase-policies.sql) para habilitar Row Level Security com as políticas certas.
4. Em **Authentication → URL Configuration → Redirect URLs**, adicione: `acessibilidadeurbana://**` e `exp+acessibilidadeurbana://**` (necessário para o deep link de redefinição de senha).
5. (Opcional para demo) Em **Authentication → Providers → Email**, desabilite "Confirm email" para agilizar a criação de contas durante apresentações.

### 🔌 Deep Linking

O fluxo de redefinição de senha usa PKCE:

```
1. Usuário pede reset → resetPasswordForEmail({ redirectTo: 'acessibilidadeurbana://redefinir-senha' })
2. Supabase envia e-mail com link de verify
3. Usuário clica → Supabase valida token → redireciona para acessibilidadeurbana://redefinir-senha?code=xxx
4. App captura via linking config → abre TelaRedefinirSenha com route.params.code
5. exchangeCodeForSession(code) → updateUser({ password }) → signOut → Login
```

⚠️ **Custom schemes não funcionam no Expo Go.** Para o fluxo completo de deep link, use `eas build` (dev client ou standalone). Em Expo Go, use o botão "Ver tela de redefinição (demo)" no Login para visualizar a tela.

### 🧩 Backend Express (opcional)

Em [backend/](backend/) há uma API Express com autenticação JWT própria. Não é necessária — o app usa Supabase direto. Caso queira ativá-la:

```bash
cd backend
npm install
cp .env.example .env  # preencha as credenciais
npm run dev
```

E aponte `EXPO_PUBLIC_API_URL` para o endereço do backend.

### 📝 Licença

Projeto acadêmico — Disciplina T197 (Desenvolvimento de Plataformas Móveis).

---

## 🇺🇸 English

Mobile application to map, review and discover public spaces in Fortaleza (Brazil) focused on urban accessibility. Users can register places, rate accessibility criteria and explore aggregated regional statistics.

### ✨ Features

| Screen | Description |
| --- | --- |
| **Login** | Email/password authentication via Supabase Auth. |
| **Sign Up** | Account creation with mandatory email confirmation and Terms of Use acceptance. |
| **Forgot Password** | Sends a password reset link via email (PKCE). |
| **Reset Password** | Deep link `acessibilidadeurbana://redefinir-senha?code=...` exchanges the `code` for a session and lets the user set a new password. |
| **Home** | Personalized greeting, quick search bar, general stats cards (places, avg rating, reviews) and a list of recently reviewed places. |
| **Accessibility Map** | Interactive map with colored markers (green/orange/red) by accessibility level. Filters by criterion (ramps, sidewalks, 4+ stars). |
| **Search & Filters** | Text search plus four filter groups: place type, neighborhood, minimum rating and accessibility criterion. |
| **Register Place** | Address autocomplete via Nominatim/OpenStreetMap, GPS capture and pin selection on an interactive map modal. |
| **Review** | Checklist with 7 criteria (ramp, sidewalk, audio signaling, tactile floor, accessible parking, elevator, accessible bathroom) plus a 1-5 star rating and optional comment. |
| **Place Detail** | Full place data, aggregated rating, approved criteria as chips, other users' comments and a sticky CTA to review. |
| **Ranking** | Places ranked by rating with podium medals (🏆 gold, 🥈 silver, 🥉 bronze) and a footer with general stats. Region filters. |
| **Stats by Region** | Bar chart of average performance per neighborhood and column chart of most reviewed criteria. |

### 🧱 Tech Stack

- **Expo SDK 54** + **React Native 0.81** + **React 19**
- **React Navigation** (Native Stack + Bottom Tabs) with `linking` config for deep links
- **Supabase JS v2** (Auth with `flowType: 'pkce'` + PostgREST Database)
- **react-native-maps** (Apple Maps on iOS, Google Maps on Android)
- **expo-location** for GPS
- **Nominatim (OpenStreetMap)** for geocoding/address autocomplete
- **react-native-safe-area-context** for Dynamic Island, notch and home indicator support
- **AsyncStorage** for session persistence

### 📁 Project Structure

```
src/
├── contexts/
│   ├── AuthContext.js        # Supabase session, login, signup, logout
│   └── PlacesContext.js      # Shared places state and actions
├── screens/
│   ├── TelaLogin.js          # Login
│   ├── TelaCriarConta.js     # Sign up
│   ├── TelaRecuperarSenha.js # Forgot password
│   ├── TelaRedefinirSenha.js # Reset password
│   ├── TelaHome.js           # Home
│   ├── TelaInicial.js        # Map
│   ├── TelaBuscarLocais.js   # Search
│   ├── TelaCadastroLocal.js  # Register place
│   ├── TelaAvaliar.js        # Review
│   ├── TelaDetalheLocal.js   # Place detail
│   ├── TelaRanking.js        # Ranking
│   └── TelaEstatisticasRegiao.js
├── services/
│   ├── supabase.js           # Client with graceful fallback
│   ├── api.js                # Optional backend HTTP client
│   ├── placesService.js      # Places CRUD + aggregated stats
│   └── reviewsService.js     # Reviews CRUD + checklist
└── theme/
    └── styles.js             # Dark palette and shared styles
```

### 🚀 Running

#### Requirements

- Node.js 18+
- Expo Go on a physical device **or** an Android/iOS emulator
- Supabase project (see [Supabase setup](#-supabase-setup))

#### Steps

```bash
# 1. Install dependencies
npm install

# 2. Create the .env file at the project root
cat > .env << 'EOF'
EXPO_PUBLIC_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
EOF

# 3. Start Metro
npm start

# 4. Scan the QR Code with Expo Go (physical device) or press 'a'/'i' for an emulator
```

### 🗄️ Supabase Setup

1. Run [backend/schema.sql](backend/schema.sql) in the Supabase SQL Editor to create the tables.
2. Run [supabase-migration-auth-fk.sql](supabase-migration-auth-fk.sql) to retarget `places.created_by` and `reviews.user_id` FKs to `auth.users` (without this, place registration fails with an FK violation).
3. Run [supabase-policies.sql](supabase-policies.sql) to enable Row Level Security with the correct policies.
4. In **Authentication → URL Configuration → Redirect URLs**, add: `acessibilidadeurbana://**` and `exp+acessibilidadeurbana://**` (required for the password reset deep link).
5. (Optional, for demos) In **Authentication → Providers → Email**, disable "Confirm email" to streamline account creation during presentations.

### 🔌 Deep Linking

Password reset uses PKCE:

```
1. User requests reset → resetPasswordForEmail({ redirectTo: 'acessibilidadeurbana://redefinir-senha' })
2. Supabase sends an email with a verify link
3. User clicks → Supabase validates token → redirects to acessibilidadeurbana://redefinir-senha?code=xxx
4. App captures via linking config → opens TelaRedefinirSenha with route.params.code
5. exchangeCodeForSession(code) → updateUser({ password }) → signOut → back to Login
```

⚠️ **Custom schemes don't work in Expo Go.** For the full deep link flow, use `eas build` (dev client or standalone). In Expo Go, use the "Ver tela de redefinição (demo)" button on the Login screen to preview the screen.

### 🧩 Optional Express Backend

Inside [backend/](backend/) there is an Express API with its own JWT auth. It is **not required** — the app talks to Supabase directly. To enable it:

```bash
cd backend
npm install
cp .env.example .env  # fill in credentials
npm run dev
```

Then point `EXPO_PUBLIC_API_URL` at the backend URL.

### 📝 License

Academic project — T197 (Mobile Platforms Development course).
