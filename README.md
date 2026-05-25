# Acesse Cidade - Acessibilidade Urbana

Aplicativo mobile em React Native / Expo com Supabase para autenticação.

## Como Executar O App

Pré-requisitos: Node.js 18+ e Expo Go no celular ou emulador.

```bash
npm install
npm start
```

Configure o `.env` com as credenciais públicas do Supabase:

```env
EXPO_PUBLIC_SUPABASE_URL=https://SEU-PROJETO.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=sua-anon-key-aqui
```

A API Express é opcional durante o desenvolvimento. Se ela não estiver disponível, locais e avaliações usam armazenamento local no app para manter o fluxo funcionando.

## Backend Opcional

```bash
cd backend
npm install
cp .env.example .env
npm run dev
```

Antes de usar o backend, rode `backend/schema.sql` no SQL Editor do Supabase.

## Fluxo Principal

1. Usuário entra ou cria conta pelo Supabase.
2. Usuário cadastra um local.
3. App salva o local na API, ou localmente se a API estiver indisponível.
4. App navega para avaliação do local criado.
5. Usuário salva uma avaliação com nota, comentário e checklist.
6. Busca, mapa, ranking e estatísticas refletem os dados atualizados.
