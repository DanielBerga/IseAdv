# M2 — fluxo atual

O usuário aprovou o conforto do Editor em 29/10/2026. A rotina atual está em [WORLD_EDIT.md](WORLD_EDIT.md); detalhes internos em [WORLD_EDIT_INTERNALS.md](WORLD_EDIT_INTERNALS.md). Os comandos editor:* e a avaliação abaixo preservam o piloto histórico e não são necessários a cada edição nova.

---

# M1.3 — piloto prático do Babylon.js Editor

28/10/2026. **Ida/volta prática concluída no recorte aprovado:** bloco e decoração editados no Editor real, salvos, fechados/reabertos, extraídos para proposta por IDs e aplicados ao JSON com validação/hash. Duas sessões reais verificaram conteúdo/presença/colisão; cliente com revisão anterior foi recusado. O usuário abriu o aplicativo e realizou o gesto de arrastar o GLB que a automação não conseguiu reproduzir. Isso não representa aprovação humana da usabilidade.

**Proposta: adaptar o Editor a este fluxo explícito de patches; adoção definitiva pendente de avaliação humana.** JSON continua fonte única. Não se migrou o jogo ao template, carregou cena integral/scripts, produziu arte final, publicou ou contratou serviço. Editor foi encerrado antes do teste gráfico. O jogo dos jogadores não precisa dele.

## Atualização da sessão avaliacao-01 — decoração confirmada

O usuário esclareceu que as mudanças eram em **test-cube-base-pivot**, filho da decoração ciana, não no colisor. A cena aberta/salva também estava com box/piso/céu do template; essas diferenças **não** foram importadas. Projeto do Editor preservado sem reescrita; snapshot em sessions/avaliacao-01/editor-confirmed-child.scene/.

Foi acrescentada uma conversão **explícita e restrita**, ativada por --decoration-child: só posição finita e escala positiva do único filho conhecido, originalmente com transformação identidade. O wrapper deve permanecer intacto, sem mudar parent, rotação do filho, pivô ou geometria. Compõe a translação usando escala/yaw do pai e multiplica escalas, sem shear; conserva filho/GLB/pose na referência canônica. Não usa basePoseMatrix como segunda matriz de mundo: ela é metadado de pose, não o deslocamento local do filho. O fluxo padrão mantém todas as recusas originais.

~~~powershell
npm.cmd run editor:preview -- --session avaliacao-01 --decoration-child
npm.cmd run editor:apply -- --session avaliacao-01 --decoration-child
~~~

Depois: tipos/build/testes e recarregar o jogo. Para reverter **esta aplicação** antes de outras edições do JSON:

~~~powershell
npm.cmd run editor:revert-preview -- --session avaliacao-01 --decoration-child
npm.cmd run editor:revert -- --session avaliacao-01 --decoration-child
npm.cmd run build
~~~

A reversão usa hash integral e a mesma cena de entrada/proposta; edição posterior é recusada. Sem a opção explícita, preview desta cena continua falhando pelo ID ausente do bloco. normalized-decoration.json é proposta derivada, não cena autoritativa nem substituição automática do projeto. Não reutilizar a baseline aplicada para outra edição: alinhar o projeto/recorte ao JSON atual antes de preparar nova sessão. Este modo não converte filhos arbitrários ou novas hierarquias.

**Resultado aplicado:** marker-a em (40,30127018922193;0;-28), yaw π/6, escala (~3,06;2,19;0,33). Deslocamento X=50 no filho, sob escala 100/yaw30° do pai, equivale a cerca de 50 metros de deslocamento mundial, não 50 cm. O objeto fica **fora da região técnica**, cuja extensão é X±12/Z±10; não aparece na câmera inicial. O agente não recentralizou nem reduziu esse deslocamento. Bloco direito e demais dados intactos.

Tipos/build e **28/28 testes (15,27 s)** passaram. Teste com GLB real compara 24 vértices mundiais da edição e da representação normalizada em ambos os sentidos, erro <1e-5 m. Navegador compilado: duas sessões na mesma sala, dois assets carregados sem erro; decoração distante foi validada em coordenadas/NullEngine, não visualmente na câmera inicial. Reaplicar foi no-op; reversão verificada por dry-run. Jogo permanece em http://127.0.0.1:5173, usando processos 10860/26276 da execução anterior. Métricas: avaliacao-01-confirmed-child.json.

Os resultados originais de instalação/demonstração abaixo são históricos; a sessão avaliacao-01 agora foi aplicada e **não** é mais uma baseline pronta para nova edição.


## Instalação e isolamento

- Editor **5.5.2**, por usuário em C:\Users\vaniv\AppData\Local\Programs\BabylonJS Editor\BabylonJS Editor.exe, disponível no menu Iniciar.
- Origem conferida: [página oficial](https://editor.babylonjs.com/download) → [instalador Windows oficial](https://babylonjs-editor.fra1.cdn.digitaloceanspaces.com/updates/BabylonJS%20Editor%20Setup%205.5.2.exe). [Manifesto](https://babylonjs-editor.fra1.cdn.digitaloceanspaces.com/updates/latest.yml), release de 29/09/2026. Instalador em artifacts/editor-install/, fora do pacote do jogo.
- **300.553.600 bytes**, download em **11,15 s**; SHA-512 igual ao manifesto: 7CdWEpYw9/TvaAPjedbWfuFBHWRRwP9ObURxgM/f+unMsQIq/aY3bxuJEdHZ8tcTf9ZFjhQGKRAOnWLR01CKrA==. Authenticode **Valid**, CN=Cesharpe, O=Cesharpe, L=Meudon, C=FR. Método /S /currentuser; tempo total/código de saída do instalador não recuperados, instalação confirmada por executável/registro. [Registro](metrics/editor-pilot/installation.json).
- Projeto separado: **pilots/editor-m13/project/project.bjseditor**, template vanillajs/npm criado pela UI. Editor instalou dependências próprias, versões diretas depois fixadas conforme lockfile v3 (302 entradas). Babylon 9.27.1, tools/CLI 5.5.2 e Vite 7.3.5 do template ficam isolados; jogo mantém Babylon 9.32.0/Vite 8.3.5 e seu lockfile. npm ls --depth=0 do piloto passou.
- Assets/materiais do template são referência somente do piloto. Céu e vínculo scripts/box.ts da caixa removidos pela UI. Play/runtime do template não iniciado. Nenhum desses scripts/materiais vira conteúdo do jogo.
- node_modules e caches .bjseditor/.export-cache.json excluídos do Git/pacote. Projeto/lock e snapshots acompanham o pacote de fontes; o runtime não os importa.

## Arquivos e convenções reais

| Caminho | Papel |
| --- | --- |
| content/regions/technical.json | Única fonte autoritativa da região |
| content/generated/technical.json | Derivado validado compartilhado; gerar, nunca editar |
| pilots/editor-m13/source-before.json e baseline.json | Cópia/hash bruto da fonte antes da demonstração |
| pilots/editor-m13/editor-before.scene/ e editor-after.scene/ | Snapshots reais congelados antes/depois, usados pelos testes |
| pilots/editor-m13/project/assets/example.scene/ | Cena editável real; diretório, não um JSON único |
| pilots/editor-m13/proposal.json e proposal.diff | Proposta/diff da demonstração; sem cena integral |
| pilots/editor-m13/sessions/avaliacao-01/ | Nova baseline explícita já preparada do resultado atual |
| scripts/editor-pilot.ts e editor-pilot-cli.ts | Extrator restrito e comandos locais |

Inspeção feita **após salvamentos reais**, antes do adaptador: meshes/<id>.json usa envelope meshes; nodes/<id>.json contém TransformNode direto; geometrias são binárias. A ordem do Graph mudou ao reabrir e não define identidade.

Nomes **atribuídos explicitamente**: isekai:block-east → block-east; isekai:marker-a → marker-a. Ausência/duplicação é erro. UUIDs/vínculos internos ficam congelados como proteção adicional; índice de lista, nomes automáticos e __root__ não são IDs do jogo.

Convenção: **100 unidades do piloto = 1 metro do jogo**. Caixa original tem bounds locais (-50,-50,-50) a (50,50,50): posição/100 e escala positiva produzem centro/dimensões em metros. Extrator aceita só essa primitiva observada, sem rotação, altura preservada/base Y=0. Outras geometrias/matrizes/parents são recusados.

O GLB ganhou wrapper externo Mesh sem geometria; esse wrapper recebeu o nome explícito. TransformNode vazio da preparação foi removido. Editor serializa basePoseMatrix como pose auxiliar e guarda o vínculo interno do único mesh filho em metadata; a pose não é multiplicada como segunda transformação de mundo. A conversão glTF do loader/geometria permanece preservada. **Conversão, filho e geometria não foram editados nem transportados ao JSON.** O extrator compara a baseline congelada e extrai só posição/100, escala/100 e yaw do quaternion em radianos. Runtime continua com o GLB original e a conversão de seu loader. Arquivos GLB do piloto/jogo têm SHA-256 igual b4fe16f7….

Piso: geometria original de 102400 unidades, escala X=0,0234375/Z=0,01953125 → 24×20 m. Câmera/luz/material do piloto não são importados. test-marker-flat.glb.babylon foi derivado extra obtido ao investigar o arrastar; também não é consumido pelo jogo.

## Resultado mantido no jogo

| Campo | Antes | Depois |
| --- | --- | --- |
| block-east centro X/Z | 7,5 / 5,5 | **7 / 5** |
| largura / profundidade / altura | 3 / 2 / 3 | **3,5 / 2 / 3** |
| marker-a posição XYZ | -1,5 / 0 / -3,5 | **-3 / 0 / -3** |
| yaw da decoração | 0 | **π/6 radianos (30°)** |
| escala da decoração | 1 / 1 / 1 | 1 / 1 / 1 |

Limites, entradas, IDs, outros objetos/assets e campos externos ao recorte preservados e comparados por teste/diff. Visual do bloco continua derivado do colisor.

Fonte bruta anterior: c847172fdc57738c19f849d8dd43cbe1c4c706fac4c89e9872df295e0a47ff31.
Posterior: 02485196146c00ede6f111cb71a1a74a6e26cdbb78d4f9c928d7145749d719ce.
Revisão canônica: 4f190227… → fe9708d27f52a85598ea98c4cb4fdb284a4e50bf8a95d8ee0a816562a86d9b39.

## Iniciar e encerrar o jogo

~~~powershell
Set-Location C:\Users\vaniv\DAN\IseAdv
# Apenas na primeira instalação/restauração:
npm.cmd ci
npm.cmd run dev
~~~

Abrir http://127.0.0.1:5173 em duas janelas, entrar com apelidos diferentes e conferir mesmo ID de sala. Se necessário, copiar o ID da primeira para “Sala específica” da segunda. Conferir duas personagens, decoração deslocada e colisão no bloco direito.

**Ctrl+C** no terminal raiz (S se perguntado) encerra cliente/servidor. Se dev antigo já está em 2567/5173, encerrar **nesse terminal** e iniciar novamente para carregar os dados novos; não iniciar cópia em portas ocupadas. Nenhum comando foi direcionado aos PIDs dos serviços antigos. Na conferência final, 2567/5173 também estavam inativas; a causa da parada não foi acompanhada. Iniciar o dev para testar. Não há .env novo obrigatório; exemplos existentes continuam válidos. Ensaio compilado usou portas próprias 2582/5182, já encerradas. Build normal mantém 2567/5173.

## Roteiro curto de avaliação humana

1. Abrir “BabylonJS Editor” pelo Iniciar e abrir o projeto **existente** no Dashboard. Em outra cópia, instalar dependências com npm.cmd ci **dentro de pilots/editor-m13/project** antes de editar; não migrar o jogo ao template.
2. Sessão **avaliacao-01 já preparada**, corresponde ao JSON atual. Selecionar isekai:block-east no Graph e **Ctrl+F** para enquadrar. Mudar, por exemplo, Position X de 700 para 650 (6,5 m), mantendo Y=150, rotações zero e escala Y=3. Ou mover o wrapper isekai:marker-a. Não editar filho/conversão. **Ctrl+S** salva.
3. Obter e ler proposta; depois aplicar/reconstruir:

~~~powershell
Set-Location C:\Users\vaniv\DAN\IseAdv
npm.cmd run editor:preview -- --session avaliacao-01
# Ler pilots/editor-m13/sessions/avaliacao-01/proposal.diff
npm.cmd run editor:apply -- --session avaliacao-01
npm.cmd run typecheck
npm.cmd run build
npm.cmd test
# Reiniciar o terminal do dev e recarregar ambas as janelas:
npm.cmd run dev
~~~

Não rodar o último comando junto do dev existente. Fechar Editor antes do teste gráfico se precisar liberar memória. Encerrar Editor pela janela/confirmar fechamento; jogo com Ctrl+C. Gizmos existem, mas o conforto do gesto precisa de avaliação humana.

Para **outro ciclo**, antes de editar: fazer a cena salva reproduzir os dois IDs do JSON atual, preparar sessão com nome novo:

~~~powershell
npm.cmd run editor:prepare -- avaliacao-02
# Agora editar/salvar no Editor; depois:
npm.cmd run editor:preview -- --session avaliacao-02
npm.cmd run editor:apply -- --session avaliacao-02
~~~

prepare exige correspondência com a fonte atual e cria pasta exclusiva, preservando anteriores. Se houve edição manual dos campos do recorte no JSON, primeiro reproduzi-la no Editor; não exportar sobre ela. Sem sincronização bidirecional ou live editing. Repetição da proposta é **no-op**, sem regravar; nova mudança com baseline já aplicada é recusada. Nome novo ao preparar outro ciclo.

## Reverter apenas a demonstração

Antes de outras edições do jogo:

~~~powershell
npm.cmd run editor:revert-preview
npm.cmd run editor:revert
npm.cmd run content:build
npm.cmd run build
~~~

Reiniciar dev/recarregar janelas. Usa baseline/cena posterior **congeladas**, verifica proposta e exige hash posterior exato antes de restaurar os bytes anteriores. Se houver edição posterior no JSON, **recusa a escrita**, preservando-a. Não copiar fonte antiga às cegas. Cena do Editor não é revertida automaticamente; para nova edição, reproduzir o JSON atual, salvar e preparar nova sessão. Sessões nomeadas aceitam -- --session NOME nos comandos de reversão antes de editar novamente a cena.

## Proteções e testes

Dry-run valida fonte/arquivos e proposta completos; só escreve proposta/diff. Apply recompõe/compara proposta, confere hash bruto e repete a conferência imediatamente antes de substituir por staging no mesmo diretório. Temporário preexistente não é apagado. .gitattributes fixa LF nos JSONs com hash para reprodução Windows. Rejeitados parent, pitch/roll, rotação da caixa, escala não positiva, altura/base incompatível, matrizes extras, scripts nos objetos selecionados, IDs ausentes/duplicados e alteração de geometria/conversão/filho. Não executa cena serializada.

- **Tipos/build passaram; 26/26 testes, 14,61 s** no runner com mapa novo. Quatro testes novos usam cenas reais, embaralham ordem, comparam campos externos ao patch, verificam conversões e rejeições. Edição manual posterior testada em **cópia descartável do JSON**: alterou cor após aplicar; conflito de export/reversão preservou arquivo. Mapa em uso não foi adulterado para simular o caso.
- CLI real: preview inicial, apply, segundo apply sem escrita. Nova sessão preparada da fonte atual; preview/apply sem alterações também deram no-op. Reversão exibida por dry-run; reversão de arquivo testada em cópia descartável. Demonstração permaneceu no jogo.
- **Duas sessões compiladas reais:** sala kR8wE7ZJD, IDs 5uQAoydNN e 58ll5cuj0, duas personagens/GLBs. Conteúdo novo visível em ambas. WASD da segunda parou em **x=7,25/z=3,50**, mantido sob mais 800 ms de W; borda teórica z=3,62, diferença menor que subpasso de 0,125 m. A viu personagem remoto e saída de B, passando a uma personagem. SDK confirmou revisão/snapshots iguais, borda derivada e opções falsas de mapa ignoradas.
- Cliente com revisão antiga foi recusado com mensagem “Conteúdo do cliente e servidor diferente”. Nenhum mapa do cliente virou autoridade.
- Sem novo benchmark amplo. Aviso existente de chunk ~1.587,94 kB / 386,5 kB gzip mantido; sem promessa de 60 FPS/mapas grandes.

Evidências: [bloco antes](evidence/m13-block-before.png), [depois](evidence/m13-block-after.png), [reaberto](evidence/m13-block-reopened.png), [decoração antes](evidence/m13-decoration-before.png), [depois](evidence/m13-decoration-after.png), [reaberta](evidence/m13-decoration-reopened.png), [sessão A](evidence/m13-session-a-overview.png), [B/colisão](evidence/m13-session-b-collision.png), [cliente antigo](evidence/m13-stale-client-rejected.png). Dados/textos da UI em docs/metrics/editor-pilot/.

## Medições e limites

| Medição | Resultado / escopo |
| --- | --- |
| Download | 11,15 s, 300.553.600 bytes; não tempo de instalação |
| Reabrir | Nova janela observada em 6,42 s após Dashboard; inclui overhead de observação, não benchmark de carga completa |
| Salvar | 0,573 s de Ctrl+S até mtime do mesh observado; repetição de cena pequena, inclui automação |
| Editor, 6 processos | Working sets somados 651,68 MiB; private bytes 2085,94 MiB; Dashboard + cena após instalar dependências |
| Memória física disponível | 802,93 MiB do sistema nessa amostra, com outros aplicativos/serviços abertos |

Working sets podem contar páginas compartilhadas; private bytes medem compromisso privado, não RAM residente/GPU. Não são orçamento exclusivo da ferramenta ou prova de vazamento. [PIDs/dados](metrics/editor-pilot/scene-memory.json), [amostra inicial](metrics/editor-pilot/dashboard-memory.json), [save](metrics/editor-pilot/save-timing.json). Criação inicial foi observada com cena pronta aos 66,09 s, ainda instalando dependências e com decisões intermediárias; não usar como tempo isolado de abertura.

Abertura automática inicial expirou (300 s); usuário resolveu abrindo. Arrastar automático não instanciou GLB; usuário fez o gesto. Seleção/propriedades, enquadrar, remover vínculo, salvar e reabrir foram operados pelo agente/conferidos em disco e UI. Não valida automação dos gizmos ou composição artística extensa. Fontes: [composição/importação](https://editor.babylonjs.com/documentation/basics/composing-scene), [atalhos](https://editor.babylonjs.com/documentation/tips/shortcuts), [criação](https://editor.babylonjs.com/documentation/basics/creating-project).

**Pendências:** conforto humano de selecionar/mover/salvar; foco real Windows já adiado; memória/RSS em ciclos prolongados; arte final/GPU/mapas maiores/rede externa não testados. A integração estreita tem prova técnica; adoção definitiva é decisão do usuário. Próximo incremento depende dessa avaliação; **encerrar em M1.3**. Sem publicação, gasto, alteração de segurança, combate, contas, commit ou push.

