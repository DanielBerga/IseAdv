# Arquitetura Interna do Fluxo de Autoria Visual (M2 + M3)

Plano M2: `CTX/ISEKAI_ADVENTURES_M2_Edicao_de_Regioes.md` · Plano M3: `CTX/ISEKAI_ADVENTURES_M3_Autoria_da_Aventura.md`  
Guias humanos: [`docs/EDITAR_AVENTURA.md`](EDITAR_AVENTURA.md) (Jardim do Eco via painel) e [`docs/WORLD_EDIT.md`](WORLD_EDIT.md) (referência geral e CLI).

---

## 1. Geração Determinística e Extração Multi-Primitiva (`scripts/world-edit.ts`)

- **Seletor explícito de região (`RegionKey = 'technical' | 'adventure'`):**
  - `technical` mapeia `content/regions/technical.json` ↔ `pilots/editor-m13/project/assets/technical.scene` (estado/transações preservados em `pilots/world-edit/`).
  - `adventure` mapeia `content/regions/adventure.json` ↔ `pilots/editor-m13/project/assets/adventure.scene` (estado/transações isolados em `pilots/world-edit/regions/adventure/`).
  - `example.scene` original do piloto M1.3 permanece intocada.
- **Extração de GLBs reais multi-primitiva:**
  - `extractGlbPrimitives(root, relativeAssetPath)` lê o binário GLB (`JSON` + chunk `BIN`) de qualquer asset registrado na região (`assets/test-marker-flat.glb` na área técnica e os 9 GLBs em `assets/night/*.glb` no Jardim do Eco), extraindo todas as primitivas (`positions`, `normals`, `uvs`, `indices`), fatores PBR (`baseColorFactor`, `metallicFactor`, `roughnessFactor`, `emissiveFactor`) e transformações de nós em sub-meshes filhos `modelo:<id>:<primitiva>` congelados sob a raiz `isekai:<id>`.
  - Apenas os arquivos `.babylonbinarymeshdata` efetivamente referenciados pela cena da região são gravados e rastreados por hash SHA-256 em `geometries/`, evitando falso positivo quando o Babylon.js Editor 5.5.3 limpa geometrias não referenciadas durante o `Save CTRL+S`.
- **Guias auxiliares não exportáveis (`guia:*`):**
  - Colisores vinculados a obstáculos geram caixas filhas semitransparentes `guia:colisor:<colliderId>` sob a raiz `isekai:<id>`.
  - Entidades lógicas (`discovery`, `sentinel`, `hub`) geram cilindros filhos `guia:interacao:*`, `guia:alcance:sentinel` e `guia:retorno-seguro:hub` com seus raios e deslocamentos reais.
  - Na leitura (`applyWorldSceneToRegion`), os filhos `guia:*` têm integridade estrutural verificada (rejeitando edição direta do filho, reparenting ou remoção) e são ignorados na geometria do jogo.

---

## 2. Vínculos de Colisores e Entidades da Aventura (`packages/shared/src/content.ts` + `scripts/world-edit.ts`)

- **Vínculo explícito `colliders?: string[]` em objetos visuais (`kind: 'asset'`):**
  - Em `content/regions/adventure.json`, `house-0..3` declaram `"colliders": ["house-body-0..3"]` e `trail-arch` declara `"colliders": ["arch-left", "arch-right"]`.
  - Mover a raiz `isekai:<id>` aplica o mesmo delta `(dx, dz)` a todos os colisores vinculados, preservando a relação local (como as duas colunas `dx = -4.5 m` e `dx = +4.5 m` de `trail-arch`, mantendo o vão central aberto).
  - Como os colisores do jogo são AABB alinhados aos eixos no chão, objetos com `colliders` vinculados exigem `Position Y = 0` e não aceitam alteração de `rotationY` ou `scale` (rejeitado com erro acionável indicando o objeto e os valores originais).
- **Sincronização das entidades interativas (`discovery`, `sentinel`, `hub`):**
  - Identificadas por `adventure.<role>.visualId === object.id`.
  - Mover `isekai:discovery`, `isekai:sentinel` ou `isekai:hub` atualiza simultaneamente `presentation.objects[i].transform.position` e `adventure.<role>.x / z` (mudando `rulesHash` e `revision` da região).
  - Para `hub`, `validateRegionContent` exige que tanto o farol quanto o destino seguro de retorno `(hub.x, hub.z - 3)` permaneçam dentro da margem útil do piso e fora de todos os colisores AABB.

---

## 3. Workspace, Transações, Painel e Proteção de Conflitos (`scripts/world-workspace.ts` + `ops/`)

- **Isolamento por região:** cada região mantém seu próprio `active.json`, `baseline/`, `transactions/` e `archives/`, impedindo que um `apply` ou `undo` na aventura afete a área técnica (e vice-versa).
- **Proteção de processo e conflitos:**
  - `edit` e comandos de composição verificam que não há nenhum processo `BabylonJS Editor` aberto antes de tocar na cena derivada; ao iniciar o Editor, `scripts/world-cli.ts` remove o diretório do Node/npm do `Path` do processo filho para evitar auto-atualização em segundo plano pelo Editor 5.5.3.
  - `preview` e `apply` leem o snapshot salvo com `Ctrl+S` sem fechar o Editor.
  - `undo` valida que o hash atual do JSON coincide exatamente com o `after` da transação; quando acionado pelo painel (`ops/operator.mjs`) com o Editor fechado, também ressincroniza a cena `.scene` automaticamente via `edit --from-source --no-open`.
- **Painel Windows (`ops/OperationPanel.cs` + `ops/operator.mjs`):**
  - Expõe seleção explícita de região (`select-adventure` / `select-technical`), `edit`, `preview`, `apply`, `undo`, `start`, `open`, `restart` e `stop` sobre a instância própria em `127.0.0.1:2577` e `127.0.0.1:5190`, preservando processos externos.
