## ADDED Requirements

### Requirement: Agentes constroem a home
Ao abrir a home, os badges de tecnologia da Hero SHALL aparecer como agentes que constroem o header e a
Hero: cada elemento marcado ganha uma caixa de seleção com rótulo e só então aparece. No fim, cada
agente MUST pousar no lugar do seu badge, sem duplicar o badge na tela.

#### Scenario: Primeira visita no desktop
- **WHEN** alguém abre `/pt/` em 1440 × 900
- **THEN** os agentes saem do logo no centro, constroem header e Hero em poucos segundos e terminam
  parados nas posições dos badges

### Requirement: Pular a abertura
O HUD SHALL ter um botão "Pular", e a tecla Esc MUST ter o mesmo efeito. Pular mostra tudo na hora,
com os textos originais (sem caracteres embaralhados).

#### Scenario: Esc no meio
- **WHEN** a pessoa aperta Esc durante a construção
- **THEN** todos os elementos aparecem e o nome e a headline estão com o texto certo

### Requirement: Sem animação quando não cabe
A abertura MUST NOT rodar com `prefers-reduced-motion`, fora da home ou sem JS. Se o JS não montar em
4 s, a página SHALL aparecer pronta.

#### Scenario: Página de Dev Tools
- **WHEN** alguém abre `/pt/dev-tools/`
- **THEN** a página aparece sem a classe `build` e sem o enxame
