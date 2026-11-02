# Relatório Consolidado — Marco M3: Autoria Visual da Aventura

Data: `02/11/2026`  
Agente implementador: Antigravity (Google DeepMind)  
Pasta efetiva: `C:\Users\vaniv\DAN\IseAdv` (notebook Windows 11 Home Single Language 25H2 de referência: `i5-1235U`, `Intel UHD Graphics`, `8 GB` RAM)  
Planos de referência: [`CTX/ISEKAI_ADVENTURES_M3_Autoria_da_Aventura.md`](../CTX/ISEKAI_ADVENTURES_M3_Autoria_da_Aventura.md) e [`CTX/ISEKAI_ADVENTURES_Base_do_Projeto.md`](../CTX/ISEKAI_ADVENTURES_Base_do_Projeto.md) (`v0.14`)  
Guias entregues: [`docs/EDITAR_AVENTURA.md`](EDITAR_AVENTURA.md) (roteiro de 5 min pelo painel) e [`docs/M3_REVISAO.md`](M3_REVISAO.md) (itens de revisão humana vs fora de escopo)

---

## 1. Resumo Executivo por Subfase (M3.0 a M3.4)

### M3.0 — Reconhecimento de estado, Git, checkpoint e decisão arquitetural
- **Identidade Git local configurada conforme instrução explícita do usuário:** `DanBerga <danbergalima@gmail.com>` (apenas no repositório local, sem remoto inventado nem `push`).
- **Reconciliação documental:** `CTX/ISEKAI_ADVENTURES_Base_do_Projeto.md` atualizado para `v0.14` (preservando `v0.13` em `CTX/archive/ISEKAI_ADVENTURES_Base_do_Projeto_v0.13.md`), `CTX/ISEKAI_ADVENTURES_M3_Autoria_da_Aventura.md` copiado para `CTX/` e `AGENTS.md` atualizado com a autorização corrente de M3.
- **Checkpoint pré-M3 e commit de linha de base:**
  - `artifacts/checkpoints/m3-2026-11-02-before.zip` (`703` arquivos, SHA-256 `4bbe83d3ab04dd2594b3abaf0140dd9fd07f9a542ac61cd374d868f74121e071`).
  - Commit inicial de baseline antes das mudanças de código de M3: `1f92041` (`chore: baseline pre-M3 apos auditoria de adocao`).
- **Decisão arquitetural registrada em [`docs/DECISIONS.md`](DECISIONS.md):** estender o contrato de objetos visuais (`kind: 'asset'`) com o campo opcional explícito `colliders?: string[]` e derivar `pilots/editor-m13/project/assets/adventure.scene` a partir dos 9 GLBs reais em `apps/client/public/assets/night/*.glb`, mantendo `content/regions/*.json` como fonte única.

### M3.1 — Seletor explícito de região e cena derivada `adventure.scene`
- **`WorldWorkspace` (`scripts/world-workspace.ts`) e CLI (`scripts/world-cli.ts`):** parametrizados por `--region technical|adventure` (mantendo `technical` como padrão de linha de comando para compatibilidade com M2 e scripts existentes).
- **Isolamento completo entre regiões:**
  - A região técnica continua usando `pilots/editor-m13/project/assets/technical.scene` e `pilots/world-edit/`.
  - O Jardim do Eco usa `pilots/editor-m13/project/assets/adventure.scene` e armazena seu estado, baseline, arquivos e transações em `pilots/world-edit/regions/adventure/`.
  - `example.scene` original do piloto M1.3 permanece preservada.
- **Extração multi-primitiva dos 9 GLBs reais da aventura (`scripts/world-edit.ts`):**
  - `extractGlbPrimitives` lê os binários GLB (`house.glb`, `arch.glb`, `tree.glb`, `rock.glb`, `relic.glb`, `beacon.glb`, `sentinel.glb`, `banner.glb`, `paving.glb`) e gera os sub-meshes filhos `modelo:<id>:<primitiva>` e materiais PBR correspondentes sob as **51 raízes `isekai:<id>`**.
  - Adicionados **11 filhos auxiliares `guia:*`** (`doNotExport: true`): `guia:colisor:house-body-0..3`, `guia:colisor:arch-left`, `guia:colisor:arch-right`, `guia:interacao:discovery`, `guia:interacao:sentinel`, `guia:alcance:sentinel`, `guia:interacao:hub` e `guia:retorno-seguro:hub`.
- **Idempotência de salvamento real no Babylon.js Editor 5.5.3:**
  - Durante o primeiro teste real de `File -> Save CTRL+S` em `adventure.scene`, observou-se que o Editor 5.5.3 remove arquivos `.babylonbinarymeshdata` não referenciados por nenhum mesh da cena (como a geometria de `templates.box` quando a cena não tem caixas puras). O gerador e o leitor foram ajustados para copiar e hashear apenas as geometrias efetivamente referenciadas pela cena, resultando em **`noOp: true` (`0` diffs)** após `Save CTRL+S` sem edições.

### M3.2 — Objetos visuais, colisões vinculadas e pontos interativos coerentes
- **Vínculo explícito de colisores (`packages/shared/src/content.ts`, `content/regions/adventure.json`, `scripts/create-night-content.mjs`):**
  - `house-0..3` vinculam `"colliders": ["house-body-0..3"]`; `trail-arch` vincula `"colliders": ["arch-left", "arch-right"]`.
  - Adicionar os metadados explícitos de vínculo em `adventure.json` manteve o `rulesHash` canônico idêntico (`a9145cb84f5fd60c7975c0bf1086728bb376bfe8086b774721887745206d0059`).
  - Mover `isekai:house-0..3` ou `isekai:trail-arch` em `X/Z` translada todos os colisores vinculados pelo mesmo `(dx, dz)`, preservando os deslocamentos locais (`dx = -4.5 m` e `dx = +4.5 m` nas colunas de `trail-arch`, mantendo o vão central aberto).
  - Como os colisores do servidor são AABB alinhados aos eixos no plano `XZ`, tentar girar (`rotationY`), escalar (`scale`) ou tirar do chão (`Position Y != 0`) um obstáculo com colisor AABB vinculado é recusado com erro claro indicando o objeto e os valores originais.
- **Sincronização das 3 entidades lógicas da aventura (`isekai:discovery`, `isekai:sentinel`, `isekai:hub`):**
  - Mover qualquer uma das 3 raízes atualiza simultaneamente a apresentação visual e as coordenadas lógicas autoritativas em `adventure.discovery`, `adventure.sentinel` ou `adventure.hub`.
  - Para `isekai:hub`, `validateRegionContent` valida tanto a posição do farol quanto o destino seguro de retorno adjacente `(hub.x, hub.z - 3)` contra as margens úteis da região e contra todos os colisores AABB.

### M3.3 — Integração ao Painel Nativo Windows (`ops/OperationPanel.cs` + `ops/operator.mjs`)
- **Painel WinForms atualizado e recompilado (`artifacts/operator/ISEKAI-Painel.exe`):**
  - Exibe a região ativa no topo (`Região selecionada: Jardim do Eco (adventure.scene)` por padrão) e oferece botões dedicados para **Região: Jardim do Eco**, **Região: Área técnica**, **Abrir no Editor**, **Conferir alterações**, **Aplicar alterações**, **Reverter última aplicação**, **Iniciar jogo**, **Abrir jogo**, **Reiniciar jogo** e **Parar jogo**.
  - Ao reverter pelo painel (`Reverter última aplicação`) com o Editor fechado, o supervisor restaura o JSON por transação/hash e também ressincroniza automaticamente o arquivo `.scene` derivado.
  - Verificado por `node scripts/test-operator.mjs` e por automação Win32 real sobre `ISEKAI-Painel.exe`.

### M3.4 — Verificação Automatizada e Ciclo Prático Fim a Fim
- **Suíte automatizada (`npm.cmd test`):** **49/49 testes aprovados** (`0` falhas), incluindo 4 novas suítes específicas de M3 em [`tests/world-edit.test.ts`](../tests/world-edit.test.ts):
  1. Round-trip sem alteração em `adventure.scene` (`noOp: true`, `rulesHash` e `sourceHash` preservados);
  2. Movimento de decoração (`flag-0`), obstáculo simples (`house-0` + `house-body-0`), obstáculo composto (`trail-arch` + `arch-left`/`arch-right` mantendo vão de `9 m`) e das 3 entidades lógicas (`discovery`, `sentinel`, `hub`) + rejeição pelo servidor nas coordenadas antigas e aceitação nas novas;
  3. Rejeição de rotação/escala/elevação em obstáculo AABB (`trail-arch`), rejeição de edição de filhos `guia:*` e rejeição de `hub` cujo retorno seguro `(hub.x, hub.z - 3)` caia fora do piso ou dentro de colisor;
  4. Isolamento estrito de transações e `undo` entre `adventure` e `technical`.
- **Ciclo prático real fim a fim (`docs/metrics/m3/e2e-verification.json`):**
  - Executado com `ISEKAI-Painel.exe` real + `BabylonJS Editor.exe` `5.5.3` real + servidor/cliente compilados + 2 sessões WebGL 2 reais no Microsoft Edge (`M3A` e `M3B` na sala `58MFRGdGA`), seguido de reversão pelo painel restaurando os hashes exatos originais.

---

## 2. Tabela de Verificações e Evidências de M3

| Item verificado | Método / Escopo | Ação executada | Evidência / Caminho | Resultado |
| --- | --- | --- | --- | --- |
| Compilação de conteúdo, tipos e build de produção | CLI (`content:build`, `typecheck`, `build`) | Validação das 2 regiões (`technical` 8 objetos; `adventure` 57 objetos), checagem TypeScript e bundle Vite | `content/generated/*.json`, `apps/client/dist/` | `COMPROVADO AGORA` (código `0`) |
| Suíte completa de testes automatizados (M0–M3) | `npm.cmd test` (`node --test`) | 49 testes cobrindo movimento, previsão, social, rede 150 ms, GLB lifecycle, M2, assets noturnos, aventura e 4 suítes novas M3 | `tests/world-edit.test.ts`, `tests/adventure.test.ts` | `COMPROVADO AGORA` (**49/49** passando) |
| Supervisor e protocolo do painel | `node scripts/test-operator.mjs` | Alternância de região (`adventure`/`technical`), `preview` no-op, subida em `2577`/`5190`, preservação de porta ocupada e encerramento limpo | `scripts/test-operator.mjs`, `ops/operator.mjs` | `COMPROVADO AGORA` (código `0`) |
| Abertura de `adventure.scene` no Babylon.js Editor 5.5.3 pelo painel | Clique Win32 em `Abrir no Editor` no `ISEKAI-Painel.exe` + inspeção CDP (`8315`) | Carregamento dos 9 GLBs noturnos, 51 raízes `isekai:*` e 11 guias `guia:*` no Editor 5.5.3 | `artifacts/m3/editor-adventure-loaded.png`, `docs/metrics/m3/e2e-verification.json` | `COMPROVADO AGORA` |
| Edição visual no Editor, `File -> Save CTRL+S` e reabertura | Inspector DOM do `BabylonJS Editor.exe` 5.5.3 + fechar + reabrir pelo painel | Movidos `isekai:flag-0`, `isekai:house-0`, `isekai:trail-arch`, `isekai:discovery`, `isekai:sentinel` e `isekai:hub`; salvo com `Ctrl+S` e confirmado na reabertura | `artifacts/m3/editor-adventure-edited-saved.png`, `docs/metrics/m3/e2e-verification.json` | `COMPROVADO AGORA` |
| `Conferir alterações` (`preview`) e `Aplicar alterações` (`apply`) pelo painel | Cliques Win32 em `ISEKAI-Painel.exe` | Preview acusou `12` alterações (6 visuais + 3 colisores vinculados + 3 pontos de aventura) sem tocar no JSON; Apply gravou transação `6f65df8f` e nova revisão `da079017...` | `docs/metrics/m3/e2e-verification.json`, `artifacts/operator/operation.log` | `COMPROVADO AGORA` |
| Jogo em 2 sessões reais WebGL 2 (colisão movida, vão da arcada, posições antigas vs novas, progresso independente e chat) | `Iniciar jogo` no painel + 2 abas Microsoft Edge (`M3A` e `M3B`, sala `58MFRGdGA`) | Colisão bloqueou na nova posição de `house-0` (`z = -24.79`); passagem livre pelo vão central da arcada movida (`(-2, 5)`); `E` recusado no relicário antigo `(19, 28)` e aceito no novo `(24, 32)`; sentinela derrotada na nova posição `(-8, 30)`; `E` recusado no farol antigo `(-18, -26)` e concluído no novo `(-14, -22)`; retorno seguro no farol movido `(-14, -25)` comprovado; `M3B` manteve progresso inicial; chat literal e guarda de foco validados (`0` erros de console) | `artifacts/m3/browser-adventure-completed.png`, `docs/metrics/m3/e2e-verification.json` | `COMPROVADO AGORA` |
| Reversão (`Reverter última aplicação`) pelo painel e restauração de hashes | Clique Win32 em `Reverter última aplicação` + `Reiniciar jogo` + `Parar jogo` | `adventure.json` voltou ao SHA-256 `b66d83caf75e...` e `rulesHash` `a9145cb84f5f...`; `technical.json` permaneceu em `10f0cd0e74b0...`; `adventure.scene` ressincronizada | `docs/metrics/m3/e2e-verification.json` | `COMPROVADO AGORA` |
| Conforto humano de arrastar gizmos 3D e teste físico `Alt+Tab` no Windows | — | Dependem da interação física humana no desktop `Default` do usuário (listados em [`docs/M3_REVISAO.md`](M3_REVISAO.md)) | [`docs/EDITAR_AVENTURA.md`](EDITAR_AVENTURA.md), [`docs/M3_REVISAO.md`](M3_REVISAO.md) | `PENDENTE DE REVISÃO HUMANA` |

---

## 3. Métricas de Execução dos Comandos de Autoria (Escopo: Processo Node Curto)

*Nota metodológica: os valores abaixo medem apenas o processo Node de curta duração de cada comando `world:*`, não o consumo do Babylon.js Editor, do navegador ou do servidor do jogo.*

- `world:edit -- --region adventure --from-source --no-open`: `~2.193–2.398 ms`, RSS `~90,0–96,2 MiB` (inclui leitura e extração binária das 27 primitivas dos 9 GLBs noturnos e escrita dos 185 arquivos de mesh e 29 materiais em `adventure.scene`).
- `world:edit -- --region adventure` (reabertura sem regenerar): `~876–1.010 ms`, RSS `~64,1–80,7 MiB`.
- `world:status -- --region adventure`: `~82 ms`, RSS `~65,5 MiB`.
- `world:undo -- --region adventure`: `~34–40 ms`, RSS `~56,8–57,0 MiB`.

---

## 4. Estado Final dos Arquivos, Hashes e Recuperação

- **Fontes autoritativas entregues limpas (sem deslocamentos residuais de teste):**
  - `content/regions/adventure.json`: SHA-256 `b66d83caf75e5868c704170bbc2871826f907807a954d79822900bb2a00356cb` (`rulesHash`: `a9145cb84f5fd60c7975c0bf1086728bb376bfe8086b774721887745206d0059`).
  - `content/regions/technical.json`: SHA-256 `10f0cd0e74b042a3d4e69014f9c09a166d25e7917b5320b9b905b8ef3fb8ec87` (`rulesHash`: `36f5b8e235cb83f5f8c8f519461a9971f0e3a209052120828009887836c96350`, preservando `marker-a` fora do piso).
- **Checkpoints disponíveis em `artifacts/checkpoints/`:**
  - Pré-auditoria: `adoption-2026-11-02-before.zip` (`701` arquivos, SHA-256 `b59d93d677fd16913b302da5f73cdfb1e085994e70085fe20fae54f75ef1986d`)
  - Pré-M3: `m3-2026-11-02-before.zip` (`703` arquivos, SHA-256 `4bbe83d3ab04dd2594b3abaf0140dd9fd07f9a542ac61cd374d868f74121e071`)
  - Pós-M3: `m3-2026-11-02-after.zip` (`2.725` arquivos, SHA-256 `18c21a0d9c2e1e9a7f0d92adb8c15886ee4e32989055d3480bbe73cd4e7ee826`)
  - Pacote local atualizado: `artifacts/isekai-technical-local.zip` (`2.994` arquivos verificados por SHA-256)
- **Processos ao encerrar:** todos os processos de teste (`ISEKAI-Painel.exe`, `BabylonJS Editor.exe`, `msedge.exe` e servidores nas portas `2577`/`5190`) foram encerrados normalmente (`0` listeners ativos nas portas do projeto).
