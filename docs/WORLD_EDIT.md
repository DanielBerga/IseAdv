# Editar regiões no Babylon.js Editor (Jardim do Eco e Área Técnica)

02/11/2026 · M2 + M3. O Babylon.js Editor (`5.5.3`) é a ferramenta de autoria visual aprovada e o JSON em `content/regions/*.json` continua sendo a fonte única do jogo.

- **Para editar o Jardim do Eco (`adventure.scene`) pelo painel Windows sem usar PowerShell:** veja o roteiro passo a passo de 5 minutos em **[EDITAR_AVENTURA.md](EDITAR_AVENTURA.md)**.
- **Para editar a Área Técnica (`technical.scene`) ou usar a linha de comando (`world:*`):** siga as instruções abaixo.

---

## 1. Fluxo Visual pelo Painel (`ISEKAI-Painel.exe` / `Abrir Painel.cmd`)

Dê duplo clique em **`Abrir Painel.cmd`** (ou execute `artifacts\operator\ISEKAI-Painel.exe`):

1. Escolha a região ativa nos dois primeiros botões:
   - **Região: Jardim do Eco** (`content/regions/adventure.json` ↔ `pilots/editor-m13/project/assets/adventure.scene`)
   - **Região: Área técnica** (`content/regions/technical.json` ↔ `pilots/editor-m13/project/assets/technical.scene`)
2. Com todas as janelas do `BabylonJS Editor` fechadas, clique em **Abrir no Editor**.
3. No painel **Graph** do Editor, selecione sempre a raiz **`isekai:<id>`** (nunca os filhos `modelo:*`, `forma:*` ou `guia:*`), ajuste a transformação permitida e salve com **`Ctrl+S`**.
4. No painel, clique em **Conferir alterações** (dry-run), depois em **Aplicar alterações** e em **Reiniciar jogo** (ou **Iniciar jogo**) + **Abrir jogo**.
5. Para desfazer a última aplicação da região selecionada, clique em **Reverter última aplicação**. Se o Editor estiver fechado, a cena `.scene` também é sincronizada automaticamente com o JSON restaurado.

---

## 2. Comandos Equivalentes no PowerShell (`--region technical|adventure`)

No PowerShell, na pasta do projeto (`C:\Users\vaniv\DAN\IseAdv`):

```powershell
# Região técnica (padrão dos scripts CLI para compatibilidade com M2):
npm.cmd run world:edit
npm.cmd run world:preview
npm.cmd run world:apply
npm.cmd run world:status
npm.cmd run world:undo -- --dry-run
npm.cmd run world:undo

# Jardim do Eco (região adventure explícita):
npm.cmd run world:edit -- --region adventure
npm.cmd run world:preview -- --region adventure
npm.cmd run world:apply -- --region adventure
npm.cmd run world:status -- --region adventure
npm.cmd run world:undo -- --region adventure --dry-run
npm.cmd run world:undo -- --region adventure
```

Antes de executar `world:edit`, **salve e feche todas as janelas do BabylonJS Editor, inclusive Dashboard**. O comando prepara a cena correspondente (`technical.scene` ou `adventure.scene`) a partir do JSON atual ou reabre a cena salva preservando edições pendentes. As cenas `example.scene`, `technical.scene` e `adventure.scene` coexistem no projeto isolado sem sobrescrever umas às outras.

---

## 3. Regras de Edição por Tipo de Objeto (`isekai:<id>`)

No Graph, selecione sempre o **pai `isekai:ID`**. As unidades do Editor (`100 unidades = 1 metro`) são convertidas automaticamente pelo adaptador:

- **Decorações GLB sem colisor vinculado** (`marker-*` na área técnica; `tree-*`, `rock-*`, `flag-*`, `banner-*`, `monument-*`, `path-*`, `walk-plaza-*` na aventura):
  - Aceitam translação `X/Y/Z`, rotação em `Y` (yaw) e escala positiva `X/Y/Z`.
- **Caixas AABB da área técnica** (`isekai:block-west`, `isekai:block-east`, `isekai:box-*`):
  - Têm pivô na base (`Position Y = 0`); `Scale X/Y/Z` define largura, altura e profundidade em metros; não aceitam rotação.
- **Obstáculos GLB com colisor(es) AABB vinculado(s) na aventura** (`isekai:house-0..3` → `house-body-0..3`; `isekai:trail-arch` → `arch-left` e `arch-right`):
  - Mover a raiz `isekai:<id>` em `X/Z` move automaticamente todos os seus colisores vinculados mantendo o deslocamento local de cada um (incluindo o vão central aberto da arcada `isekai:trail-arch`).
  - Como os colisores do servidor são AABB alinhados aos eixos no chão, esses obstáculos exigem `Position Y = 0` e mantêm sua rotação e escala originais; rotações ou reescalas são recusadas na validação com mensagem clara.
- **Entidades lógicas interativas do Jardim do Eco** (`isekai:discovery`, `isekai:sentinel`, `isekai:hub`):
  - Mover a raiz `isekai:<id>` atualiza simultaneamente o modelo visual e a posição lógica autoritativa no bloco `adventure` do JSON (incluindo o ponto seguro de retorno do farol em `(hub.x, hub.z - 3)`, validado contra os limites úteis e colisores).
- **Filhos técnicos (`forma:*`, `modelo:*`) e guias visuais (`guia:colisor:*`, `guia:interacao:*`, `guia:alcance:sentinel`, `guia:retorno-seguro:hub`):**
  - Servem apenas para preservar a malha/conversão glTF e mostrar volumes de colisão/interação no Editor (`doNotExport: true`, sem virar geometria do jogo). Não devem ser movidos, escalados, reparentados ou removidos individualmente.

---

## 4. Conflitos, Regeneração Explícita e Composição Mínima

Se **JSON e cena mudaram desde a última aplicação**, a preparação recusa escolher um lado silenciosamente. Para descartar a cena derivada (arquivando cópia completa em `pilots/world-edit/regions/<região>/archives/` ou `pilots/world-edit/archives/`) e regenerar a partir do JSON:

```powershell
npm.cmd run world:edit -- --region adventure --from-source
# ou para a área técnica:
npm.cmd run world:edit -- --from-source
```

Composição mínima por comandos na **área técnica** (com o Editor fechado e sem edições pendentes):

```powershell
npm.cmd run world:add -- box -10 8
npm.cmd run world:add -- marker -8 -8
npm.cmd run world:duplicate -- ID_EXISTENTE 8 -8
npm.cmd run world:remove -- ID_EXISTENTE --dry-run
npm.cmd run world:remove -- ID_EXISTENTE
```

**Add/Duplicate/Delete visual direto na UI do Editor não faz parte do escopo M2/M3**; exclusões ou duplicações feitas diretamente no Graph são recusadas pelo validador para evitar perda acidental de objetos.

Instalação oficial existente usada por padrão: `%USERPROFILE%\AppData\Local\Programs\BabylonJS Editor\BabylonJS Editor.exe` (configurável via `$env:BABYLON_EDITOR_EXE` se necessário). Detalhes internos da arquitetura estão em [WORLD_EDIT_INTERNALS.md](WORLD_EDIT_INTERNALS.md).
