## 1. Abertura

- [x] 1.1 `agent-build.tsx` com enxame, caixas, guias, scramble, HUD e pouso nos badges
- [x] 1.2 Alvos `data-build` no header e na Hero; badges com `data-agent-home`
- [x] 1.3 Tirar a splash e as entradas atrasadas da Hero; script no `<head>` com trava de 4 s
- [x] 1.4 Textos do HUD em pt, en e es

## 2. Conferência

- [x] 2.1 `tsc --noEmit`, `eslint` e `next build` sem erro
- [x] 2.2 No dev, em 1440 × 900 e 375 × 812: constrói, pousa, some o HUD, Esc pula com texto certo,
      Dev Tools sem `build`, sem erro no console
- [x] 2.3 Lighthouse com o `main` servido do mesmo jeito (04.12): desktop 89–93 contra 91, mobile 42–50 contra
      48–55 (diferença dentro do ruído do gtag/Clarity), acessibilidade 100 contra 96. O nome (LCP) fica visível
      desde a primeira pintura; o resto começa como esboço a 10% de opacidade
- [x] 2.4 Conferir em https://rayanneblima.github.io/ depois do deploy (04.12): mobile 96, desktop 99,
      acessibilidade 100, LCP 1,2 s e 0,7 s, como antes
- [x] 2.5 Clarity só na primeira interação: os cookies de terceiros dele seguravam Boas Práticas em 77
