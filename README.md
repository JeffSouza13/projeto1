# Núcleo SaaS

Estrutura inicial de uma plataforma SaaS com Next.js App Router, TypeScript, Tailwind CSS e Supabase.

## Ambiente

1. Instale Node.js LTS, npm e Git.
2. Copie `.env.example` para `.env.local`.
3. No Supabase Dashboard, acesse **Settings → API** e preencha `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (ou a `anon` key legada).
4. Execute `npm install` e `npm run dev`.

Abra `http://localhost:3000`.

## Scripts

- `npm run dev`: desenvolvimento local.
- `npm run lint`: validação ESLint.
- `npm run build`: build de produção.
- `npm run start`: executa o build de produção.

## Migration do Supabase

Execute `supabase/migrations/202612260001_create_profiles.sql` no Supabase Dashboard → **SQL Editor**, ou aplique-a com a Supabase CLI após vincular o projeto. A migration cria `profiles`, RLS, trigger de sincronização com `auth.users` e atualização automática de `updated_at`.

Para esta etapa, execute também `supabase/migrations/202612260002_security_roles_and_rls.sql`. O primeiro usuário criado recebe a função `user`. Para promover o primeiro administrador, faça uma alteração manual controlada no SQL Editor, por exemplo `update public.profiles set role = 'admin' where id = '<uuid-do-usuario>';`. Depois disso, toda a administração passa pelas rotas server-side protegidas.

Adicione `SUPABASE_SERVICE_ROLE_KEY` somente ao `.env.local` ou às variáveis privadas da Vercel. Essa chave é usada exclusivamente em `lib/supabase/admin.ts` e `app/api/admin/users/route.ts`; ela nunca deve ser prefixada com `NEXT_PUBLIC_`.

Configure também em Authentication → URL Configuration a URL local `http://localhost:3000/auth/callback` e, em produção, a URL do domínio da Vercel.

## Funcionalidades atuais

- Cadastro, login, logout e confirmação de e-mail via Supabase Auth.
- Recuperação e redefinição segura de senha.
- Perfil próprio com edição de nome.
- Dashboard protegido por sessão.
- Papéis `user` e `admin`, com área administrativa protegida no servidor.
- RLS e triggers PostgreSQL para impedir acesso a perfis de terceiros e escalação de privilégio.

## Testes e qualidade

```bash
npm run lint
npm test
npm run build
```

Os testes Vitest cobrem as validações de autenticação e verificam as salvaguardas presentes nas migrations e na rota administrativa. Testes contra Auth/RLS reais exigem um projeto Supabase configurado; eles devem ser executados após aplicar as migrations usando dois usuários de teste (comum e administrador).

## Git e GitHub

O projeto usa a branch local `main`, mantém `package-lock.json` e ignora `.env*`, exceto `.env.example`. Para conectar ao GitHub:

```bash
git remote add origin https://github.com/SEU_USUARIO/SEU_REPOSITORIO.git
git add .
git commit -m "chore: prepare project for production"
git push -u origin main
```

Nunca faça commit de `.env.local`, chaves Supabase ou arquivos `.pem`.

## Deploy na Vercel

1. Faça push do repositório para o GitHub.
2. Na Vercel, crie um projeto importando esse repositório.
3. Mantenha o preset Next.js e o comando padrão `npm run build`.
4. Em **Settings → Environment Variables**, adicione para Production, Preview e Development:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (somente variável privada do servidor)
5. Faça um novo deploy.
6. Configure o domínio em **Settings → Domains**. A Vercel fornece HTTPS automaticamente para o domínio configurado.

No Supabase, em **Authentication → URL Configuration**, use a URL final da aplicação como Site URL e adicione `https://seu-dominio.com/auth/callback` às Redirect URLs. Mantenha também a URL local para desenvolvimento.

## Banco, migrations e backups

As migrations devem ser aplicadas em ordem e versionadas junto do código. Em um ambiente com Supabase CLI vinculado, valide os comandos disponíveis com `supabase --help` antes de executar migrations. Em produção, aplique mudanças primeiro em um projeto de staging, revise RLS e só então promova para produção.

Não apague dados existentes para corrigir schema. Prefira migrations aditivas, `add column if not exists`, backfills explícitos e uma migration posterior para remoções após período de compatibilidade. Ative backups do plano Supabase adequado; no plano gratuito, mantenha exportações lógicas periódicas fora do projeto.

## Manutenção e evolução

Antes de cada alteração:

1. Rode `npm run lint`, `npm test` e `npm run build`.
2. Revise qualquer migration e suas políticas RLS.
3. Atualize o `.env.example` quando uma variável nova for introduzida.
4. Use Preview Deployments da Vercel para validar mudanças.
5. Faça backup antes de migrations destrutivas.

A arquitetura está preparada para evoluir com multi-tenant, empresas, planos, assinaturas, cobrança, integrações e IA. Esses módulos ainda não foram implementados.
