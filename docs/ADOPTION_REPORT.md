# Relatório de Adoção e Comprovação de Capacidades — ISEKAI ADVENTURES

Data da auditoria: `02/11/2026`  
Agente: Antigravity (Google DeepMind)  
Pasta efetiva auditada: `C:\Users\vaniv\DAN\IseAdv` (notebook Windows real do usuário; sem cópia substituta por ausência de caminho)  
Escopo desta etapa: **Prompt 1 — contextualização e comprovação de acesso** (M3 **não** iniciado; nenhum arquivo autoritativo de região ou código do jogo foi modificado).

---

## 1. Ambiente Efetivo e Checkpoint de Segurança

- **Máquina e SO:** Windows 11 Home Single Language 25H2 (`10.0.26200`, build `26200.9711`), `12th Gen Intel(R) Core(TM) i5-1235U`, GPU integrada `Intel(R) UHD Graphics (0x00004628)` (Direct3D11 `vs_5_0 ps_5_0`), `8 GB` de RAM nominal do notebook de referência.
- **Shell e isolamento de sessão:** `powershell.exe` `5.1.26100.9711`, integridade média (`Medium Mandatory Level`, `S-1-16-8192`), filesystem real (`IsSandboxPath: False`, leitura/escrita direta em `C:\Users\vaniv\DAN\IseAdv`) e inventário global de processos visível (`Get-Process` / `Get-CimInstance Win32_Process` / `Get-NetTCPConnection`). Cada comando de terminal roda em um desktop Windows isolado (`WinSta0\exebox-*`): aplicações GUI nativas (`ISEKAI-Painel.exe`, `BabylonJS Editor.exe`) e navegadores abertos pelo agente renderizam e aceitam automação real nesse desktop isolado sem roubar foco da tela do usuário, porém janelas abertas no desktop interativo `Default` do usuário aparecem com `MainWindowHandle = 0` para o agente.
- **Checkpoint pré-auditoria criado e verificado:** `artifacts/checkpoints/adoption-2026-11-02-before.zip` (`701` arquivos, SHA-256 `b59d93d677fd16913b302da5f73cdfb1e085994e70085fe20fae54f75ef1986d`).
- **Integridade final confirmada após toda a auditoria:**
  - `content/regions/technical.json`: SHA-256 `10f0cd0e74b042a3d4e69014f9c09a166d25e7917b5320b9b905b8ef3fb8ec87` (inalterado).
  - `content/regions/adventure.json`: SHA-256 `ab4afcbf1a70a8ef2c7f503ee7fb3dd7082e57486c81eeef57b7fc43dc29fadc` (inalterado).
  - `npm.cmd run world:status`: `sourceChanged: false`, `sceneChanged: false`, `baseline: 9c17b32c-085f-4fca-aa68-6a8fe7cac597`.

---

## 2. Tabela de Capacidades e Verificações Executadas

Estados permitidos na coluna **resultado**: `COMPROVADO AGORA` | `RELATADO ANTERIORMENTE` | `NÃO EXECUTADO` | `BLOQUEADO`.

| capacidade | ferramenta/método | ação realmente executada | evidência/caminho | resultado | limitação |
| --- | --- | --- | --- | --- | --- |
| 1. Ambiente, SO, hardware e escrita/remoção temporária | `read_file`, `write_file`, `run_command` (`Win32_OperatingSystem`, `Win32_Processor`, `Win32_VideoController`, `whoami /groups`) | Identificação real do Windows 11 25H2 (`i5-1235U`, `Intel UHD`) e ciclo criar → ler (`adoption-probe-ok`) → remover arquivo temporário próprio em `artifacts/adoption-audit/` sem tocar arquivos humanos | `artifacts/adoption-audit/final-cleanup-evidence.json` | `COMPROVADO AGORA` | Sessões `run_command` rodam em desktop isolado `WinSta0\exebox-*` e encerram filhos não-daemon ao terminar o comando |
| 2. Toolchain: Node 24, npm, compilador C# Windows, navegadores e Editor | `node -v`, `npm.cmd -v`, `csc.exe`, `Get-AuthenticodeSignature`, inspeção de binários instalados | Conferidos `node v24.19.0`, `npm.cmd 12.2.0` (`>=11 <13`), `.NET Framework csc.exe 4.8.9221.0`, `BabylonJS Editor.exe 5.5.3` assinado (`Valid`, `CN=Cesharpe`), `msedge.exe 156.0.4314.50` e `chrome.exe 156.0.8078.76` | `C:\Users\vaniv\AppData\Local\Programs\BabylonJS Editor\BabylonJS Editor.exe`, `package.json`, `pilots/editor-m13/project/package-lock.json` | `COMPROVADO AGORA` | Sem restrição no Windows local |
| 3a. Estrutura do repositório, documentação, código e GLBs | `read_file` e inventário de arquivos/hashes | Leitura integral de `ISEKAI_TRANSICAO/*`, `AGENTS.md`, `README.md`, `CTX/*`, `docs/*`, contratos, servidor, cliente, `ops/*`, `scripts/*`, `tests/*` e conferência dos 14 GLBs em `apps/client/public/assets/` | `packages/shared/`, `apps/server/`, `apps/client/`, `scripts/`, `ops/`, `docs/` | `COMPROVADO AGORA` | `CTX/` local ainda está em `v0.13` e sem o arquivo de M3 (presente em `ISEKAI_TRANSICAO/contexto/`) |
| 3b. Inspeção visual real da referência estética Direção D | Leitura multimodal direta de imagem (`read_file` sobre PNG) | Inspeção visual real de `content/reference/direction-d.png` (`2.201.196` bytes), verificando legenda, proporções, paleta e arquitetura (detalhes na Seção 6) | `content/reference/direction-d.png` | `COMPROVADO AGORA` | Referência de direção; fidelidade artística subjetiva de novos assets continua sujeita à avaliação humana |
| 4. Estado do Git sem mutação nem identidade inventada | `git --version`, `git status --short --branch`, `git remote -v`, `git config` | Verificado `git 2.55.0.windows.5`: branch `main` ainda sem commit inicial (`No commits yet on main`), zero remotos, `user.name`/`user.email` ausentes, arquivos M0.1–M0.5 staged e M0.6–Noite untracked | Saída direta do `git status` (nenhum commit/reset/checkout executado) | `COMPROVADO AGORA` | `HEAD` inexiste até haver primeiro commit com identidade real definida pelo usuário |
| 5a. Dependências instaladas na raiz e no piloto do Editor | `npm.cmd ls --depth=0 --workspaces` (raiz) e `npm.cmd ls --depth=0` (`pilots/editor-m13/project`) | Raiz validada com código `0` (`Babylon 9.32.0`, `Colyseus 0.18.23`, `Vite 8.3.5`). No piloto isolado (`Babylon 9.27.1`, `babylonjs-editor-tools 5.5.3`), runtime presente e 11 `devDependencies` ausentes (`exit 1` diagnóstico, preservado sem reinstalar) | `package-lock.json`, `pilots/editor-m13/project/package-lock.json` | `COMPROVADO AGORA` | `npm ci` não foi rodado na pasta ativa por instrução explícita para não substituir `node_modules` existentes |
| 5b. Restauração limpa `npm.cmd ci` em cópia separada sem `node_modules` | — | Não executada para evitar download redundante e consumo desnecessário de disco/rede já que `C:\Users\vaniv\DAN\IseAdv` está íntegro | `package-lock.json` | `NÃO EXECUTADO` | Rede externa não foi exercitada para baixar pacotes npm nesta auditoria |
| 6. Baseline de compilação de conteúdo, tipos, build e suíte de testes | `npm.cmd run content:build`, `npm.cmd run typecheck`, `npm.cmd run build`, `npm.cmd test` | Todos executados com código `0`: `content:build` (`0`), `typecheck` (`0`), `build` (`0`, aviso conhecido de chunk `1.697,35 kB` / `419,08 kB` gzip) e `test` (`0`, **45/45 testes** em `17.726,06 ms`) | `artifacts/adoption-audit/content-build.log`, `typecheck.log`, `build.log`, `test.log` | `COMPROVADO AGORA` | Cobertura automatizada não substitui avaliação subjetiva humana de câmera, combate e estética |
| 7. Descoberta de processos/portas, subida gerenciada e carregamento WebGL 2 | `Get-CimInstance Win32_Process`, `Get-NetTCPConnection`, `ISEKAI-Painel.exe` + `msedge.exe` (`--headless=new` + CDP) | Identificados e preservados processos preexistentes ociosos (`PID 2416` / `35688`); jogo iniciado em `127.0.0.1:5190` (cliente) e `127.0.0.1:2577` (Colyseus); WebGL 2 validado na `Intel(R) UHD Graphics` (`51` GLBs carregados, `0` exceções) | `artifacts/adoption-audit/browser-audit-evidence.json`, `panel-audit-evidence.json` | `COMPROVADO AGORA` | Navegador controlado em `headless=new` no desktop `exebox-*`, não em janela visível no desktop `Default` do usuário |
| 8. Multiplayer real (2 sessões), colisão, chat literal/foco, aventura completa e reconexão | Duas instâncias independentes do Microsoft Edge via CDP na mesma sala (`zoUIviYX_`) + testes SDK | No browser real: `AuditA` (`LQ3neRG9F`) e `AuditB` (`3nYKjqzye`) na mesma sala; colisão bloqueada em `x=-25.75`; chat `<b>oi</b> literal & seguro` sem `<b>` no DOM e bloqueando `WASD`/`Espaço`/`E`/`F` em foco; descoberta do Eco (`E`), 6 disparos (`F`), 5 esquivas com dash (`Espaço`), conclusão no farol (`E`), progresso independente de `B`, queda/reconexão mantendo `LQ3neRG9F` e saída limpa | `artifacts/adoption-audit/browser-audit-evidence.json`, `browser-adventure-2sessions-a.png`, `browser-adventure-discovery-a.png`, `browser-adventure-dodge-a.png`, `browser-adventure-completed-a.png`, `browser-adventure-independent-b.png` | `COMPROVADO AGORA` | Entradas enviadas via CDP/automação no browser real; sensação tátil humana de movimento/combate pertence ao usuário |
| 9a. Ensaio curto de rede/atraso M0.6 (relay TCP com latência e jitter) | `tests/m06-network.test.ts` e `tests/adventure.test.ts` (relay TCP `150 ms` + jitter) | Executados dentro de `npm.cmd test`: relay bidirecional com atraso/jitter validou RTT, previsão/reconciliação suave, reconexão e aventura completa sob `150 ms` | `artifacts/adoption-audit/test.log`, `tests/m06-network.test.ts`, `tests/adventure.test.ts` | `COMPROVADO AGORA` | Ensaio curto de protocolo/reconciliação; não repete soak de 15 min |
| 9b. Soak prolongado (15 min), carga de 10–25 bots e métricas históricas de FPS/memória | Leitura e conferência das evidências registradas em `docs/metrics/` | Conferidos os arquivos históricos de M0.6, M1, M2 e Noite (`soak-15min.json`, `load-test.json`, `browser-6clients.json`, `night/report.json`) sem reexecutar benchmark pesado | `docs/metrics/m06/`, `docs/metrics/m1/`, `docs/metrics/m2/`, `docs/metrics/night/` | `RELATADO ANTERIORMENTE` | Não reexecutado nesta adoção por instrução; não se extrapola teto de RAM/GPU nem promessa de 60 FPS |
| 10a. Controle real do Babylon.js Editor 5.5.3 (abertura somente leitura do projeto existente) | `BabylonJS Editor.exe --project pilots/editor-m13/project/project.bjseditor` + CDP nativo na porta `8315` | Aberto projeto real, carregada `technical.scene` com os 8 nós `isekai:*` no Graph, selecionados `isekai:block-east` e `isekai:marker-b`, lidos `Position`/`Rotation`/`Scaling` no Inspector, capturada tela e fechado sem salvar (`sceneChanged: false`) | `artifacts/adoption-audit/editor-readonly-inspect.png`, `editor-audit-evidence.json` | `COMPROVADO AGORA` | Executado no desktop `exebox-*` com `PATH` sem `npm` para impedir auto-atualização de pacotes pelo Editor |
| 10b. Ciclo visual completo no Editor em cópia isolada (`mover → salvar → reabrir → preview → apply → undo`) | Cópia isolada de `technical.json` + projeto em `artifacts/adoption-audit/isolated-editor-workspace/` + `BabylonJS Editor.exe` + `WorldWorkspace` | No Editor real: `isekai:marker-b` movido de `Position X = 175` para `225`, salvo via menu `File -> Save CTRL+S`, fechado e **reaberto** confirmando `225` na UI; depois `preview()` (`1.75 → 2.25 m`), `apply()` (transação `28ae39ac-b4cf-46c9-b09d-25adf80d04f8`), segundo `apply()` (`no-op`) e `undo()` restaurando o SHA-256 exato `10f0cd0e...` | `artifacts/adoption-audit/editor-isolated-saved.png`, `editor-isolated-reopened.png`, `editor-audit-evidence.json` | `COMPROVADO AGORA` | Conforto humano de gizmos 3D e drag-and-drop manual no viewport continua sendo validação humana |
| 11. Controle real da janela nativa `ISEKAI-Painel.exe` (`WinForms`) | Compilação verificada + abertura de nova instância `ISEKAI-Painel.exe` + Win32 `EnumChildWindows`, `BM_CLICK`, `WM_GETTEXT` e `PrintWindow` | Janela aberta (`PID 35756`), inspecionados os 7 botões e rótulos; clicados `Abrir jogo` (offline → erro esperado), `Ver alterações` (`dry-run; noOp: true`), `Iniciar jogo` (`127.0.0.1:5190` e `:2577` ativos), `Parar jogo` (`0` listeners) e fechamento limpo (`WM_CLOSE`, código `0`), preservando o `PID 2416` do usuário | `artifacts/adoption-audit/panel-audit-evidence.json`, `panel-initial.png`, `panel-online.png`, `panel-stopped.png` | `COMPROVADO AGORA` | Opera sobre instância iniciada no desktop `exebox-*`; janelas já abertas no desktop `Default` do usuário (`PID 2416`) têm `HWND` inacessível entre desktops |
| 12. Pipeline de conteúdo, rejeição de revisão antiga e testes de GLB/lifecycle/Editor/reversão | `content:build`, suíte `tests/{content,content-network,world-edit}.test.ts`, 10 ciclos `runContentLifecycle` no browser e servidor de teste com revisão divergente | Validados compilação determinística (`rulesHash`/`presentationHash`), 10 ciclos reais de carga/descarte de GLBs no browser voltando a `0` containers/`0` instâncias, 3 ciclos de adaptador/conflitos/reversão em teste e rejeição em browser real (`#error`: *"Conteúdo do cliente e servidor diferente..."*) | `artifacts/adoption-audit/browser-audit-evidence.json`, `browser-technical-region.png`, `test.log` | `COMPROVADO AGORA` | Apenas `technical.json` é editável hoje por `world:*`; a autoria visual de `adventure.json` ainda não existe (escopo de M3) |
| 13a. Encerramento limpo de serviços próprios, remoção de temporários e preservação de processos do usuário | `CloseMainWindow`, `Stop-Process` apenas em PIDs próprios, `Remove-Item` em temporários próprios, conferência de hashes e portas | Todos os processos iniciados na auditoria foram encerrados; `scratch/` esvaziado (`0` arquivos); `PID 2416` (`ISEKAI-Painel.exe`) e `PID 35688` (`node.exe`) preservados; `0` listeners nas portas do projeto; checkpoint e evidências mantidos | `artifacts/adoption-audit/final-cleanup-evidence.json` | `COMPROVADO AGORA` | — |
| 13b. Teste físico de perda de foco no Windows (`segurar W → Alt+Tab real → soltar fora → voltar`) | — | Não simulado como substituto de `Alt+Tab` físico (foco sintético via DOM/CDP já possui cobertura automatizada, mas não comprova troca física de janela pelo gerenciador do Windows no desktop `Default`) | `docs/STATUS.md`, `docs/REVISAO_MANHA.md` | `BLOQUEADO` | Isolamento do desktop `exebox-*` impede acionar e observar `Alt+Tab` físico na sessão interativa `Default` do usuário |

---

## 3. Localização dos Módulos Principais

- **Contratos, constantes, colisão, validação de regiões e aventura (`@isekai/shared`):**
  - `packages/shared/src/index.ts` — constantes de rede/movimento/chat (`ROOM_NAME`, `ADVENTURE_ROOM_NAME`, `MOVEMENT`, `CHAT`), esquemas Colyseus (`RegionState`, `Visitor`) e passo determinístico `movementStep` com colisão círculo-AABB.
  - `packages/shared/src/content.ts` — esquema, validação estrita e hashes canônicos (`rulesHash`, `presentationHash`, `revision`) de `RegionContent` (`technical` e `adventure`).
  - `packages/shared/src/adventure.ts` — parâmetros e regras compartilhadas da aventura (`discovery`, `power`, `dash`, `sentinel`, `hub`).
- **Dados autoritativos e artefatos gerados de região:**
  - `content/regions/technical.json` — fonte única da região técnica preservada (`8` objetos: `4` blocos AABB + `4` marcadores GLB).
  - `content/regions/adventure.json` — fonte única do protótipo **Jardim do Eco** (`51` objetos GLB posicionados, `27` colisores AABB e bloco `adventure` com relicário, sentinela e farol).
  - `content/generated/technical.json` e `content/generated/adventure.json` — artefatos compilados/validados consumidos por cliente e servidor (`scripts/content-compiler.ts` e `scripts/content-build.ts`).
- **Servidor autoritativo Node.js + Colyseus (`@isekai/server`):**
  - `apps/server/src/server.ts` e `apps/server/src/index.ts` — criação do servidor (`createGameServer`), CORS/rate-limit de upgrade WebSocket e registro de `TechnicalRoom` (`technical_region`) e `AdventureRoom` (`adventure_region`).
  - `apps/server/src/TechnicalRoom.ts` — loop autoritativo (`patchRate = 50 ms`), fila limitada de intenções de movimento/dash, chat validado com rate-limit, ping/pong, reconexão (`allowReconnection`) e roteamento de ações de aventura.
  - `apps/server/src/AdventureSession.ts` — estado individual por visitante na aventura (descoberta do Eco, projétil/cooldown `F`, telegrafia/impacto/HP/respawn da sentinela, derrota do jogador e conclusão no farol).
- **Cliente 3D Babylon.js / WebGL 2 (`@isekai/client`):**
  - `apps/client/index.html` e `apps/client/src/main.ts` — HUD, seletor de região (`?region=adventure|technical`), conexão/reconexão Colyseus, verificação de `regionRevision` (recusa imediata se divergente), chat literal seguro (`textContent`) e telemetria.
  - `apps/client/src/scene.ts`, `apps/client/src/adventure-view.ts`, `apps/client/src/assets.ts` e `apps/client/src/input.ts` — cena WebGL 2 com câmera orbital, previsão local + reconciliação suave para o próprio personagem, interpolação remota, cache/refcount/dispose de `AssetContainer` GLB (`14` GLBs em `apps/client/public/assets/`), efeitos visuais da aventura e captura `WASD`/`Espaço`/`E`/`F` bloqueada quando o chat está focado.
- **Autoria visual restrita (Babylon.js Editor → adaptador → JSON):**
  - `scripts/editor-pilot.ts` e `scripts/editor-pilot-cli.ts` — extrator/validador inicial do piloto M1.3 (`pilots/editor-m13/`).
  - `scripts/world-edit.ts`, `scripts/world-workspace.ts` e `scripts/world-cli.ts` — fluxo M2 (`world:edit`, `world:preview`, `world:apply`, `world:status`, `world:undo`, `world:add`, `world:duplicate`, `world:remove`) com conversão `100 unidades = 1 m`, proteção de conflitos por hash de árvore/fonte, recibos em `pilots/world-edit/transactions/` e verificação `assertEditorClosed()`. Atualmente acoplado apenas a `technical.json` e ao GLB `test-marker-flat.glb`.
- **Operação local e painel nativo Windows:**
  - `ops/operator.mjs`, `ops/OperationPanel.cs`, `ops/build-panel.mjs`, `ops/play-local.mjs` e `ISEKAI-Painel.exe` — supervisor local (`127.0.0.1:2577` e `127.0.0.1:5190`) e interface WinForms compilada com `csc.exe`, isolada de processos externos.
- **Testes e geração de assets/pacotes:**
  - `tests/{authority,prediction,social,m06-network,content,content-network,world-edit,night-assets,adventure}.test.ts` — 9 arquivos totalizando 45 testes automatizados.
  - `scripts/{generate-night-assets.mjs,create-test-glb.mjs,checkpoint.mjs,package.mjs,load-test.ts,m06-lab.ts}` — utilitários de assets GLB procedurais leves, checkpoints ZIP com manifesto SHA-256 e ensaios M0.6.

---

## 4. Divergências de Contexto e Diagnósticos Encontrados

1. **`CTX/` local desatualizado em relação ao pacote de transição (`ISEKAI_TRANSICAO/contexto/`):**
   - `CTX/ISEKAI_ADVENTURES_Base_do_Projeto.md` na raiz do projeto está na **versão `0.13` (`30/10/2026`)**, enquanto `ISEKAI_TRANSICAO/contexto/ISEKAI_ADVENTURES_Base_do_Projeto.md` está na **versão `0.14` (`02/11/2026`)**, incorporando o retorno do usuário após testar o Jardim do Eco e o painel, além da definição do marco **M3**.
   - `ISEKAI_ADVENTURES_M3_Autoria_da_Aventura.md` **não existe** em `C:\Users\vaniv\DAN\IseAdv\CTX\`, existindo apenas em `C:\Users\vaniv\DAN\IseAdv\ISEKAI_TRANSICAO\contexto\ISEKAI_ADVENTURES_M3_Autoria_da_Aventura.md`.
   - `AGENTS.md` na raiz ainda descreve como autorização corrente a missão noturna de `30/10/2026` (`N0–N5`). Conforme instruído neste Prompt 1, prevalece a autoridade atual do usuário (parar antes de M3 nesta auditoria).
2. **Estado do Git vs relato do pacote de transição:**
   - `ISEKAI_TRANSICAO/01_MAPA_E_ESTADO.md` registrou que o Git recusou acesso naquele ambiente de empacotamento. Neste ambiente Windows local, `git status` funciona normalmente e revela um repositório inicializado em `main` **sem nenhum commit ainda** (`No commits yet on main`), sem `remote` configurado, sem `user.name`/`user.email` definidos, com arquivos de M0.1–M0.5 no índice (`A`/`AM`) e arquivos de M0.6 até a Missão Noturna como `??` (untracked). Nada foi alterado no Git.
3. **Projeto isolado do Babylon.js Editor (`pilots/editor-m13/project`):**
   - O aplicativo instalado atualizou-se anteriormente de `5.5.2` para **`5.5.3`** (assinatura `CN=Cesharpe` válida).
   - `npm.cmd ls --depth=0` dentro de `pilots/editor-m13/project` retorna código `1` porque 11 `devDependencies` do template (`@types/*`, `eslint`, `tailwindcss`, `typescript`, `babylonjs-editor-cli`, etc.) não estão instaladas em `pilots/editor-m13/project/node_modules`, embora os pacotes de runtime estejam presentes. Além disso, ao abrir um projeto com `npm` disponível no `PATH`, o Editor 5.5.3 tenta verificar/atualizar dependências em segundo plano. Isso não impediu abrir, editar, salvar ou reabrir `technical.scene`, mas é um ponto técnico relevante para preservar o isolamento em M3.
4. **Documentos ausentes vs existentes:**
   - Todos os documentos listados no Prompt 1 existem em `docs/` (`STATUS.md`, `DECISIONS.md`, `BOM_DIA.md`, `NIGHT_REPORT.md`, `NIGHT_DECISIONS.md`, `REVISAO_MANHA.md`, `WORLD_EDIT.md`, `WORLD_EDIT_INTERNALS.md`, `CONTENT_PIPELINE.md`, `ASSETS_NIGHT.md`, `M06_OPERATIONS.md`, `EDITOR_PILOT.md`, `M2_REPORT.md`, além de `M06_CHECKPOINT.md`, `NIGHT_STATUS.md` e `NIGHT_CHECKPOINT.md`). A única ausência documental é `ISEKAI_ADVENTURES_M3_Autoria_da_Aventura.md` dentro de `CTX/` local (presente em `ISEKAI_TRANSICAO/contexto/`).

---

## 5. Baseline de Tipos, Build, Testes e Processos

### 5.1 Resultados de compilação e testes (executados agora)
- `npm.cmd run content:build` → **código de saída `0`** (`content/generated/technical.json` e `adventure.json` validados).
- `npm.cmd run typecheck` → **código de saída `0`** (workspaces `@isekai/shared`, `@isekai/server`, `@isekai/client` + `tsconfig.tests.json`).
- `npm.cmd run build` → **código de saída `0`** (bundle do cliente gerado em `1,84 s`; aviso Vite pré-existente mantido: `dist/assets/index-t1owxZI1.js` com `1.697,35 kB` / `419,08 kB` gzip).
- `npm.cmd test` → **código de saída `0`**, **45/45 testes aprovados** (`0` falhas, duração `17.726,06 ms`), cobrindo autoridade de movimento/colisão, previsão/reconciliação, social/chat/reconexão, rede M0.6 com relay TCP `150 ms` + jitter, pipeline de conteúdo/revisão, adaptador/transações/reversão M2, assets GLB noturnos e sessão completa de aventura.

### 5.2 Processos iniciados e encerrados nesta auditoria vs processos preservados
- **Processos preexistentes do usuário preservados intactos (nunca tocados):**
  - `ISEKAI-Painel.exe` — `PID 2416` (iniciado em `30/10/2026`, ocioso, sem portas abertas).
  - `node.exe` (`ops/operator.mjs`) — `PID 35688` (filho ocioso do `PID 2416`).
- **Processos próprios criados durante os testes e encerrados normalmente:**
  - Auditoria do painel e jogo gerenciado: `ISEKAI-Painel.exe` (`PID 35756`), supervisor `node.exe` (`PID 3304`, porta `5190`) e servidor Colyseus `node.exe` (`PIDs 4336 / 12228`, porta `2577`) — parados pelo botão `Parar jogo` e encerrados via fechamento limpo da janela (`exitCode = 0`).
  - Auditoria de navegador (duas sessões multiplayer + rejeição de revisão antiga): `msedge.exe` (`PIDs 14116, 3404` e instância temporária da prova de revisão antiga) — encerrados e perfis temporários removidos.
  - Auditoria do Babylon.js Editor 5.5.3 (abertura somente leitura + ciclo isolado de salvar e reabrir): instâncias próprias de `BabylonJS Editor.exe` — todas encerradas (`0` processos `BabylonJS Editor` remanescentes).
- ** Estado final de portas:** `0` listeners ativos em `2567`, `5173`, `2577`, `5190`, `5194`, `8315`, `9340`, `9345` e `3580–3589`.

---

## 6. Inspeção Visual Real da Imagem de Referência (`direction-d.png`)

O arquivo `content/reference/direction-d.png` (`2.201.196` bytes) foi aberto e inspecionado visualmente pelo leitor multimodal de imagem (não apenas por existência de arquivo ou OCR):
- **Rótulo superior esquerdo:** `D — PERSONAGENS B + AMBIENTE C`.
- **Primeiro plano (Personagens B):** três heróis estilizados com volumes limpos, sombreamento suave cel/painterly e silhuetas bem distintas sobre lajes claras de praça, acompanhados à direita por um grande lobo/montaria azul e branco de formas arredondadas com sela de couro marrom:
  1. Guerreiro ágil de cabelos azul-marinho curtos, cachecol vermelho longo, túnica azul/creme e duas espadas curtas;
  2. Guerreiro robusto de pele escura em armadura metálica cinza-azulada com detalhes dourados, martelo pesado e escudo redondo nas costas;
  3. Maga alta de traços cervídeos/feéricos em tons lilás/lavanda, pescoço longo, quadris largos, pernas curtas com cascos escuros, manto azul-escuro com gemas turquesa e cajado de madeira encimado por cristal turquesa em meia-lua.
- **Plano de fundo (Ambiente C):** vila luminosa de pedra arenito e telhados terracota com estandartes verticais azuis marcados por losango claro, copas de árvores verdes arredondadas e, ao fundo, arcos monumentais de aqueduto calcário em múltiplos níveis com quedas-d'água turquesa sob céu azul límpido.

---

## 7. Resumo de Lacunas e Capacidade Real para o Próximo Marco

### Respostas diretas às perguntas de capacidade
- **(a) Implementar e testar código:** **SIM (`COMPROVADO AGORA`).** Leitura/edição direta no repositório real em `C:\Users\vaniv\DAN\IseAdv`, `Node 24.19.0`, `npm.cmd 12.2.0`, `csc.exe`, compilação de conteúdo, `typecheck`, `build` e suíte `node --test` funcionando integralmente.
- **(b) Verificar multiplayer no navegador:** **SIM (`COMPROVADO AGORA`).** Consigo subir servidor/cliente em portas locais livres e abrir múltiplas sessões reais do Microsoft Edge com WebGL 2 ativo sobre a `Intel(R) UHD Graphics`, inspecionando DOM, console, rede, capturas PNG do canvas 3D e fluxo completo de presença, colisão, chat e aventura. *(Separação honesta: a validação visual/funcional ocorre por automação + capturas reais de tela em sessões `headless=new` no desktop `exebox-*`, não substituindo o julgamento humano de sensação de controle na tela principal.)*
- **(c) Editar e testar o Babylon.js Editor nativo:** **SIM (`COMPROVADO AGORA`).** Consigo abrir `BabylonJS Editor.exe` `5.5.3` em projeto real ou isolado, inspecionar a cena 3D e o Graph (`isekai:*`) via porta CDP nativa `8315`, editar propriedades no Inspector, acionar `File -> Save CTRL+S`, fechar, reabrir para comprovar persistência e executar `preview`/`apply`/`undo` pelo adaptador. *(Limitação: o conforto ergonômico humano ao arrastar gizmos 3D continua exigindo teste humano.)*
- **(d) Verificar o painel e o ciclo completo no Windows do usuário:** **SIM, com limitação de desktop isolado (`COMPROVADO AGORA` em instância própria no `exebox-*`).** Consigo compilar `ops/OperationPanel.cs`, iniciar `ISEKAI-Painel.exe`, enumerar controles Win32, clicar nos botões (`Iniciar jogo`, `Ver alterações`, `Aplicar alterações`, `Parar jogo`, etc.), capturar imagens reais da janela, validar o jogo servido em `127.0.0.1:5190`/`2577` e encerrar tudo preservando processos externos. **Não** consigo clicar na janela `ISEKAI-Painel.exe` que já esteja aberta no seu desktop interativo `Default` (`PID 2416`) nem comprovar `Alt+Tab` físico humano.

### Instruções mínimas de permissão / operação
- **Nenhuma permissão adicional do Windows ou instalação global é necessária** para iniciar e verificar M3: o acesso atual ao filesystem, PowerShell, Node 24, compilador C#, Edge (WebGL 2) e Babylon.js Editor 5.5.3 já cobre toda a implementação e verificação técnica local.
- Apenas se desejar commits Git futuros, será necessário informar qual `user.name` e `user.email` locais devem ser configurados (não obrigatório para implementar/testar M3).
- Antes de usar `Editar` / `Aplicar` na sua janela aberta do painel (`PID 2416`) após futuras mudanças de M3, bastará fechar e reabrir o seu `ISEKAI-Painel.exe` (ou usar o executável atualizado) quando M3 for entregue.

---

**Ponto de parada respeitado:** nenhuma alteração de M3 foi iniciada. Aguardando a segunda mensagem com o prompt de execução (`03_PROMPT_EXECUCAO_M3.md`).
