# STATUS · M3 — Autoria visual da aventura (Jardim do Eco no Editor e Painel) · 02/11/2026

**M3.0–M3.4 implementados, verificados fim a fim e entregues.** O **Jardim do Eco** (`content/regions/adventure.json`) agora é editável visualmente no **Babylon.js Editor 5.5.3** (`pilots/editor-m13/project/assets/adventure.scene`) e operado diretamente pela janela nativa **`ISEKAI-Painel.exe`** (`Abrir Painel.cmd`), mantendo o JSON como fonte única e preservando integralmente a região técnica (`technical.scene`, SHA-256 `10f0cd0e74b042a3d4e69014f9c09a166d25e7917b5320b9b905b8ef3fb8ec87`).

- **Guias e relatórios de M3:** [Roteiro prático de 5 min](EDITAR_AVENTURA.md) · [Relatório consolidado M3](M3_REPORT.md) · [Revisão humana e pendências M3](M3_REVISAO.md) · [Referência geral e CLI](WORLD_EDIT.md) · [Arquitetura interna](WORLD_EDIT_INTERNALS.md) · [Auditoria de adoção](ADOPTION_REPORT.md).
- **O que foi entregue em M3:**
  - Seletor explícito de região (`adventure` | `technical`) no painel Windows e na CLI (`--region adventure|technical`), com estado/transações/arquivos da aventura isolados em `pilots/world-edit/regions/adventure/`.
  - Cena derivada `adventure.scene` com os 9 GLBs reais noturnos (`house`, `arch`, `tree`, `rock`, `relic`, `beacon`, `sentinel`, `banner`, `paving`), **51 raízes `isekai:<id>`** e **11 guias auxiliares `guia:*`** (`doNotExport: true`). `Save CTRL+S` sem edições no Editor 5.5.3 é idempotente (`noOp: true`).
  - Vínculo explícito `"colliders"` em obstáculos (`house-0..3` → `house-body-0..3`, `trail-arch` → `["arch-left", "arch-right"]`): mover o obstáculo em `X/Z` leva seus colisores mantendo o vão central aberto da arcada; rotações/escalas incompatíveis com AABB são recusadas com erro claro.
  - Mover `isekai:discovery`, `isekai:sentinel` ou `isekai:hub` atualiza simultaneamente o visual e as coordenadas autoritativas do servidor, validando o ponto seguro de retorno `(hub.x, hub.z - 3)` contra limites e colisores.
  - Painel `ISEKAI-Painel.exe` atualizado e testado com cliques reais Win32: selecionar região, **Abrir no Editor**, **Conferir alterações**, **Aplicar alterações**, **Reverter última aplicação** (com ressincronização automática da `.scene` quando o Editor está fechado), **Iniciar jogo**, **Abrir jogo**, **Reiniciar jogo** e **Parar jogo**.
- **Verificações executadas:** `content:build` (`0`), `typecheck` (`0`), `build` (`0`), **`49/49` testes automatizados** (`0` falhas), `test-operator.mjs` (`0`) e ciclo prático completo fim a fim (`docs/metrics/m3/e2e-verification.json`, capturas em `artifacts/m3/`) com 2 sessões WebGL 2 no Microsoft Edge validando colisão movida, passagem pelo vão da arcada movida, rejeição pelo servidor nas posições antigas de relicário/farol, conclusão completa nas posições novas, retorno seguro no farol movido, progresso independente e reversão exata por hash.
- **Pendências humanas:** experimentar o roteiro de 5 min em [EDITAR_AVENTURA.md](EDITAR_AVENTURA.md) no seu desktop e o teste físico de perda de foco no Windows (`segurar W → Alt+Tab real → soltar fora → voltar`), detalhados em [M3_REVISAO.md](M3_REVISAO.md).

---

# STATUS · Missão noturna — versão local entregue · 30/10/2026

CONTINUAR encerrou a pausa. N0–N4 integrados; N5 executado com limites explícitos de GUI nativa/foco físico/vídeo/restauração limpa e avaliação humana. Tipos/build passaram; **45/45 testes**, TCP150ms, operação/encerramento, dois visitantes reais e ciclos completos B e A em execuções distintas. Fonte técnica SHA10f0cd0e74b042a3d4e69014f9c09a166d25e7917b5320b9b905b8ef3fb8ec87 preservada.

**Abrir:** Jogar Local.cmd → aguardar pronto → http://127.0.0.1:5190. **Encerrar:** Q+Enter nessa janela. Alternativa: Abrir Painel.cmd (compilado; GUI ainda sem inspeção). Portas2577/5190; apenas loopback, instâncias preexistentes preservadas. Serviços próprios encerrados na entrega.

Medição10min:1280×720 fixos,2visitantes,IntelUHD,59,51FPS,p9518ms,p9923,3ms; heapJS28,07–53,27MiB sem crescimento persistente observado nessa janela. Não é RAM/GPU total nem prova do desempenho final. [BOM_DIA](BOM_DIA.md), [revisão humana](REVISAO_MANHA.md), [relatório consolidado](NIGHT_REPORT.md), [checkpoint](NIGHT_CHECKPOINT.md). Decisões de protótipo reversíveis; sem aprovar arte/balanceamento por inferência. O histórico abaixo é preservado; pausas antigas substituídas pela autorização noturna.

---

# STATUS · M2 — edição repetível da região

**29/10/2026 — M2.1/M2.2/M2.3 implementados; encerramento para avaliação da rotina.** Editor adotado conforme aprovação humana. JSON continua fonte única; runtime/rede permanecem separados. Fluxo: **world:edit → editar/Ctrl+S → world:apply**. Sem nomes de sessão, hashes ou cópia manual de posições. [Guia curto](WORLD_EDIT.md), [relatório consolidado](M2_REPORT.md), [detalhes internos](WORLD_EDIT_INTERNALS.md).

- Cena derivada technical.scene no projeto instalado, gerada para todos os objetos suportados por IDs estáveis. Cena original example.scene preservada integralmente (SHA de árvore igual ao snapshot confirmado M1.3). Regeneração exige Editor/Dashboard fechados e arquiva cópias; conflito entre JSON e cena não escolhe vencedor.
- Apply mostra diff, valida fonte/GLB, aplica com escrita protegida, gera dados e atualiza baseline. No-op sem escrita na fonte; reversão por transação/hash recusa alterações posteriores. Arquivo ausente não apaga objetos. Composição por comandos explícitos adicionar/duplicar/remover; par colisor/visual mantido. Add/Duplicate/Delete visual ainda não integrado.
- Demonstração com **8 objetos** (4 caixas + 4 decorações). Três ciclos reais de editar/salvar/aplicar/reabrir: bloco X 6,75→6,5; altura 3→3,25; marker-b X 1,5→1,75, yaw 45→60°, escala X 0,7→0,8. A edição manual anterior marker-a fora do piso foi preservada.
- Duas sessões compiladas em 2583/5183, sala H4378McK0, IDs distintos, presença/saída e quatro GLBs em ambos. Caixa nova em (-10;-8) bloqueou em (-10;-7), estável sob mais 700 ms. Mesmo bundle/revisão verificados. Dez ciclos de assets voltaram às contagens de referência.
- Tipos/build aprovados; **37/37 testes finais, 15,36 s**; resultados finais em docs/metrics/m2/report.json e M2_REPORT.md. Build mantém aviso de chunk ~1.588,53 kB (386,69 kB gzip). Sem novo benchmark amplo de FPS.

**Métricas reais:** trecho interno de apply 367–491 ms (exclui bootstrap do Node/Editor e build). Editor: 5–6 processos; working sets somados 1292–1324 MiB, private bytes 1299–1487 MiB. Amostras pontuais separadas do jogo; páginas podem ser compartilhadas, private bytes não são RAM residente/GPU. Browser com 2 visitantes/4 GLBs: 16 meshes, 13 materiais, 1 textura, 9 geometrias, 4 TransformNodes; liberado: 8/12/1/8/0, estável em 10 ciclos. Não são prova de ausência definitiva de vazamento ou requisitos com arte final.

**Operação:** salvar/fechar todas as janelas do Editor; npm.cmd run world:edit. Após salvar: npm.cmd run world:apply. Reiniciar o dev no terminal correspondente (Ctrl+C, npm.cmd run dev) e recarregar duas janelas em http://127.0.0.1:5173. Ctrl+C encerra cliente/servidor desse terminal. A ferramenta não mata processos do usuário. Ensaio próprio 2583/5183 encerrado normalmente por IPC, abas de teste e Editor fechados; portas originais 2567/5173 continuam ativas. PID filho do dev mudou durante a observação, sem comando de encerramento dirigido a ele.

**Limites/pendências:** reinício manual do dev, composição nova por comandos, apenas caixas AABB no chão e GLB ciano conhecido. Materiais/luz/piso do Editor são referências e não controles importados para o jogo. Foco real do Windows e acompanhamento prolongado de memória continuam pendentes. Atualizador próprio do Editor passou de 5.5.2 a 5.5.3 durante os ciclos; formato/save verificados, assinatura válida. Uma abertura transitória não localizou o executável; repetir após o encerramento funcionou. ZIP M1.3 continua histórico, não foi refeito como M2. Próximo incremento: revisão humana da praticidade desta rotina; não iniciar arte/personagem animado implicitamente.

---

# Histórico anterior

# STATUS · avaliacao-01 — decoração ciana aplicada

**28/10/2026 — o usuário confirmou “A decoração ciana (test-cube-base-pivot)”.** A edição do filho foi convertida explicitamente para o wrapper aceito pelo jogo, sem alterar os arquivos do Editor nem importar o box/piso/céu do template. Somente marker-a.transform mudou; colisores e todos os outros campos preservados. Fonte SHA-256 02485196… → **e9d39cfe2edd9f374834ceaedcc9651db8c2ecc59f8488851ec041e53c0254b3**; revisão de regras **fe9708d27f52… permanece igual**, pois a edição é visual.

Resultado: posição **(40,30127;0;-28)**, yaw π/6 e escala **(3,06;2,19;0,33)**. O deslocamento local X=50 do filho é ampliado pelo pai em 100 vezes e girado 30°: a decoração fica **fora do piso técnico de 24×20 m**, ausente da visão inicial. Foi aplicado exatamente o resultado salvo, sem clamp/recentralização silenciosos. Ambos os assets continuam carregando sem erro.

Conversão restrita e opt-in --decoration-child para o filho conhecido/confirmado. Exige wrapper intacto, parent/ID/pose/geometria originais, filho sem rotação/pivô novo e escala positiva. A validação padrão continua recusando a cena incompatível. Proposta/diff e recibo de normalização em pilots/editor-m13/sessions/avaliacao-01/; snapshot real em editor-confirmed-child.scene/. Hash da cena de entrada também é conferido na aplicação. Proposta completa validada, hash da fonte conferido antes da escrita e reaplicação observada como no-op.

**Verificações:** tipos/build aprovados; **28/28 testes, 15,27 s**, incluindo dois novos para normalização. GLB real: equivalência dos 24 vértices mundiais em ambos os sentidos com erro <1e-5 m; rejeição de parent/pivô/rotação/escala/identidade/geometry alterados. Duas sessões reais na sala IpbONTC6P, IDs distintos, duas personagens e dois assets carregados. A posição distante da decoração foi verificada matematicamente e em NullEngine; não se afirma que ela aparece na visão inicial do navegador. Sem novo benchmark de FPS/memória.

**Jogo compilado em execução:** http://127.0.0.1:5173, servidor 2567. Processos anteriores identificados e reutilizados (cliente 10860, servidor 26276); cliente recarregado com build novo. Para encerrar esta execução: Stop-Process -Id 10860,26276. Início normal posterior: npm.cmd run dev; Ctrl+C no terminal raiz encerra. Editor do usuário mantido aberto e sem alterações pelo agente.

[Detalhes/comandos de ida e volta](EDITOR_PILOT.md), [métricas](metrics/editor-pilot/avaliacao-01-confirmed-child.json), [navegador](evidence/avaliacao-01-decoration-applied.png). Reversão da sessão com --decoration-child exibida por dry-run; edição foi mantida. ZIP anterior é checkpoint da demonstração M1.3, não foi refeito nesta aplicação. Foco real Windows, memória prolongada e conforto humano do fluxo continuam pendentes.

---


# Histórico · avaliacao-01 — revisão inicial

**28/10/2026 — conferência das alterações humanas:** preview recusou a cena salva porque o ID explícito isekai:block-east está ausente. Editor aberto confirma box na posição original (0;50;0), escala (1;1;1), e alterações no filho test-cube-base-pivot da decoração: posição (50;0;0), escala (~3,06;2,19;0,33). Piso/céu também diferem da baseline. Nenhum desses dados foi aplicado ou restaurado automaticamente; cena do usuário preservada e copiada em artifacts/avaliacao-01-review/editor-saved-2026-10-28T17-48-22-149Z. Foi solicitada indicação de qual objeto era o pretendido. A fonte JSON permanece SHA-256 02485196146c00ede6f111cb71a1a74a6e26cdbb78d4f9c928d7145749d719ce.

**Trabalho independente concluído:** tipos/build passaram; 26/26 testes, 14,35 s. Jogo compilado iniciado em http://127.0.0.1:5173, servidor 2567, com o último mapa válido, sem as novas edições. Navegador confirmou conexão real e GLBs carregados, sala 7kDp21I18. Processos desta execução: cliente 10860, servidor 26276; metadados/logs em artifacts/avaliacao-01-review/runtime.json. Para encerrar esta execução no PowerShell: Stop-Process -Id 10860,26276. Depois, início normal por npm.cmd run dev e encerramento Ctrl+C.

A aplicação da sessão continua pendente da definição do objeto/correção da cena, sem enfraquecer o validador. Evidência em docs/evidence/avaliacao-01-current-valid.png; revisão em docs/metrics/editor-pilot/avaliacao-01-review.json. O Editor do usuário foi mantido aberto e suas mudanças preservadas.

---

# Histórico · M1.3 — piloto prático do Editor concluído

**28/10/2026 — ida/volta técnica concluída no recorte aprovado; adoção definitiva do Editor aguarda avaliação humana.** Editor oficial 5.5.2 instalado por usuário com origem, SHA-512 e assinatura válidos. Projeto Vanilla/npm isolado, bloco e GLB editados pela UI real, salvos, fechados/reabertos e conferidos. Usuário resolveu abertura e gesto de arrastar; isso não equivale a aprovar usabilidade.

**Resultado aplicado na fonte única JSON:** block-east: centro (7,5;5,5) → **(7;5)**, largura 3 → **3,5**, profundidade 2/altura 3 preservadas. marker-a: (-1,5;0;-3,5) → **(-3;0;-3)**, yaw 0 → **π/6**, escala preservada. Demais campos/entradas/assets/IDs intactos. SHA bruto c847172f… → **02485196…**; revisão compartilhada 4f190227… → **fe9708d27f52…**.

Adaptador restrito lê os arquivos reais 5.5.2 por nomes atribuídos explicitamente, recusa transformações/parents incompatíveis e conserva conversão/filho/geometria. Dry-run/diff, validação completa, proposta conferida e hash antes da escrita; aplicação repetida sem escrita. Nova preparação explícita cria sessão sem sobrescrever a anterior; avaliacao-01 já corresponde ao resultado atual. Não há importação integral de cenas/scripts, migração do runtime ou sincronização contínua. Fonte/derivados/snapshots e comandos de ida/volta em [EDITOR_PILOT.md](EDITOR_PILOT.md).

**Verificações:** tipos/build aprovados; **26/26 testes, 14,61 s** no runner, incluindo 4 do adaptador e regressões de mapa/rede/ACK/previsão/GLB. Conflito após edição manual de cor e reversão foram comprovados em cópia descartável de JSON, preservando o arquivo; não se adulterou o mapa em uso. CLI real confirmou segunda aplicação e exportação da nova sessão sem alterações como no-op. Reversão da demonstração exibida por dry-run; resultado visual mantido.

**Duas sessões compiladas em 2582/5182:** mesma sala kR8wE7ZJD, IDs distintos, duas personagens e conteúdo novo em ambas. WASD contra bloco: **x=7,25/z=3,50**, mantido sob pressão; borda útil calculada z=3,62 (movimento discretizado). A viu remoto e saída de B. SDK confirmou revisão/snapshots iguais, colisão derivada e mapa falso do cliente ignorado. Cliente antigo real recusado. [Visão geral](evidence/m13-session-a-overview.png), [colisão](evidence/m13-session-b-collision.png), [revisão antiga](evidence/m13-stale-client-rejected.png), [bloco reaberto](evidence/m13-block-reopened.png), [decoração reaberta](evidence/m13-decoration-reopened.png).

**Medições:** download 300.553.600 bytes/11,15 s; nova janela reaberta observada em 6,42 s (inclui observação); repetição de Ctrl+S até mtime: **0,573 s**. Seis processos do Editor, Dashboard+cena: working sets somados **651,68 MiB**, private bytes **2085,94 MiB**, disponível do sistema **802,93 MiB**. Working sets podem compartilhar páginas; private bytes não são RAM residente/GPU. Amostra pontual, não prova de vazamento ou orçamento exclusivo. Detalhes/PIDs em docs/metrics/editor-pilot/. Editor encerrado antes da validação gráfica; não foram repetidos benchmarks amplos.

Build normal mantém 2567/5173 e aviso de chunk ~1.587,94 kB / 386,5 kB gzip. Pacote local inclui piloto/snapshots/lock, excluindo dependências instaladas/caches/instalador; verificação externa em artifacts/m13-package-verification.json. Pacote M1 anterior preservado em artifacts/checkpoints/m1-before-editor-pilot.zip.

**Usar:** npm.cmd run dev; abrir http://127.0.0.1:5173 em duas janelas; Ctrl+C no terminal raiz encerra. **Se o dev antigo já está aberto, reiniciar nesse terminal** para aplicar os dados novos. Portas próprias e abas encerradas. Nenhum comando foi direcionado aos PIDs antigos; contudo, a conferência final também encontrou 2567/5173 inativas. A causa da parada dos serviços anteriores não foi acompanhada; iniciar o dev para testar. Roteiro curto de seleção/movimento/save/aplicar/reconstruir e reversão protegida em [EDITOR_PILOT.md](EDITOR_PILOT.md).

**Decisão proposta: adaptar o Editor a patches pequenos por IDs; aguardar conforto humano antes de adotá-lo como ferramenta definitiva.** Próximo incremento é essa avaliação, não outra funcionalidade. Pendentes foco real Windows já adiado e acompanhamento de memória em ciclos prolongados. Sem arte final, combate, contas, acesso externo, gastos, mudanças de segurança, commit ou push. **Encerrar em M1.3.** Histórico anterior à instalação abaixo.

---


# Histórico · M1 — conteúdo por dados e GLB

**28/10/2026 — M1.1/M1.2 implementados e verificados; M1.3 entregue como avaliação documental e decisão de fluxo, sem teste prático do Babylon.js Editor.** O plano recebido foi preservado em `CTX/ISEKAI_ADVENTURES_M1_Fluxo_de_Conteudo.md`. Não foi reescrita a base de rede/movimento, criado editor próprio, produzida arte final ou ativado acesso externo. Instâncias do usuário em 2567/5173 foram preservadas; validação compilada usou 2581/5181.

## Resultado

- **Fonte única:** `content/regions/technical.json`, formato 1, IDs estáveis, bounds/entradas/colisores separados de apresentação. Validação indica arquivo/objeto/campo, recusa valores inválidos, referências/arquivos ausentes, IDs duplicados, versões e transformações não suportadas. AABB não aceita rotação/transformação visual concorrente.
- **Derivado compartilhado:** `content/generated/technical.json`, gerado por `content:build`, ignorado pelo Git e incluído no pacote. Cliente e servidor derivam as regras da mesma fonte compilada; SHA-256 canônico em `regionRevision` recusa mistura de mapas/builds. Não há edição/geométrica enviada pelo cliente como autoridade.
- **GLB/glTF:** loader oficial 9.32.0, mesma versão do core, lockfile atualizado. Um container/promessa por caminho em uso, materiais compartilhados, duas instâncias. Remover uma preserva a outra; último uso descarta container e recursos exclusivos. Falha é visível e permite tentar novamente sem derrubar sala. Formato inicial limitado a glTF 2 sem extensões/animação/câmeras/skin, recursos locais; sem dependência implícita de CDNs.
- **Assets mínimos:** cubo dourado e variante baixa ciana gerados pelo script local, 24 vértices/12 triângulos, sem textura ou recursos de terceiros. Não são arte da direção D. Personagens continuam cápsulas.
- **Editor:** não localizado nos locais comuns consultados; nenhuma ferramenta pesada/CLI/template instalado. A documentação confirma gizmos/importação e exportação de cenas/scripts, sem adaptador automático para o contrato do jogo. **Decisão: manter JSON como fonte agora; não carregar cena integral do Editor.** Piloto isolado para salvar/mover um objeto e avaliar um adaptador estreito fica como escolha humana, com lacuna prática explícita.

Estrutura, unidades/eixos/pivôs, ownership/cache, demonstração e avaliação: [CONTENT_PIPELINE.md](CONTENT_PIPELINE.md).

## Verificações reais

`typecheck` e build de produção passaram. Suíte completa: **22/22 testes aprovados**, 16,42 s na última execução registrada, incluindo todas as regressões M0.6 (movimento, previsão/ACK, colisão, chat, reconexão) e novos testes de dados, transformação, GLB real, compartilhamento, cancelamento/falha/retry e dez ciclos em NullEngine.

`npm.cmd run package:local` passou com build normal e laboratório M0.6 desativado: **378 arquivos conferidos por SHA-256**, derivado e GLBs presentes no ZIP, sem node_modules/ambientes de execução. Pacote M0.6 anterior preservado em `artifacts/checkpoints/m06-before-m1.zip`. Verificação externa em `artifacts/m1-package-verification.json`. Loader/PBR aumentaram o chunk principal para aproximadamente **1,588 MB / 386,5 kB gzip**, além de chunks auxiliares; aviso mantido. Não se converte esse custo em promessa de FPS. As portas próprias 2581/5181 foram encerradas; conferência do host confirmou 2567/5173 do usuário ainda ativas.

Navegador compilado, duas sessões reais:

1. Região inicial/GLB dourado vistos; duas instâncias com uma chamada ao loader.
2. Alteração **só de dados**: bloco direito `(8,6), largura 2` → `(7,5;5,5), largura 3`, e caminho do asset para o cubo baixo ciano. Revisão canônica `d8ff71b5…` → `4f190227…`; reinício/reload conforme fluxo. Cliente antigo recusado com mensagem clara. Desenho atualizado em duas sessões; personagem parou em **x=7,50/z=4,00** ao pressionar o bloco novo. Teste SDK confirmou snapshots iguais e a borda derivada da nova caixa, ignorando opções de mapa falsas no join.
3. GLB temporariamente indisponível **no build de teste**: erro visível e sala conectada. Restaurar arquivo e tentar novamente recuperou as duas instâncias; fonte original intacta.
4. Remoção de uma instância preservou a outra visualmente. Dez ciclos na configuração inicial e duas passagens de dez após edição/ajuste de contagem retornaram às referências. Relatório final em `lifecycle-final-ui.json`.

| Estado da cena (2 visitantes) | Meshes | Materiais | Texturas | Geometrias | TransformNodes | Pool |
| --- | --- | --- | --- | --- | --- | --- |
| Com duas instâncias | 10 | 13 | 1 | 7 | 2 | 1 container, 2 referências |
| Uma instância removida | 8 | 13 | 1 | 7 | 1 | 1 container, 1 referência |
| Último uso liberado | 6 | 12 | 1 | 6 | 0 | 0 containers/referências |

Observables na referência liberada: pointer=2, beforeRender=0, sceneDispose=1, contextRestored=1, telemetry=1; iguais após dez ciclos. Há uma **textura BRDF compartilhada da cena PBR**, criada no primeiro uso, preservada entre assets e liberada ao descartar a cena (testado). Remoção de observadores é agendada pelo Babylon; coleta espera o ciclo seguinte/frames. Não confundir contagem imediata de remoções pendentes com vazamento.

Heap JS informado pelo navegador nos dez ciclos finais: **23,56–37,12 MiB**, com oscilações intermediárias; último 37,12 MiB. Isso não mede RSS/GPU/RAM total e não prova ausência de vazamento. Contagens dos recursos exclusivos e referências voltaram à base; acompanhamento de memória/RSS permanece pendente em uso/ciclos normais. Leitura pontual do painel ao concluir: 59,8 FPS em 917×502, **não um novo benchmark prolongado**. Não foram repetidos ensaios de 15 min/30 SDKs por rotina.

Evidências: [antes](evidence/m1-before-data-edit.png), [depois](evidence/m1-after-data-edit.png), [instância restante](evidence/m1-one-instance.png), [cliente antigo recusado](evidence/m1-stale-client-rejected.png), [erro de asset](evidence/m1-asset-error.png), [cena final](evidence/m1-final-scene.png). [Resumo JSON](metrics/m1/summary.json), [ciclos finais](metrics/m1/lifecycle-final-ui.json), [edição por dados](metrics/m1/data-edit.json), [recuperação](metrics/m1/asset-recovered.json).

## Usar e editar

```powershell
Set-Location C:\Users\vaniv\DAN\IseAdv
npm.cmd run dev
```

Abrir `http://127.0.0.1:5173` em duas janelas. Com o dev antigo já aberto, reiniciar seu terminal raiz para aplicar o conteúdo novo. **Ctrl+C** (S se perguntado) encerra cliente/servidor. Os scripts raiz validam/compilam conteúdo; após editar regras, reiniciar raiz e recarregar ambas as sessões. Não é live editing multiplayer. Para build compilado e demonstração isolada: [CONTENT_PIPELINE.md](CONTENT_PIPELINE.md).

No diagnóstico: Conteúdo de teste → carregar/remover primeiro/liberar/dez ciclos. Não edita mapa. `asset:test` só gera arquivo que não existe, sem sobrescrever substituições do usuário por conveniência. Artefato gerado não é fonte editável; paths também funcionam no build, incluindo BASE_URL do Vite.

## Pendências e revisão humana

- **Escolha do fluxo visual:** revisão sugerida é piloto isolado do Babylon.js Editor; sem instalação/ida-volta real, não se declara integração nem se entrega adaptador especulativo. Alternativa atual: JSON validado para região e GLB externo compatível para modelos. Isso ainda não oferece composição visual de mapas.
- **Foco real Windows:** teste foi oferecido novamente (W mantido → Alt+Tab → soltar fora → voltar). Sem resposta/execução humana comprovada até a entrega, segue não comprovado; não substituído por evento sintético.
- RSS e heap precisam de acompanhamento em ciclos de uso; contagens estáveis não provam ausência de vazamento. Resultado M0.6 continua histórico e não valida performance com assets finais.
- M0.5 externo, convidados/HTTPS/WSS, arte final, combate e contas continuam fora desta execução. Nenhuma publicação, gasto, mudança de firewall/segurança ou identidade Git inventada. Commit/push não realizados.

---

# Histórico · M0.6 local — relatório consolidado

**28/10/2026 — implementação e ensaios locais de M0.6 entregues, com uma pendência manual de foco da janela do Windows claramente registrada abaixo.** A pausa foi encerrada pelo “CONTINUAR” do usuário. Checkpoint original e backup preservados. M0.5 continua preparado localmente, sem publicação, contratação, VPN/proxy ou alteração de firewall/energia. Não houve arte final, combate, progressão ou contas permanentes. Identidade Git não inventada; commit/push não realizados.

## O que funciona e o que mudou

Presença real em sala, WASD relativo à câmera, câmera que acompanha mantendo raio/zoom, limites/colisão compartilhados, chat literal e reconexão com mesma sessão continuam funcionando. M0.6 acrescenta relay TCP local bidirecional de **todo o tráfego real**; perfis 0/50/100/150/250 ms de RTT adicional e 150 ms com jitter ±15 ms por sentido, seed 6006. Filas preservam ordem/bytes e têm backpressure. Não é internet nem modelo de perda/retransmissão/congestionamento TCP; temporizadores e chunks do SO impedem repetir tempos idênticos apenas pela semente.

Medições justificaram previsão exclusiva do visitante local, com lógica compartilhada de movimento/colisão e replay limitado. Servidor continua autoritativo: um comando de 50 ms por passo, fila de seis, validação de vetores/sequência/frequência, sem dt/posição comandados pelo cliente. `lastSeq` confirma resultado resolvido, aplicado ou rejeitado, sem saltar passos aceitos pendentes. Ao esvaziar a fila, também resolve comandos descartados. Essa última correção eliminou uma divergência reproduzida após rajada (14 comandos ficavam pendentes). Reconexão descarta história antiga; buffer local de 64 evita extrapolação ilimitada.

Laboratório desativado por padrão; só `VITE_NETWORK_TESTS=true` o habilita no build. Servidor compilado em processo separado, relays/coletores em portas próprias. Falha parcial de bind agora limpa somente recursos próprios; upload abortado não derruba coletor. Não foram instaladas dependências novas. Versões e lockfile preservados.

## Verificações executadas

- `npm.cmd run typecheck` e build de produção: passaram. Aviso de chunk principal ~1,26 MB minificado / 315 kB gzip no build de laboratório mantido, sem suprimir.
- `npm.cmd test`: **17/17 passaram**, última execução em 11,50 s. Inclui presença/sessões reais, câmera, diagonal/limites/blocos, números inválidos/replay/excesso/timeout, chat/isolamento, reconexão/expiração/shutdown, métricas/qualidade, ordem/atraso do relay, replay/limite da previsão e nova regressão de fila cheia. Regressão nova primeiro falhou com 14 pendentes e passou após correção; resultado anterior preservado em `fifo-regression-before.json`.
- Teste real com 150 ms+jitter passou por pressão contra bloco, parada, ACK final, previsão sem pendentes, reconexão com mesmo ID, dois visitantes e snapshots iguais. Rajada/dt arbitrário não aceleraram a simulação.
- Navegador: duas sessões reais, sala igual/IDs diferentes, personagem remoto, giro/scroll em movimento, chat literal observado na outra sessão, reconexão sem duplicação. Foco no chat durante W mantido limpou teclas e enviou zero antes de soltura; trace salvo. Usuário respondeu **“Controle adequado”** ao teste oferecido de 100–150 ms/câmera corrigida.
- Startup com 3582 propositalmente ocupada: processo novo saiu 1, recursos próprios fecharam e porta ocupada foi preservada. Coletor respondeu 200 após upload interrompido. Evidências `startup-cleanup.json` e `collector-abort.json`.
- Ensaio gráfico de **905,41 s**, seguido separadamente de carga de **300,42 s**, concluídos. Valores abaixo. Sem build/suíte/bots em paralelo ao gráfico.
- `npm.cmd run package:local`: tipos/build normal e ZIP passaram. **142 arquivos conferidos por SHA-256**, sem node_modules/ambientes de execução. Build normal `/assets/index-CkE1yebd.js`, ~1,253 MB / 313 kB gzip; URL do coletor e instrumentação de gravação ausentes do bundle normal. Conferência por URL exata evita confundir dígitos de constantes matemáticas com uma porta de laboratório. Manifesto no ZIP; verificação externa em `artifacts/m06-package-verification.json`.

## Resposta visual: antes e versão final

Uma sequência de 8,05 s por perfil: início/parada/inversão/diagonal e parada final; onset detectado a 0,02 unidade. São amostras exploratórias de uma execução por perfil, não percentis de resposta de entrada nem garantias. Comparações em 917×502, viewport 1280×720. RTT adicional é dividido por dois por sentido; RTT observado também inclui overhead local. Snapshot canônico recebido está atrasado, por isso desvio transitório durante previsão não é automaticamente erro contra a posição corrente do servidor.

| RTT adicional | RTT médio observado antes / final | Primeira resposta visual antes / final |
| --- | --- | --- |
| 0 ms | 1,64 / 2,33 ms | 82,6 / 52,0 ms |
| 50 ms | 65,60 / 65,83 ms | 175,3 / 34,5 ms |
| 100 ms | 122,90 / 121,77 ms | 233,5 / 33,4 ms |
| 150 ms | 158,16 / 158,90 ms | 290,8 / 16,7 ms |
| 250 ms | 268,09 / 275,98 ms | 349,6 / 36,2 ms |
| 150 ms + jitter | 172,16 / 173,10 ms | 249,4 / 34,0 ms |

Todos os perfis finais convergiram após parar, desvio <1e-12 unidade e zero frames excluídos. Deslocamento visual residual após a última parada na repetição final: 0,066–0,253 unidade; inclui amostragem do comando/suavização e correção. Histórico antes/depois original de 27/10 preservado; repetição com servidor corrigido em `response-final-20261028.json`. O campo genérico `observedRtt.fps` nos JSONs antigos **não é FPS**; foi removido da instrumentação atual e deve ser ignorado nos originais.

## Gráficos prolongados no notebook

**28/10, 00:22:33–00:37:39 BRT (03:22:33–03:37:39 UTC)**. i5-1235U, Intel UHD, Windows 11 Home Single Language build 26200, RAM física reportada 8.301.043.712 bytes. Alimentação `Online` antes/depois, bateria 93%→100%; sem alterar plano. Chromium 156 integrado, WebGL 2/ANGLE Intel UHD D3D11, sem renderer de software identificado. Viewport 1628×1040/DPR 1; canvas **1265×718**, automático/escala 1 durante todos os snapshots. Duas sessões reais, sem figuras locais extras; movimento automatizado envia intenções reais e câmera orbita/acompanhando.

Codex/ChatGPT, Opera, Gemini, Edge/WebView, OneDrive e processos comuns continuaram presentes; não é máquina limpa. Inventários antes e depois em `environment-20261028.json` e `environment-end-20261028.json`. Memória livre do host nesses momentos: 868.288 e 828.216 KiB; não é consumo do jogo. Temperatura e GPU/RAM total do jogo não medidas.

| Janela | Frames / duração ativa | FPS médio | Frame médio / p95 / p99 | CPU render médio |
| --- | --- | --- | --- | --- |
| 0–30 s | 1799 / 29,983 s | 60,00 | 16,667 / 18,9 / 21,0 ms | 0,680 ms |
| 435–465 s | 1799 / 29,983 s | 60,00 | 16,666 / 17,9 / 18,5 ms | 0,449 ms |
| 870–900 s | 1799 / 29,982 s | 60,00 | 16,666 / 17,8 / 18,3 ms | 0,361 ms |

Zero intervalos aceitos >50 ms, zero frames excluídos nessas janelas. **898 snapshots periódicos**, todos ativos/online, zero frames de desconexão; aproximadamente 3035 unidades de trajetória canônica amostrada. Raio/distância da câmera 18 preservados; captura posterior à parada convergiu a 8,95e-16 unidade. FPS vem dessas três janelas, não de todos os frames de 15 minutos. CPU render não é tempo de GPU. O navegador integrado reportou foco/visibilidade nas amostras; isso não comprova foco físico exclusivo da janela do Windows.

Bundle medido `/assets/index-CTYBfmz9.js` permaneceu idêntico após o patch de resultado de rejeições no servidor. O patch foi feito depois desta coleta, sem trocar renderização; testes, carga e comparação visual final usam o servidor corrigido. Não extrapolar geometria provisória para personagens finais animados, cidade ou 30 jogadores renderizados.

## Carga de protocolo, separada dos gráficos

**00:41:28–00:46:28 BRT**. 30 SDKs em uma sala, servidor compilado em processo separado no mesmo notebook, relay de 150 ms adicionais nos dois sentidos. Sem renderização no harness e sem sessões gráficas durante essa fase. Movimento solicitado em timers de 50 ms; a taxa efetiva de envio não foi instrumentada e não se declara 30×20 Hz sustentados. Cada visitante teve 4747–4793 atualizações observadas de movimento e percorreu 1183,03–1198,25 unidades canônicas.

Resultado: **300,42 s**, **17.783 pings respondidos**, RTT médio **157,24 ms**, p95 **159,74 ms**, p99 **170,21 ms**; **zero timeouts e zero desconexões inesperadas**. Todos os snapshots finais iguais, todos tiveram deslocamento real e a tentativa de 31º visitante foi rejeitada. Event loop do harness: média 15,65 ms, p95 16,91 ms, máximo 24,82 ms. Isso não é FPS nem latência de uma via. Arquivo completo: `protocol-30-five-minutes.json`; resumo com escopos: `protocol-summary.json`.

## Memória e limites da análise

| Escopo | Primeiro / último snapshot | Observação |
| --- | --- | --- |
| JS heap do navegador durante gráfico | 14,21 / 12,94 MiB | Faixa amostrada 12,47–15,79 MiB; oscilação por alocação/GC, sem crescimento persistente nessas janelas. Não é RAM total/GPU. |
| RSS do servidor na fase gráfica | 50,11 / 45,26 MiB | 181 amostras a cada ~5 s, máximo amostrado 52,09 MiB. |
| RSS do servidor durante 30 SDKs | 79,12 / 93,91 MiB | 60 amostras, outro PID; crescimento observado de 14,79 MiB. Heap variou 18,43–26,45 MiB e external/buffers também oscilaram. |
| RSS do harness dos SDKs | 104,09 / 116,36 MiB | Processo distinto; não chamar de memória do servidor. Snapshots periódicos e final incluem métricas/serialização. |

O crescimento de RSS sob carga foi investigado nos campos heap/external/arrayBuffers e na série temporal. Eles mostram recuperação por GC enquanto RSS retém páginas; **isso não prova vazamento nem prova ausência de vazamento**. No idle posterior, após carga e repetição visual, 185,3 s de observação sem visitantes mantiveram RSS praticamente estável (99.217.408→99.237.888 bytes), external/buffers também estáveis, sem GC forçado; dados em `idle-observation.json`. Acompanhamento por mais ciclos/duração continua indicado. Medidas são amostras, não picos absolutos. Nunca somar essas métricas ou memória compartilhada da GPU como RAM extra.

## Iniciar, testar e encerrar

```powershell
Set-Location C:\Users\vaniv\DAN\IseAdv
npm.cmd run dev
```

Abrir `http://127.0.0.1:5173` em duas janelas. Entrar, conferir sala igual/IDs diferentes, WASD/câmera/scroll, contornar blocos, chat, reconexão e saída. `npm.cmd ci` restaura dependências do lockfile se necessário. **Ctrl+C no terminal raiz**, S se perguntado, encerra cliente/servidor. Build normal: `npm.cmd run build`, servidor `npm.cmd run start:server` e cliente `npm.cmd run preview:client` em terminais separados; Ctrl+C em ambos. Nunca matar todos os processos Node para liberar portas.

Reprodução completa das portas 3580–3589/5180, perfis, coleta de 15 min, 30 SDKs por 5 min e encerramento: [M06_OPERATIONS.md](M06_OPERATIONS.md). Para voltar ao normal, construir sem `VITE_NETWORK_TESTS=true`. Pacote local final mantém os padrões locais e laboratório desativado; manifesto SHA-256 acompanha o ZIP. Backup do checkpoint de 27/10 e pacote anterior preservados em artifacts/checkpoints. Sessões próprias fechadas, shutdown normal concluído e conferência do host sem listeners nas portas do laboratório/prévia; nenhum outro processo Node foi encerrado indiscriminadamente.

## Evidências, pendências e próximo passo

- [Resumo gráfico](metrics/m06/graphics-summary.json), [gráfico completo](metrics/m06/graphics-soak.json), [carga](metrics/m06/protocol-30-five-minutes.json), [resumo de protocolo](metrics/m06/protocol-summary.json), [comparação final](metrics/m06/response-final-20261028.json), [antes](metrics/m06/response-before.json). JSONs brutos e capturas de controles preservados em `docs/metrics/m06/`.
- [Início do ensaio](evidence/m06-soak-start.png), [fim](evidence/m06-soak-end.png), [aplicação final](evidence/m06-final-app.png). Fontes/decisões: [DECISIONS.md](DECISIONS.md). Checkpoint histórico: [M06_CHECKPOINT.md](M06_CHECKPOINT.md).
- **Pendente: manter W e retirar foco da janela real do Windows**, comprovando parada/ausência de retomada involuntária. A ferramenta de abas manteve `focused=true` e não produziu blur; Edge não estava disponível no conector. Foco no chat durante tecla mantida passou, mas não substitui esse caso. Não foram usados eventos sintéticos como prova do Windows.
- Não verificados: internet/entre máquinas, HTTPS/WSS/proxy/revogação de convidados, personagens finais/animados, estabilidade térmica/temperatura, RAM total/GPU e carga de 30 clientes com taxa efetiva instrumentada de 20 Hz. Nenhum desses resultados foi presumido.
- Próximo passo: fechar o teste manual de foco e acompanhar memória/taxa efetiva em novos ciclos antes de decidir a próxima etapa. Não avançar para arte, combate, progressão ou ativação externa por inferência.

---

# Histórico · Relatório consolidado M0.2–M0.5 local

**27/10/2026 — M0.2, M0.3 e M0.4 implementados e verificados. M0.5 preparado localmente, sem publicação/contratação.** A antiga pausa obrigatória foi substituída por autorização de continuação em AGENTS.md e documentação. Contexto atualizado em CTX preservado. Identidade Git não inventada; commit permanece pendente.

## Funcionalidades entregues

| Incremento | Resultado |
| --- | --- |
| M0.2 | WASD relativo à câmera; servidor autoritativo em passo fixo; diagonal normalizada; limites e colisão com blocos; suavização local/remota; validação de sequência/vetores/frequência; timeout de intenção e parada ao detectar queda/foco inadequado. |
| Ajuste solicitado pelo usuário | Câmera agora translada junto com o personagem, preservando giro/raio. No navegador: avanço de 4,75 unidades manteve raio/distância 18,00; depois do scroll, raio/distância ficaram em 15,80 enquanto o personagem avançava. Teste de regressão cobre o defeito original. Movimento/mira foram considerados adequados pelo usuário antes dessa correção; não presumir aprovação posterior do follow sem nova resposta. |
| M0.3 | Chat da sala como texto literal, limites de conteúdo/frequência; apelido provisório; reconexão curta do SDK mantendo ID/posição; expiração/nova entrada, erro de servidor indisponível/vaga indisponível e isolamento entre salas. |
| M0.4 | Diagnóstico alternável, FPS/frame time/CPU render/resolução/visitantes/RTT; relatório JSON de 30 s e salvamento; qualidade manual e automática conservadora; grupos de 10/20/30 SDKs; cena com até 30 figuras de teste, separadas de visitantes reais. |
| M0.5 local | Host/portas/origens/endpoint/prazos/chave configuráveis; bloqueio de origem no upgrade, CORS exato e chave fora do estado público; controles de frequência/payload; falha limpa de bind; modelo de proxy privado; instruções de HTTPS/WSS/acesso/revogação; geração de pacote local com hashes. Proxy/TLS/rede privada externa ainda não ativados. |

Sem combate, progressão, contas permanentes, persistência, arte final, editor ou engine genérica. Não houve dependência nova nesta continuação, ferramenta pesada ou serviço pago instalado.

## Testes executados e correções

- `npm.cmd run typecheck`: passou em cliente, servidor, contratos, testes e harness.
- `npm.cmd run build`: passou; cliente e servidor compilados executados localmente. Aviso de chunk principal próximo de 1,25 MB minificado / 312 kB gzip mantido, sem suprimir.
- `npm.cmd test` e passagem final pelo runner Node: **10 testes, 10 passaram**. Cobrem câmera por translação, diagonal/passo/limites/colisão, números inválidos/replay/frequência/timeout, presença com sockets reais, chat/HTML literal/limites/isolamento, reconexão sem duplicação/expiração, histerese/cooldown/percentis/recorte de amostra, configuração/chave/origem e shutdown com visitantes conectados e reservados.
- Testes de acesso rejeitaram chave ausente/incorreta e origem indevida; chave não apareceu no schema. Configuração recusa bind público, origem malformada, flag restrita ambígua e modo restrito incompleto.
- Navegador: duas sessões reais em desenvolvimento e produção; movimento observado na outra sessão, giro, scroll/follow, chat literal, reconexão automática com mesmo ID, saída/fechamento e erro sem servidor. Com foco no chat e tecla W, personagem permaneceu na mesma posição. Não foi automatizada uma troca de foco no meio de uma tecla ainda pressionada.
- `test:load`: três grupos passaram, incluindo recusa de `joinById` em sala cheia, movimento real e convergência de todos os snapshots. Repetido contra servidor compilado em outro processo local.
- Qualidade manual baixa verificada no browser: buffer **634×360**; UI permaneceu em CSS. Histerese/limites/cooldown testados com tempos sintéticos; ajuste automático não precisou reduzir a escala nas duas amostras gráficas finais.
- Em M0.3 foi corrigida comparação exata de número float sincronizado no teste. Em M0.4 foi corrigido o recorte da primeira/última janela de frame e repetida a coleta final. API obsoleta de reserva de vaga foi substituída pela propriedade atual.
- A última passagem de encerramento com visitantes revelou tentativa de reservar reconexão numa sala em descarte (`disposing`). Corrigido impedindo reserva durante shutdown e tratando rejeição concorrente. Teste novo confirmou fechamento com código 4001 de sessões ativas/reservadas, sem rejeição não tratada; reconexão normal também continuou passando. Esse ajuste afeta encerramento, não os intervalos das amostras gráficas já coletadas.
- `npm.cmd run package:local`: tipos/build e pacote local passaram. Conferência por leitura do ZIP validou **98 hashes SHA-256**, nenhum `.env` de execução e aproximadamente **1,28 MB** de arquivo. A primeira conferência detectou separadores Windows nos nomes internos do ZIP; o empacotador passou a forçar `/` e os 98 hashes foram conferidos novamente com sucesso. O manifesto é do conteúdo, sem incluir o próprio manifesto.
- Falha de bind testada com a porta 2567 ocupada: a segunda instância terminou com código 1 e erro claro, preservando a anterior. Ao final, checagem de listeners no host confirmou apenas o dev pré-existente em **2567/5173**; instâncias próprias de medição em **2568/5174** encerradas e viewport temporário do navegador restaurado.

Avisos do SDK em testes de rejeição/token expirado são provocados deliberadamente; as asserções passaram. Não se alterou firewall, antivírus, ExecutionPolicy, conta ou configuração global Git.

## Ambiente e método das métricas reais

Host confirmado via CIM: **i5-1235U, Intel UHD, Windows 11 Home Single Language build 26200**, RAM física reportada de **8.301.043.712 bytes**, compatível com 8 GB nominais. GPU compartilha essa RAM; não somar memória compartilhada como extra. Navegador integrado do Codex reportou **Chromium/Chrome 155**, WebGL 2 e **ANGLE Intel UHD/D3D11**, sem renderer de software identificado.

Build compilado de benchmark: `/assets/index-DysmwXf5.js`, cliente em 127.0.0.1:5174 e servidor compilado em 127.0.0.1:2568. Viewport 1628×1040, DPR 1; canvas medido **1265×718**, qualidade automática, escala 1 durante toda a amostra. Duas sessões na sala `2oirneTI9`, A `7G7MagaMP` e B `SR3wQhJKE`. Uma aba com foco foi medida; a outra não foi usada como prova de FPS em segundo plano.

O dev do usuário já estava rodando em 2567/5173 e foi preservado. Codex e processos comuns do sistema continuaram presentes; não é ensaio de máquina limpa. Não houve build/teste de carga em paralelo às amostras gráficas finais. O teste de servidor separado continua no mesmo notebook/loopback, não em outra máquina ou na internet.

FPS é derivado dos intervalos entre frames aceitos, não do valor nominal do monitor. CPU render não é tempo de GPU. P95 é percentil de intervalo entre frames, não média dos FPS. Heap é apenas snapshot aproximado do JavaScript fornecido pelo navegador, sem RAM total/processo/GPU. Os JSONs originais/registrados ficam em `docs/metrics/`; o baseline foi exportado diretamente pela UI e copiado para o projeto.

### Desenho no build compilado

| Cena | Duração útil / amostras | FPS médio | Frame médio / p95 / p99 | CPU render médio | JS heap usado |
| --- | --- | --- | --- | --- | --- |
| 2 visitantes reais, sem figuras extras | 29,981 s / 1798 | **59,97** | 16,67 / 17,00 / 17,20 ms | 0,33 ms | 13.331.027 bytes |
| 2 visitantes reais + 28 cápsulas estáticas locais | 29,982 s / 1797 | **59,94** | 16,68 / 18,40 / 21,60 ms | 0,80 ms | 13.512.399 bytes |

Ambas: janela de aproximadamente 30 s, dois intervalos excluídos pelos filtros, nenhum intervalo aceito acima de 50 ms. Último RTT da sala ao concluir: 1,70 ms e 0,70 ms, respectivamente. São amostras estáticas curtas de geometria provisória; **não comprovam 60 FPS com 30 personagens finais animados**, estabilidade térmica prolongada ou rede externa. Não interpretar diferença de heap entre amostras como perfil/pico de memória, pois GC e escopo do navegador variam.

### Protocolo real com movimento, sem renderização no harness

Cada grupo durou aproximadamente **10,4 s**; RTT foi medido por ping/pong da aplicação em múltiplas amostras. Todos convergiram para estados iguais e tiveram **zero timeouts de ping observados**.

| SDKs | RTT médio / p95, servidor+bots no mesmo processo | RTT médio / p95, servidor em outro processo local |
| --- | --- | --- |
| 10 | 1,43 / 4,17 ms | 0,64 / 1,53 ms |
| 20 | 1,23 / 2,60 ms | 1,09 / 3,70 ms |
| 30 | 1,66 / 3,27 ms | 0,90 / 2,47 ms |

As condições dos dois ensaios não foram isoladas para uma comparação causal: no segundo, duas abas do build continuavam abertas, uma com teste gráfico em qualidade baixa. Snapshot de RSS após 30 clientes: **93.446.144 bytes** no processo combinado; **114.442.240 bytes** no harness separado, que mede só os bots. Não são picos nem memória isolada do servidor. Event loop/CPU/heap/contagens completos nos JSONs de protocolo. Bots não comprovam FPS.

## Reproduzir, jogar e encerrar

```powershell
Set-Location C:\Users\vaniv\DAN\IseAdv
npm.cmd ci
npm.cmd run dev
```

Abrir `http://127.0.0.1:5173` em duas janelas. Entrar, clicar na cena, usar WASD/mouse/scroll, contornar blocos, conversar e testar reconexão. **Ctrl+C no terminal raiz** encerra ambos, com **S** no prompt de lote. Se a instância existente do usuário ainda estiver ativa, basta abrir o endereço; não iniciar outra na mesma porta.

Para reproduzir exatamente as portas de benchmark, preservando um dev já aberto:

```powershell
# Build, na raiz
$env:VITE_SERVER_URL='http://127.0.0.1:2568'
npm.cmd run build
Remove-Item Env:VITE_SERVER_URL
# Terminal do servidor
$env:PORT='2568'
$env:ALLOWED_ORIGINS='http://127.0.0.1:5174'
npm.cmd run start:server
# Outro terminal, na raiz
$env:VITE_CLIENT_PORT='5174'
npm.cmd run preview:client
```

Abrir 5174 em duas sessões. Na aba ativa, Diagnóstico → Medir 30 s, mantendo foco/visibilidade. Repetir com 30 figuras. O tamanho real do canvas deve ser registrado; não presumir 1280×720 pela opção selecionada. O pacote final usa os padrões locais 2567/5173, reconstruídos sem o override de benchmark. Encerrar as instâncias de medição com Ctrl+C nos respectivos terminais; variáveis desses terminais desaparecem ao fechá-los.

Comandos completos, testes e variáveis: [README](../README.md), [operação/M0.5](LOCAL_OPERATIONS.md). Decisões e fontes: [DECISIONS](DECISIONS.md).

## Evidências e pendências

- [Movimento remoto](evidence/m02-movement-remote.png), [chat/reconexão](evidence/m03-chat-reconnected.png), [follow da câmera](evidence/m04-camera-follow.png), [scroll/follow](evidence/m04-camera-scroll-follow.png), [30 figuras no build final](evidence/m04-thirty-figures-final.png).
- [Baseline gráfico](metrics/graphics-baseline.json), [30 figuras](metrics/graphics-30-figures.json), [protocolo combinado](metrics/protocol-load.json), [protocolo separado](metrics/protocol-load-separated.json), [ambiente](metrics/environment.json).
- Não executados: rede entre máquinas, convidados pela internet, HTTPS/WSS/proxy/revogação reais, jogo prolongado/temperatura, custo de personagens finais/animados, memória total/pico de sistema/GPU/servidor isolado, navegador sem WebGL 2 ou novas plataformas.
- Previsão/reconciliação local ainda não implementadas; loopback usa suavização do estado canônico. Avaliar resposta em rede real antes de decidir acrescentar previsão.
- M0.5 externo não concluído: roteiro e template existem, mas Tailscale/Caddy não foram instalados/ativados e a elegibilidade de preço/contas não foi confirmada. Proposta gratuita condicional e alternativa de custo constam em LOCAL_OPERATIONS.md. Nenhum gasto ou publicação autorizado/realizado.
- Sem promessa de progresso salvo. Apelidos podem repetir, chat é efêmero e recarregar/fechar página cria novo acesso. Não há moderação de jogo público nesta etapa técnica.
- Git: arquivos locais preservados; identidade de autor ausente na entrega anterior continua tratada como pendência, sem nome/email inventado. Não houve push/remoto.

Próximo trabalho requer nova direção do usuário: avaliar a câmera corrigida, investigar a resposta em rede real e, se aprovado separadamente, ativar e validar a rota restrita de convidados. Não avançar para combate, progressão, arte final ou novos sistemas por inferência.
