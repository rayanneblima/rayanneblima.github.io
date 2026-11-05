## 0. Partida

- [x] 0.1 Registrar a rodada do MakeMeFindable de 19/10/2026 (78,05%) e a tabela do `proposal.md` em
      `.claude/docs/seo/makemefindable.md`; guardar o `curl` da raiz (4.485 bytes, `__next_error__`) como "antes"

## 1. Raiz com HTML de verdade (D1)

- [x] 1.1 `src/app/page.tsx`: trocar `redirect("/pt/")` por página estática com `metadata` (título, descrição,
      `openGraph`, `twitter`, `alternates.canonical` para `/pt/`) e link visível para `/pt/`
- [x] 1.2 `<meta httpEquiv="refresh" content="0; url=/pt/">` e `location.replace('/pt/')` inline; `npm run build` e
      conferir no `out/index.html` que o `refresh` saiu no `<head>`
- [x] 1.3 (Não foi preciso: o React 19 levou o `refresh` ao `<head>` no export.) Se o `refresh` não sair no `<head>`: `scripts/root-redirect.mjs` injeta a tag no `out/index.html` e entra no
      script `build` do `package.json`
- [x] 1.4 `out/index.html` não contém `__next_error__` e tem `<title>`, `og:image` e a canônica

## 2. Robôs e sitemap (D2, D3)

- [x] 2.1 `public/robots.txt`: remover os blocos de `GPTBot`, `ClaudeBot` e `Google-Extended`; manter `Allow: /` e o
      `Sitemap:`
- [x] 2.2 `src/app/sitemap.ts`: `lastModified = new Date()` no build
- [x] 2.3 `npm run build`; conferir `out/robots.txt` e `out/sitemap.xml`

## 3. Publicação e conferência

- [x] 3.1 Commit e push na `main`; acompanhar o workflow `Deploy to GitHub Pages`
      - 20/10/2026: publicado; os três workflows do dia terminaram em `success` (o último, 39481782540, com o
        `npm audit fix`)
- [x] 3.2 `curl -s https://rayanneblima.github.io/` mostra título, `og:image`, canônica e `refresh`; abrir no navegador
      chega em `/pt/`
      - 04/11/2026: título "Rayanne B. Lima — Full Stack Engineer", `og:image` `/images/og/og-image.png` (200,
        166 KB), canônica `/pt/`, `refresh` `0; url=/pt/`, nenhum `__next_error__`
- [x] 3.3 Colar o link sem caminho no WhatsApp e no LinkedIn (Post Inspector) e conferir título e imagem
      - 04/11/2026: fica com a Rayanne (precisa do WhatsApp e do login no LinkedIn). As tags que a prévia lê estão no
        ar (3.2); a change foi arquivada sem esperar esta conferência
      > 05/11/2026: prévia do link conferida pela Rayanne, ok.

## 4. Search Console (D4)

- [x] 4.1 (Rayanne) Criar a propriedade de prefixo de URL `https://rayanneblima.github.io/` no GSC e copiar o token da
      meta tag
      - 20/10/2026: propriedade criada na conta pulsatrixapps@gmail.com e verificada na hora pelo **Google Analytics**
        (o GA4 do portfólio é da mesma conta). A tag HTML entra como segundo método, para a verificação não depender
        só do gtag.
- [x] 4.2 `src/app/[locale]/layout.tsx` e `src/app/page.tsx`: `metadata.verification.google` com o token; publicar
      (ponto de código pronto: preencher `GOOGLE_SITE_VERIFICATION` em `src/lib/site.ts`; vazio não emite tag)
- [x] 4.3 (Rayanne) Clicar em "Verificar" no GSC e enviar `https://rayanneblima.github.io/sitemap.xml`
      - 20/10/2026: sitemap enviado (a URL responde 200, 3 URLs, `lastmod` do build). Logo após o envio o GSC mostrou
        "Não foi possível buscar", status inicial comum; conferir no próximo rastreio.
- [x] 4.4 Pelo MCP do GSC: `list_sites` mostra a propriedade; `inspect_url` de `/pt/` (anotar o estado)
      - 04/11/2026: `https://rayanneblima.github.io/` em `list_sites` (siteOwner). `/pt/`: "Submitted and indexed",
        rastreada em 02/11, robots liberado, veredito PASS. Sitemap sem erro, ainda "pending" desde o envio de 20/10

## 5. Fechamento

- [x] 5.1 Rodar o MakeMeFindable de novo e registrar a segunda leitura em `.claude/docs/seo/makemefindable.md`
      > 2ª rodada (20/10/2026): **78,05%**, igual à de 19/10, como previsto no design (a ferramenta já via a página
      > renderizada). O ganho real está no `curl` da raiz (título, og:image, canônica) e no Search Console. Restam: SPF (é
      > o domínio do GitHub), Image alt text com 1 (logo da tela de abertura, decorativo), Plaintext email (o e-mail de
      > contato, aceito), Domain Age, HTML page size (232 KB, payload do Next), Inline CSS, Media query, Meta description e
      > Modern media, avisos aceitos.
- [x] 5.2 Duas semanas depois: `search_analytics` do GSC (cliques, impressões, consultas) anotado no mesmo arquivo
      - 04/11/2026 (21/10 a 03/11): 0 cliques, 11 impressões, posição média 11,2, tudo em `/pt/`. Consultas: "rayanne b"
        (posição 3) e "rayanne lima" (posição 10). A partir daqui, a Sofia (Tucano) acompanha toda segunda
