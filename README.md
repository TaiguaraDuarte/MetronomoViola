# 🎵 Metrônomo Viola

Metrônomo para estudar **viola caipira**, com as **batidas da mão direita** (setas ↓ ↑) acendendo no ritmo e som de viola sintetizado em afinação **Cebolão Ré**.

Funciona direto no navegador do celular e pode ser **instalado na tela inicial como um app** (PWA), inclusive sem internet depois da primeira abertura.

## Como usar

1. Abra o link do app no celular (Chrome no Android, Safari no iPhone).
2. Para instalar:
   - **Android (Chrome):** menu ⋮ › **Adicionar à tela inicial**
   - **iPhone (Safari):** Compartilhar › **Adicionar à Tela de Início**
3. Toque no **play**. O navegador só libera o som depois de um toque.

## Funcionalidades

- **Andamento** de 40 a 220 bpm: botões − / +, barra deslizante, digitar o valor ou **Tap** (toque no ritmo).
- **Compasso** 2/4, 3/4 ou 4/4 e **notas por tempo** (1 a 4).
- **Seguir as setas:** a seta do movimento atual fica amarela, em tamanho grande, no ritmo do metrônomo.
- **Batidas** da apostila do professor e **editor** para criar e salvar as suas.
- **Sons:** Viola (padrão, toca a própria batida), Madeira, Bip e Agudo.
- **Acento** no 1º tempo e **contagem** de um compasso antes de começar.
- **Treino progressivo:** começa num andamento e sobe sozinho a cada X compassos.
- **Aviso de pausa** para descansar as mãos (1 a 30 minutos) e tempo de estudo.
- Tudo fica **salvo no aparelho**.

## Batidas

Cada seta dura um clique do metrônomo e a batida se repete em ciclo. Ao escolher a batida, o app já ajusta **compasso, notas por tempo e andamento** (dá para mudar depois).

Embaixo das setas aparece a contagem: **número** no ↓ (e no abafado), **"e"** no ↑, vazio na pausa. Ex.: Guarânia = 1 e 2 e 3.

| Ritmo | Setas | Compasso | Notas por tempo | bpm |
|---|---|---|---|---|
| Toada | ↓ ↑ ↓ ↓ | 4/4 | 1 | 80 |
| Cateretê | ↓ · ↓ ↑ · ↑ ↓ · | 4/4 | 2 | 99 |
| Cururu | ↓ · ✕ ↑ ↓ · ✕ · | 2/4 | 4 | 85 |
| Pagode de viola | ↓ ↑ ✕ ↑ ✕ ↑ | 2/4 | 3 | 90 |
| Valsa / Valsa caipira | ↓ ↓ ↓ | 3/4 | 1 | 110 |
| Xote | ↓ ↓ ↓ ↑ ↓ | 2/4 | 2 | 90 |
| Guarânia | ↓ ↑ ↓ ↑ ↓ · | 3/4 | 2 | 85 |
| Pop / Balada | ↓ · · · ↓ · · ↑ · ↑ · ↑ ↓ · · · | 4/4 | 4 | 72 |

Legenda: ↓ baixo · ↑ cima · ✕ abafar · · pausa (o som continua, só não tem golpe)

## Arquivos

| Arquivo | O que tem |
|---|---|
| `index.html` | As 3 telas: Metrônomo, Batidas e Som e treino |
| `style.css` | Cores e visual |
| `app.js` | Lógica das telas e a versão do app (`VERSION`) |
| `engine.js` | Motor de som com Web Audio: cliques agendados no relógio do áudio (tempo preciso) e viola sintetizada |
| `patterns.js` | Lista de batidas |
| `manifest.webmanifest`, `sw.js`, `icons/` | O que torna o site instalável e funcionando offline |

## Como mudar as batidas

Em `patterns.js`, cada batida é uma sequência de letras:

```js
{ name: 'Toada', strokes: 'dudd', fingers: '', beats: 4, subdiv: 1, bpm: 80 },
```

`d` = ↓ baixo · `u` = ↑ cima · `x` = abafar · `.` = pausa

`beats` = tempos do compasso, `subdiv` = notas por tempo, `bpm` = andamento inicial.

`fingers` é opcional: a letra mostrada em cima de cada seta (P, i, R, D), na mesma posição.

## Como publicar uma nova versão

1. Faça as mudanças nos arquivos.
2. Em `app.js`, atualize a versão: `const VERSION = '1.0.5';`
3. Em `sw.js`, mude o nome do cache: `const CACHE = 'metronomo-1.0.5';`
   (sem isso, os celulares podem continuar com a versão antiga)
4. Suba os arquivos no GitHub. O GitHub Pages atualiza o site em 1 ou 2 minutos.

## Testar no computador

O app usa módulos JavaScript, então precisa de um servidor local:

```
npx serve .
```

Ou, no VS Code, use a extensão **Live Server** e abra o `index.html` com ela.

## Tecnologia

HTML, CSS e JavaScript puros, sem frameworks e sem etapa de build. Som com a **Web Audio API**. Hospedado no **GitHub Pages**.

---

Desenvolvido por **Taiguara Duarte** · Versão 1.0.5
