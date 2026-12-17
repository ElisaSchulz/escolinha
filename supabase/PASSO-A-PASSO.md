# Área do aluno: como ligar (uma vez só)

Leva uns 15 minutos. Tudo é gratuito.

## 1. Criar a conta no Supabase
1. Entre em https://supabase.com e toque em **Start your project**. Dá para entrar com a conta do GitHub.
2. Crie um projeto novo (**New project**):
   - Nome: `escolinha`
   - Senha do banco: toque em **Generate a password** e guarde num lugar seguro.
   - Região: **South America (São Paulo)**
   - Plano: **Free**

## 2. Criar as tabelas e as regras de acesso
1. No menu da esquerda, abra **SQL Editor** e toque em **New query**.
2. Copie todo o conteúdo do arquivo [`configurar.sql`](configurar.sql) e cole lá.
3. **Na última linha**, troque `email-da-tia@exemplo.com` pelo e-mail da tia Lilian (tudo minúsculo).
4. Toque em **Run**. Deve aparecer "Success".

## 3. Desligar a confirmação por e-mail
O envio de e-mail gratuito do Supabase só funciona para a própria equipe do projeto, então o login é com e-mail e senha, sem e-mail de confirmação.
1. Abra **Authentication** › **Sign In / Providers** (ou **Providers** › **Email**).
2. Desligue **Confirm email** e salve.
3. Deixe ligado **Allow new users to sign up**. (Mesmo assim, só cria conta quem a professora cadastrou.)

## 4. Ligar o site ao Supabase
1. Abra **Project Settings** › **API** (ou **API Keys**).
2. Copie a **Project URL** e a chave **anon / publishable**. Essa chave pode ficar pública; nunca use a chave **service_role / secret**.
3. Cole as duas em [`aluno/config.js`](../aluno/config.js), junto com o WhatsApp da tia.

## 5. Primeiro acesso da professora
1. Abra `https://elisaschulz.github.io/escolinha/aluno/professora.html`
2. Toque em **Primeiro acesso? Crie sua senha**, use o e-mail colocado no passo 2 e escolha uma senha.
3. Pronto: no painel ela cadastra alunos e aulas.

## Bom saber
- **Vídeos:** suba no YouTube como **Não listado** e cole o link na aula. Assim não gasta o espaço do Supabase.
- **PDFs:** até 50 MB cada. O plano grátis tem 1 GB no total, o que dá centenas de PDFs.
- **Projeto pausado:** no plano grátis, se ninguém usar a área por 7 dias, o Supabase pausa o projeto. É só entrar em supabase.com e tocar em **Restore**.
- **Aluno esqueceu a senha:** no painel, aba Alunos, botão **Nova senha**.
- **Teoria musical por estágios:** todo aluno começa no estágio 1. Quando passar na prova, a professora toca em **Passou no estágio N** e o próximo estágio libera.

## Atualização: horários e agenda (dez/2026)
Se o projeto já estava ligado antes, rode esta linha uma vez no **SQL Editor**:
```sql
alter table public.alunos add column if not exists horarios jsonb not null default '[]'::jsonb;
```
Depois disso, a ficha do aluno ganha "Horário das aulas" e o painel ganha a aba **Agenda**.
