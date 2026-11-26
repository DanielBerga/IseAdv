# Editar o Jardim do Eco (M3 · Guia Rápido de 5 Minutos)

O **Jardim do Eco** (`content/regions/adventure.json`) é editável visualmente no **Babylon.js Editor 5.5.3** e operado pelo painel local do Windows, mantendo o JSON como fonte única da verdade para cliente e servidor autoritativo.

---

## 1. Abrir o painel e preparar a cena da aventura

1. Feche quaisquer janelas abertas do **BabylonJS Editor** (inclusive o *Dashboard*).
2. Na raiz do projeto (`C:\Users\vaniv\DAN\IseAdv`), dê duplo clique em **`Abrir Painel.cmd`** (ou execute `artifacts\operator\ISEKAI-Painel.exe`).
3. Confira no topo do painel:
   - **`Região selecionada: Jardim do Eco (adventure.scene)`** (se estiver na área técnica, clique em **`Região: Jardim do Eco`**).
4. Clique em **`Abrir no Editor`**.
   - O painel valida o JSON, gera/atualiza `pilots/editor-m13/project/assets/adventure.scene` (preservando `technical.scene` e `example.scene`) e abre o **BabylonJS Editor**.
   - Se o Editor abrir no *Dashboard*, dê duplo clique no projeto listado para abrir `adventure.scene`.

---

## 2. O que editar no Babylon.js Editor (`adventure.scene`)

No painel **Graph** (à direita do Editor), expanda a lista de objetos e selecione **sempre um nó raiz `isekai:<id>`**:

| Categoria | Raízes `isekai:<id>` | O que pode editar no Inspector | O que acontece ao aplicar |
| :--- | :--- | :--- | :--- |
| **Decorações** | `isekai:tree-0..9`, `isekai:rock-0..7`, `isekai:walk-plaza-0..5`, `isekai:path-0..7`, `isekai:flag-0..6`, `isekai:monument-0..4`, `isekai:banner-hub`, `isekai:banner-relic` | `Position` (`X`, `Y`, `Z`), `Rotation Y` e `Scaling` (`> 0`) | Atualiza `transform` visual no JSON (`100` unidades do Editor = `1` metro no jogo). |
| **Obstáculos com colisor AABB** | `isekai:house-0..3` (casas), `isekai:trail-arch` (arcada da trilha) e itens adicionados | `Position X/Z` e `Rotation Y` em múltiplos de `90°` (`0°`, `±90°`, `180°`); manter `Position Y = 0` e `Scaling` original | Move o modelo visual **e** rotaciona/reposiciona automaticamente os colisores AABB vinculados (`*-body` ou colunas `*-left`/`*-right`, trocando `width`/`depth` quando em `±90°`). |
| **Entidades interativas da aventura** | `isekai:hub` (Farol do Átrio), `isekai:discovery` (Relicário de Eco), `isekai:sentinel` (Sentinela) | `Position X` e `Position Z` no piso (`Position Y = 0`), `Rotation Y` e `Scaling` | Atualiza a posição visual **e** o ponto lógico autoritativo no servidor (alcance de interação de `3 m`, alcance de combate de `11 m` e retorno seguro do farol em `z - 3 m`). |

### Nós que NÃO devem ser editados diretamente
- **`modelo:<id>... (editar o pai)`**: malhas filhas com a geometria e cores PBR dos GLBs originais.
- **`guia:colisor:<id> (segue <pai> - nao exportar)`**: caixas semitransparentes âmbar que mostram onde estão os colisores das casas e das duas colunas da arcada; movem-se junto com o pai `isekai:<id>`.
- **`guia:interacao:<id>`, `guia:alcance:sentinel`, `guia:retorno-seguro:hub`**: guias visuais das áreas lógicas da aventura (incluindo o ponto `z - 3 m` onde o jogador reaparece ao perder toda a vida).
- **`referencia:piso (nao exportar)`**: piso de referência da região (`88 m × 104 m`).

> Se você alterar acidentalmente um filho `modelo:*` ou `guia:*`, ou girar/escalar uma casa/arcada com colisor AABB, a conferência/aplicação recusará a mudança com uma mensagem indicando exatamente qual objeto corrigir, sem tocar no JSON.

---

## 3. Exemplo prático testado (passo a passo)

Com `adventure.scene` aberta no Editor:

1. **Mover uma decoração (`isekai:flag-0`)**:
   - Clique em `isekai:flag-0` no **Graph**.
   - Em **Transforms -> Position**, mude de `X = -1500, Y = 0, Z = -1800` para **`X = -1350, Y = 0, Z = -1650`** (`-13,5 m, -16,5 m`).
2. **Mover um obstáculo com colisor duplo (`isekai:trail-arch`)**:
   - Clique em `isekai:trail-arch` no **Graph**.
   - Em **Position**, mude de `X = -500, Y = 0, Z = 200` para **`X = -200, Y = 0, Z = 500`** (`-2 m, 5 m`). Observe que as duas guias `guia:colisor:arch-left` e `guia:colisor:arch-right` acompanham a arcada mantendo a passagem central aberta.
3. **Mover um ponto interativo da aventura (`isekai:discovery` — Relicário)**:
   - Clique em `isekai:discovery` no **Graph**.
   - Em **Position**, mude de `X = 1900, Y = 0, Z = 2800` para **`X = 2400, Y = 0, Z = 3200`** (`24 m, 32 m`).
4. **Salvar no Editor**:
   - No menu superior do Editor, clique em **`File -> Save`** (ou pressione **`Ctrl+S`**) e aguarde concluir a barra de salvamento.

---

## 4. Conferir, aplicar e testar no jogo pelo painel

Volte à janela do **`ISEKAI-Painel.exe`**:

1. Clique em **`Conferir alterações`**:
   - Executa o *dry-run* sem alterar o JSON e lista no log os objetos visuais, colisores vinculados e pontos lógicos alterados.
2. Clique em **`Aplicar alterações`**:
   - Valida limites, colisores, spawns e ponto de retorno seguro do farol (`z - 3 m`), grava `content/regions/adventure.json`, atualiza `content/generated/adventure.json` e cria o recibo de transação em `pilots/world-edit/regions/adventure/transactions/`.
3. Clique em **`Iniciar jogo`** (ou **`Reiniciar jogo`** se já estava aberto):
   - **Importante:** reiniciar o jogo recarrega o mapa no servidor e reinicia sessões conectadas e progresso temporário em memória.
4. Clique duas vezes em **`Abrir jogo`** para abrir duas abas em `http://127.0.0.1:5190`:
   - Entre na mesma sala com dois apelidos (ex.: `A` e `B`).
   - Caminhe até a posição antiga do relicário (`19, 28`) e pressione **`E`**: o servidor não desbloqueia o poder ali.
   - Caminhe até a nova posição (`24, 32`) e pressione **`E`**: o poder é desbloqueado normalmente para a sua sessão, enquanto a outra sessão mantém progresso independente.

---

## 5. Reverter a última aplicação (`Undo`)

Para desfazer a última aplicação da região selecionada:

1. Feche o **BabylonJS Editor** (para que a cena também possa ser ressincronizada automaticamente).
2. No painel, com **`Região: Jardim do Eco`** selecionada, clique em **`Reverter última aplicação`**.
   - O painel verifica o hash de segurança (recusando se houver edição manual posterior conflitante), restaura `content/regions/adventure.json` e `adventure.scene` ao estado anterior, e preserva a `Área técnica` intacta.
3. Clique em **`Reiniciar jogo`** se quiser recarregar imediatamente a versão restaurada no servidor.

---

## 6. Adicionar, duplicar ou remover objetos (M4A)

Com o **BabylonJS Editor fechado** e sem alterações pendentes na cena:

1. No **`ISEKAI-Painel.exe`**, preencha a barra de composição (`Tipo`, `X (m)`, `Z (m)` e `ID`):
   - **`Adicionar em X,Z`:** cria o objeto no JSON e regenera a cena para a região selecionada. No **Jardim do Eco**, `house` já inclui seu colisor vinculado (`<id>-body`) e `arch` já inclui as duas colunas (`<id>-left` / `<id>-right`).
   - **`Duplicar ID p/ X,Z`:** copia um objeto existente (ex.: `house-0` ou `tree-0`) para a nova posição, clonando colisores vinculados com IDs únicos.
   - **`Remover ID`:** remove o objeto visual e seus colisores vinculados (os três pontos essenciais `hub`, `discovery` e `sentinel`, bem como colisores avulsos pertencentes a uma casa/arcada, são protegidos contra remoção parcial).
2. Clique em **`Reiniciar jogo`** se o servidor já estiver rodando para aplicar ao vivo, ou em **`Abrir no Editor`** para continuar ajustando visualmente.

---

## Equivalentes em linha de comando (opcional)

Todos os botões do painel usam os comandos abaixo no PowerShell:

```powershell
npm.cmd run world:edit -- --region adventure
npm.cmd run world:preview -- --region adventure
npm.cmd run world:apply -- --region adventure
npm.cmd run world:status -- --region adventure
npm.cmd run world:undo -- --region adventure
npm.cmd run world:add -- --region adventure tree 10 -20
npm.cmd run world:duplicate -- --region adventure house-0 20 0
npm.cmd run world:remove -- --region adventure tree-a1b2c3d4
# Regenerar explicitamente a cena a partir do JSON (arquivando a cena anterior):
npm.cmd run world:edit -- --region adventure --from-source
```
