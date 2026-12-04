## Why

A home abria com uma tela de splash fixa (logo, nome e cargo) por 2,5 s e só depois a Hero entrava,
com atrasos de até 3,5 s. Os badges de tecnologia que pairam na Hero não tinham papel nenhum na
abertura. A landing do Framework Agents mostrou um loading melhor: um enxame de agentes constrói a
página na frente de quem chega.

## What Changes

- **Sai a splash** (`splash-screen.tsx` e o CSS dela) e saem as animações de entrada atrasadas da Hero.
- **Os 8 badges viram agentes:** começam em volta do logo no centro, se espalham e constroem o header
  e a Hero. Cada elemento marcado com `data-build` começa como esboço apagado, ganha uma caixa de seleção
  com rótulo (e às vezes guias) e ganha cor (`box`) ou se forma por texto embaralhado (`scramble`: cargo,
  nome e headline). O nome fica visível desde o início (é o LCP).
- **Pouso:** no fim, cada agente voa até o lugar do seu badge na Hero e vira ele. No mobile, onde os
  badges ficam escondidos, os agentes saem pela borda.
- **HUD:** pílula embaixo com agentes, camadas feitas, barra e "Pular" (Esc também pula). No fim mostra
  "Construído por 8 agentes em X s" e some.
- **Quando não roda:** só na home (`/`, `/pt/`, `/en/`, `/es/`). Com `prefers-reduced-motion`, sem JS
  ou se o JS não montar em 4 s, a página aparece pronta.

## Capabilities

### New Capabilities

- `abertura`: a animação de abertura da home.

## Impact

- `src/components/ui/agent-build.tsx` (novo): enxame, caixas de seleção, HUD e `TagBubble`.
- `src/components/sections/hero.tsx`: badges usam `TagBubble` e `data-agent-home`; alvos `data-build`.
- `src/components/layout/header.tsx`: logo, nav e ações como alvos.
- `src/app/[locale]/layout.tsx`: sai `<SplashScreen />`; script no `<head>` liga `html.build`.
- `src/app/globals.css`: sai o CSS da splash e das entradas da Hero; entra o do build.
- `src/i18n/messages/{pt,en,es}.json`: `hero.build` (agentes, camadas, pular, concluído).
- Badges: texto escuro nos fundos claros e rosa/violeta um pouco mais fechados, para 4,5:1 de contraste.
- Currículo PT-BR: link novo do Drive em `hero.tsx` e `public/llms.txt`.
