# Blog & Portfólio — Gabriel Teodoro

Blog e portfólio pessoal do **Gabriel Teodoro** (`GabrielTeodoro7`, Cidade Ocidental — Goiás).
Software Developer, estudante de Cybersecurity.

**Site no ar:** https://gabrielteodoro7.github.io/meu-site/
**Repositório:** https://github.com/GabrielTeodoro7/meu-site

## O que é

- **Sobre mim** — quem é o Gabriel, o que ele faz, tecnologias.
- **Ao Vivo** — (futuro, leve) lives na Kick; sem chat embutido, comentários ficam na Kick.
- **Muay Thai** — (futuro) treinos e bastidores; Gabriel é professor de Muay Thai.
- **Projetos** — atualizado automaticamente a partir do GitHub (veja abaixo).
- **Resenha** — pensamentos, fotos e bastidores, estilo feed.
- **Conquistas & Certificados** — conquistas e certificados do Gabriel.
- **Jogos & Roblox** — jogos, programas e mundos no Roblox.
- **Jornada** — (futuro) a jornada para virar influenciador, como o Lorde Coringa.
- **Criativo** — ideias e experimentos.

## Animações (referências do Gabriel)

Estilo MotionSites / scrollytelling com GSAP ScrollTrigger, leve e sem vídeo de fundo:

- Texto animado no hero (linhas em cascata + gradiente deslizando).
- Scroll-reveal das seções e cards ao rolar (GSAP ScrollTrigger).
- Efeito 3D: o orb J.A.R.V.I.S. gira em 3D e segue o mouse; os cards inclinam em 3D no hover.
- Fundo em movimento: a grade azul desliza devagar.
- Transição suave na troca de abas.
- Tudo com guarda: se o CDN do GSAP falhar, o site continua visível e funcional.
  Respeita `prefers-reduced-motion`.

## Regras do site (decisão do Gabriel)

- **Só o Gabriel posta.** Só ele tem login de admin. Visitantes são somente leitura:
  sem cadastro, sem login de visitante e **sem comentários**.
- **Sem banco de dados pago.** Não há servidor nem banco sempre ligado.
  Os posts são arquivos no repositório (`posts/*.md` + `posts.json`), não uma tabela.
- **Automático pelo GitHub.** Um repositório novo aparece na aba Projetos sozinho,
  e um post novo vai ao ar quando o arquivo entra no repositório.

## Tecnologias — só as que o Gabriel já usa

Igual aos projetos dele, nada de tecnologia nova:

- **PedeON:** HTML, CSS, JavaScript + Supabase.
- **Aprimore 7.0 e LaunchControl:** frontend HTML/CSS/JavaScript vanilla,
  backend Java 25 + Jakarta Servlet 6.1 + MySQL via Maven WAR (`pom.xml`).

Neste site:

- **Front (o site no ar):** HTML, CSS e JavaScript vanilla — `index.html`, `styles.css`, `app.js`.
- **Backend (uso futuro, no repositório):** `backend/pom.xml` (Java 25, Jakarta Servlet 6.1,
  MySQL) + `backend/src/main/java/br/com/gabriel/blog/BlogServlet.java`, no mesmo padrão
  do Aprimore e do LaunchControl.
- **Hospedagem gratuita:** GitHub Pages, via `.github/workflows/pages.yml`
  (publica automaticamente a cada push na `main`).

> Por que o site no ar não usa o Java + MySQL? Porque isso exigiria um servidor
> e um banco ligados 24h — ou seja, custo. O back-end fica no repositório, pronto
> para o futuro, e o site funciona estático e grátis.

## Como funciona a automação

1. **Projetos:** `app.js` busca ao vivo `https://api.github.com/users/GabrielTeodoro7/repos`
   e renderiza os repositórios. Criou um repo novo? Ele aparece aqui, sem post manual.
2. **Posts (Resenha):** `app.js` lê `posts.json`. Cada post também tem um arquivo
   Markdown em `posts/AAAA-MM-DD-slug-do-titulo.md`.
3. **Deploy:** a cada push na branch `main`, o workflow `pages.yml` publica o site
   no GitHub Pages automaticamente.

## Como postar (só o Gabriel — admin)

Abra `admin.html` no site e siga as instruções da página:

1. Escreva título, data e texto.
2. Clique em **“Gerar arquivo do post”**.
3. Com um token do GitHub (Fine-grained, só para este repositório,
   permissão `Contents: Read and write`), clique em **“Publicar direto no GitHub”**.
   O painel cria o arquivo em `posts/` via API do GitHub — o commit acontece
   automaticamente, sem abrir o git manualmente.
4. Adicione a entrada correspondente em `posts.json` para o post aparecer na Resenha.
   (O token é digitado só na aba do navegador e nunca é salvo no repositório.)

Sem token, dá para gerar o arquivo na mesma página e subir manualmente pelo GitHub.

## Para ativar o site (uma vez)

Se o GitHub Pages ainda não estiver ativo, em **Settings → Pages** do repositório,
em **Build and deployment → Source**, escolha **GitHub Actions**. Depois disso,
cada push na `main` publica sozinho.

## Estrutura

```text
index.html                 # site: abas Ao Vivo, Muay Thai, Sobre mim, Projetos, Resenha, Conquistas, Jogos & Roblox, Jornada, Criativo
styles.css                 # tema escuro, azul estilo J.A.R.V.I.S. + animações (fundo em movimento, orb 3D, gradiente)
app.js                     # abas + GitHub API (projetos) + posts.json (resenha) + GSAP/ScrollTrigger
admin.html                 # área só do Gabriel: gera/publica posts via API do GitHub
posts.json                 # lista de posts da Resenha
posts/                     # um arquivo .md por post
.github/workflows/pages.yml  # deploy automático no GitHub Pages
backend/pom.xml            # Java 25 + Jakarta Servlet + MySQL (uso futuro)
backend/src/.../BlogServlet.java
```

## O que falta preencher (conteúdo do Gabriel)

- Certificados (título, instituição, data) — envie e eu adiciono na aba Conquistas.
- Fotos e links dos mundos no Roblox — aba Jogos & Roblox.
- Novos posts na Resenha — use a `admin.html`.
