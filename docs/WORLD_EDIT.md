# Editar a área técnica

29/10/2026 · M2. O Babylon.js Editor é a ferramenta de autoria visual aprovada. O JSON continua sendo a fonte única do jogo.

No PowerShell, na pasta do projeto:

```powershell
Set-Location C:\Users\vaniv\DAN\IseAdv
npm.cmd run world:edit
```

Antes de abrir por esse comando, **salve e feche todas as janelas do BabylonJS Editor, inclusive Dashboard**. O comando prepara a cena a partir do JSON atual ou reabre a cena salva, preservando edições pendentes. Não instala templates nem dependências. A cena correta é `technical.scene`; o exemplo antigo permanece preservado.

Em uma cópia nova, com Node 24/npm instalados, execute `npm.cmd ci` uma vez na raiz. Os comandos de autoria não exigem build prévio dos contratos. A instalação oficial do Editor e o projeto separado existentes são reutilizados; se copiar o repositório para outra máquina, ajuste o caminho do Editor indicado abaixo.

No Graph, selecione o **pai `isekai:ID`**. Mova/escale caixas e decorações; só as decorações aceitam giro no eixo Y. Os filhos `forma:` e `modelo:` conservam geometria/conversão e não devem ser editados. O piso é uma referência. As caixas têm pivô na base: Scale Y muda sua altura mantendo o chão; Position Y deve ficar 0. As unidades do projeto são mantidas; o comando converte automaticamente para o jogo. Não copiar valores entre Editor e JSON.

Salve com Ctrl+S, espere o salvamento terminar e execute:

```powershell
npm.cmd run world:apply
```

Essa operação mostra o diff, valida a proposta inteira, protege conflitos, aplica e gera os dados. Não exige sessão, hash manual, typecheck ou build a cada ajuste. **No terminal onde o dev está rodando, Ctrl+C e `npm.cmd run dev`; recarregue as duas páginas.** O servidor lê o mapa ao iniciar. A ferramenta não encerra nem reinicia processos preexistentes. Para versão compilada, use `npm.cmd run build` e reinicie os terminais de servidor/preview. Isso ainda não é edição multiplayer ao vivo.

Para outro ciclo: editar → Ctrl+S → `world:apply`. Pode manter o Editor aberto durante a aplicação; só a preparação/reabertura/regeneração exige fechá-lo. Para conferir uma reabertura: feche-o normalmente e repita `world:edit`. Se nada mudou, `world:apply` informa no-op e não reescreve a fonte.

Inspeção e reversão opcionais:

```powershell
npm.cmd run world:preview
npm.cmd run world:status
npm.cmd run world:undo -- --dry-run
npm.cmd run world:undo
```

`world:undo` seleciona a última transação aplicada; também aceita seu ID impresso. Recusa a reversão se houver mudança posterior no JSON. A cena é preservada. Depois de reverter, feche o Editor e execute `world:edit -- --from-source` para regenerar explicitamente. Cada transação conserva seu diff e cópia da cena quando aplicável.

Se **JSON e cena mudaram desde a última aplicação**, a preparação recusa escolher um lado. Preserve/compare o trabalho e resolva a fonte, ou escolha explicitamente regenerar do JSON:

```powershell
npm.cmd run world:edit -- --from-source
```

Essa escolha guarda a cena anterior inteira em `pilots/world-edit/archives/` antes de substituí-la. Não mescla conflitos automaticamente. Arquivo ausente, pasta incompleta e erro de leitura nunca significam “apagar do jogo”.

Composição mínima por comandos (com o Editor fechado e sem edições pendentes):

```powershell
npm.cmd run world:add -- box -10 8
npm.cmd run world:add -- marker -8 -8
npm.cmd run world:duplicate -- ID_EXISTENTE 8 -8
npm.cmd run world:remove -- ID_EXISTENTE --dry-run
npm.cmd run world:remove -- ID_EXISTENTE
npm.cmd run world:edit
```

X/Z desses comandos são metros. Novos IDs são automáticos, impressos no diff e continuam estáveis. Caixa recebe par colisor/visual; remova pelo ID do colisor, para excluir o par. GLB é a decoração ciana existente. Os comandos validam limites e entradas; podem recusar um ponto ocupado por spawn. **Add/Duplicate/Delete visual do Editor não está integrado**; use os comandos acima e depois ajuste visualmente. Não interpretar uma duplicação visual como objeto novo seguro.

Limites: apenas a região técnica, caixas AABB no chão e o GLB ciano de teste; sem pitch/roll, escalas negativas, pais novos, edição de geometria/material/scripts, terreno ou novos assets. Erros deixam a fonte intacta. A decoração `marker-a` da avaliação anterior permanece fora do piso por edição humana preservada.

Piso, luz e materiais do Editor servem de referência de trabalho; seus controles não são importados para o jogo nesta etapa. A cena original `example.scene` continua disponível como histórico, mas a autoria corrente usa `technical.scene`.

Instalação existente usada por padrão: `%USERPROFILE%\AppData\Local\Programs\BabylonJS Editor\BabylonJS Editor.exe`. Se necessário, configure só o caminho:

```powershell
$env:BABYLON_EDITOR_EXE='C:\caminho\BabylonJS Editor.exe'
```

Não há segredo nem serviço externo. Para jogar: `npm.cmd run dev`, abrir `http://127.0.0.1:5173` em duas janelas e entrar na mesma sala. Ctrl+C no terminal raiz encerra cliente/servidor. Detalhes internos ficam em [WORLD_EDIT_INTERNALS.md](WORLD_EDIT_INTERNALS.md).
