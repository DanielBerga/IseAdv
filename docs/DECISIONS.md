# M3 — autoria visual da aventura (Jardim do Eco), 02/11/2026

Autorização M3 recebida em 02/11/2026 após auditoria de adoção comprovada (`docs/ADOPTION_REPORT.md`). Identidade Git local configurada conforme instrução explícita do usuário (`DanBerga <danbergalima@gmail.com>`) e checkpoint pré-M3 gravado em `artifacts/checkpoints/m3-2026-11-02-before.zip`.

Decisão arquitetural M3.0 (extensão do adaptador existente vs. novo módulo):
- **Estender o adaptador existente (`scripts/world-edit.ts`, `scripts/world-workspace.ts`, `scripts/world-cli.ts`) e o contrato compartilhado (`packages/shared/src/content.ts`)** em vez de duplicar módulos:
  1. **Seleção explícita de região (`technical` | `adventure`)**: `WorldWorkspace` aceita `region: 'technical' | 'adventure'` (padrão `'technical'` nos scripts CLI para preservar compatibilidade com M2; explícito no painel Windows e no `ops/operator.mjs`). Cada região gera sua cena derivada própria no mesmo projeto do Editor (`pilots/editor-m13/project/assets/technical.scene` e `pilots/editor-m13/project/assets/adventure.scene`), mantendo `example.scene` intacta e isolando `active.json`, `last-applied.json`, `conflicts/` e `transactions/` por região (`pilots/world-edit/` para `technical` e `pilots/world-edit/regions/adventure/` para `adventure`), impedindo que preparar, aplicar ou reverter uma região afete a outra.
  2. **Geometria real dos 9 GLBs noturnos em `adventure.scene` + guias não exportadas**: o gerador de cena lê diretamente os primitivos binários e materiais dos 9 GLBs (`house`, `arch`, `tree`, `rock`, `relic`, `beacon`, `sentinel`, `banner`, `paving`) para criar malhas filhas multi-primitivas fiéis no Editor 5.5.3 (compatíveis com `File -> Save CTRL+S` sem diffs em round-trip neutro), sob raízes estáveis `isekai:<id>`. Áreas lógicas e colisores vinculados aparecem como nós filhos auxiliares (`guia:colisor:<id>`, `guia:interacao:<id>`, `guia:alcance:sentinel`, `guia:retorno-seguro:hub`) congelados para edição direta e descartados na extração para JSON.
  3. **Vínculo explícito entre objetos visuais de obstáculo e colisores AABB (`colliders?: string[]` em `VisualObject` `kind: 'asset'`)**: `house-0..3` vinculam `house-body-0..3` e `trail-arch` vincula `arch-left` e `arch-right` mantendo seus deslocamentos relativos (`dx = -4,5` e `dx = +4,5` para as colunas do arco, preservando o vão central livre). Objetos com colisores AABB vinculados aceitam translação em X/Z (deslocando todos os colisores vinculados pelo mesmo `deltaX`/`deltaZ`) e recusam rotação/escala ou `Position Y != 0` com mensagem clara indicando objeto, regra e correção.
  4. **Sincronia visual + lógica das entidades interativas (`hub`, `discovery`, `sentinel`)**: `regionRules` já deriva `adventure.{hub,discovery,sentinel}` das posições de `prototype.{hubId,discoveryId,sentinelId}` em `presentation.objects`. O validador compartilhado (`parseRegionContent`) passa a validar também que o destino seguro de retorno do farol (`x = hub.x, z = hub.z - 3`, usado por `AdventureSession` ao zerar vida no desafio) permanece dentro dos limites úteis da região e fora de todos os colisores.

---

# M2 — autoria visual aprovada e transações repetíveis

29/10/2026. Aprovação humana adota Babylon.js Editor para autoria visual. JSON permanece fonte única. A integração gera uma cena derivada no projeto existente, sem importar runtime/template/scripts. Mapa de IDs determinístico, wrappers de base para caixas e conversão conhecida do GLB removem a sincronização manual. Objetos suportados são definidos pela fonte inteira, não pelos dois nomes do piloto.

Preparação exige todos os processos do Editor fechados; saves não aplicados são preservados, conflitos dos dois lados exigem escolha explícita e cópias são guardadas antes da regeneração. Apply lê somente o salvamento estável e valida proposta/GLBs antes de escrever; recibo/journal, staging, hash, reexecução e reversão protegida. Salvamento só da vista pode ser aceito como no-op sem mudar JSON. Ferramentas de autoria importam o validador TypeScript diretamente, dispensando dist prévio; runtime continua compilado.

Composição M2 adota comandos estreitos de adicionar/duplicar/remover com IDs automáticos e pares consistentes. Duplicação/remoção visual arbitrária não é suportada; desenvolver plugin extenso extrapolaria o marco. Reinício manual dos terminais do dev é limite explícito; nenhum gerenciamento de PIDs preexistentes. Materiais/configuração da cena não são importados pelo jogo.

Validação real: três ciclos com Editor 5.5.2/5.5.3, duas sessões compiladas e colisão de objeto adicionado. O gerador foi corrigido a partir do primeiro save real (parentId repetido e caminho de geometria), sem relaxar o congelamento de campos. Cena original M1.3 preservada por hash de árvore. Atualizador próprio mudou a versão durante a reabertura; versão/assinatura foram conferidas e a limitação registrada. Encerrar em M2 para avaliar a rotina; foco Windows e memória prolongada não foram inferidos da aprovação do Editor.

---

# Decisões técnicas · M0–M1 local

## Avaliacao-01 — filho da decoração confirmado, 28/10/2026

Após a rejeição padrão, o usuário confirmou que editou o filho ciano test-cube-base-pivot. Não se renomeou/restaurou box, piso ou céu do projeto do usuário. Foi acrescentado um caminho explícito --decoration-child que aceita somente posição/escala desse único filho, com wrapper intacto e parent/identidade/rotação/pivô/geometria congelados. Compõe TRS sem shear e propõe apenas marker-a.transform; o validador padrão continua recusando a cena e não virou importador genérico.

A pose serializada basePoseMatrix foi mantida como metadado auxiliar, não aplicada como nova matriz de mundo. Teste com GLB real prova equivalência dos 24 vértices mundiais (erro <1e-5 m), preservando a conversão do loader. Resultado x=40,30127/z=-28 fica fora da região; não houve clamp/reposicionamento automático. Campo visual aceita posição finita fora do piso; física/colisores não foram alterados.

Hash da entrada/proposta e da fonte protege aplicação/reversão; repetição foi no-op. Dois testes novos e suíte completa 28/28 passaram, além de tipos/build e duas sessões reais com assets carregados. Código e comandos em EDITOR_PILOT.md; nova avaliação de conforto/posicionamento continua humana. Nenhuma migração de runtime, importação integral de scripts/cenas ou publicação.


## M1.3 — piloto real e adaptador restrito, 28/10/2026

A exceção específica permite Editor oficial por usuário e dependências de piloto isolado. Instalado 5.5.2 com SHA-512/Authenticode válidos. Template Vanilla/Babylon 9.27.1 e lock próprios, sem mudar Babylon 9.32.0/Vite do jogo. Usuário resolveu abertura/arrastar GLB; propriedades, salvar e fechar/reabrir foram operados pelo agente e confirmados em disco/UI. Não presumir aprovação humana do conforto.

Arquivos reais inspecionados antes do adaptador: cena em diretório, envelopes de mesh, geometria binária; wrapper externo do GLB guarda conversão em basePoseMatrix. Associação por nomes explícitos isekai:block-east/isekai:marker-a. Cem unidades do piloto por metro. Vínculo do script da caixa removido; conversão/filho/GLB original preservados. O adaptador extrai somente transformações do recorte, recusa parent/rotação/escala/matrizes incompatíveis e conserva geometria/conversão congeladas. Não é importador genérico nem nova fonte.

Fonte JSON recebeu só centro/largura do bloco e posição/yaw da decoração. Proposta/diff, validador completo e hash bruto protegem aplicação/reversão; repetição vira no-op. LF fixado nos JSONs com hash para checkout Windows reproduzível. Nova preparação exige correspondência com JSON atual e grava sessão exclusiva; não há sincronização contínua. Snapshot antigo não sobrescreve edição posterior: conflito comprovado em arquivo descartável. Demonstração permanece aplicada; reversão protegida documentada.

Tipos/build e 26 testes passaram; duas sessões reais verificaram aparência/colisão/presença, revisão antiga recusada. Memória pontual do Editor e tempos de observação/save registrados com escopo; Editor fechado antes da prova gráfica. Sem novos benchmarks amplos. **Propor adaptar o Editor ao fluxo estreito; adoção definitiva aguarda avaliação humana.** Foco real Windows e memória em ciclos continuam pendentes. Detalhes e comandos em [EDITOR_PILOT.md](EDITOR_PILOT.md). O registro M1 abaixo é histórico anterior ao piloto.


## M1 — fluxo de conteúdo, 28/10/2026

Escopo veio do prompt anexado e foi preservado em CTX. O código de movimento/colisão/replay não foi refeito; mantiveram-se contratos básicos e testes. Acrescentou-se formato de autoria estreito e compilação validada, sem editor/engine genérica. Fonte única em `content/regions/technical.json`; derivado ignorado pelo Git, gerado antes de dev/test/tipos/build e consumido pelos dois lados. Hash SHA-256 canônico detecta cliente com regras antigas; não é autenticação. Apresentação não chega às regras do servidor. Visual dos blocos referencia AABB canônica, recusando transformações concorrentes/rotação.

Convenções: metros, Y para cima, Babylon canhoto, física XZ e piso Y=0; colisor com base no chão, assets com pivô na base e wrapper de posição/yaw/escala positiva, preservando a conversão glTF sob ele. Paths locais e glTF 2 sem extensões/câmeras/animação/skin neste recorte, recursos auxiliares locais; tipos/arquivos inválidos recusados com contexto. Não se aceitam cenas `.babylon` completas nem scripts de editor como configuração do jogo.

Usado `LoadAssetContainerAsync` e `instantiateModelsToScene` oficiais de 9.32.0, materiais compartilhados. Cache por caminho só enquanto em uso; último lease descarta container/recursos exclusivos. BRDF PBR é cache da cena e só termina com ela. Observables do Babylon removem de forma agendada; coleta espera o ciclo seguinte. Testes inicialmente detectaram essa diferença de ownership e foram ajustados para medir a referência aquecida, com prova adicional de descarte da cena. Não se enfraqueceu a verificação de recursos exclusivos.

Foi demonstrada alteração de mapa/asset apenas no JSON, com duas sessões compiladas, rejeição de cliente antigo e colisão na posição nova. GLB indisponível não interrompeu a sala e retry recuperou as instâncias. Dez ciclos retornaram a contagens constantes; heap disponível foi registrado com escopo e sem declarar vazamento/ausência dele. Suite passou 22/22. Não se repetiu benchmark amplo sem nova razão. Dependência nova: loader Babylon 9.32.0 (e interface transitiva), lockfile exato; npm relatou zero vulnerabilidades. Não se liberaram scripts de instalação opcionais bloqueados.

**Decisão de edição visual:** não adotar exportação integral do Babylon.js Editor no runtime atual. Não foi localizado Editor utilizável e não se instalou aplicativo/CLI/template pesado. Avaliação documental mostra `.bjseditor`/`.scene` como autoria, exportação `.babylon`/assets/scripts em `public/scene`, gizmos e importação GLB. Isso não equivale ao nosso schema. Próxima decisão humana: piloto isolado com uma única operação mover/salvar objeto para obter saída real e avaliar adaptador estreito por ID, com fonte única escolhida explicitamente. Até lá, JSON + assets locais é o fluxo validado; sem composição visual de mapas prometida.

Fontes oficiais e procedimento completo em [CONTENT_PIPELINE.md](CONTENT_PIPELINE.md), incluindo [AssetContainer](https://doc.babylonjs.com/features/featuresDeepDive/importers/assetContainers), [composição Editor](https://editor.babylonjs.com/documentation/basics/composing-scene), [projeto Editor](https://editor.babylonjs.com/documentation/basics/creating-project) e [CLI/exportação](https://editor.babylonjs.com/documentation/deploying/babylonjs-editor-cli). APIs também conferidas no código/tipos instalados. Foco real Windows foi novamente oferecido ao usuário e permanece sem comprovação humana; pendência de RSS preservada.

---

## Retomada M0.6 em 28/10/2026

O usuário encerrou a pausa com “CONTINUAR”. Ensaios reais concluídos: gráfico de 905,41 s com movimento e câmera, seguido separadamente de 30 SDKs por 300,42 s. Comparação visual repetida nos seis perfis após a correção final; dados e limites em STATUS e `docs/metrics/m06/`. Avaliação subjetiva anterior do usuário (“Controle adequado”) foi preservada, sem estendê-la a rede externa ou arte final.

A revisão encontrou uma falha de convergência fora da sequência normal: 20 comandos em rajada enchiam a fila; 14 descartados permaneciam previstos mesmo após parar. Regressão reproduziu a falha. `lastSeq` agora é a maior sequência com resultado resolvido (aplicada **ou rejeitada**). Rejeições não saltam passos aceitos pendentes: o servidor só confirma a maior recebida ao esvaziar a fila, ou imediatamente se não há passo aceito pendente. Números inválidos/replays não avançam sequência, frequência/velocidade continuam limitadas, e nenhuma posição/dt do cliente é aceita. O cliente restaura a canônica e repete só sequências ainda não resolvidas; não precisa adivinhar o que o servidor descartou. Suíte final: 17/17 passaram, incluindo o caso novo, timeout, excesso e colisão/reconexão com jitter. Ajustou-se o teste antigo para aguardar o ACK ao esvaziar a fila, em vez de supor uma espera fixa de 200 ms.

O patch de rejeição foi feito depois da coleta gráfica. O bundle do cliente usado nela permaneceu **idêntico**, `/assets/index-CTYBfmz9.js`; a alteração funcional foi no resultado de comandos rejeitados no servidor. Testes, carga de cinco minutos e repetição visual final foram executados com a correção. Não se atribui à amostra gráfica uma versão que não estava rodando.

Laboratório espera sinal de servidor pronto e limpa filho/relays próprios em falha parcial de bind. Verificação manteve uma porta propositalmente ocupada e confirmou que as outras portas criadas fecharam. Upload interrompido ao coletor é tratado; teste confirmou resposta 200 de status após aborto. Coletor continua apenas em loopback. Capturas têm timestamp para preservar anteriores. Painel mostra resumo, deixando snapshots completos no JSON para evitar crescimento desnecessário de layout.

Não houve build/suíte/bots durante a fase gráfica. Carga solicitou timers de 50 ms, mas a taxa efetiva de envio não foi instrumentada; atualizações de movimento observadas não são prova de 30×20 Hz sustentados. Memória foi separada por processo e fase. O RSS subiu sob carga, enquanto heap/external oscilaram; em 185,3 s de idle posterior, RSS ficou praticamente estável (99,217→99,238 MB decimais), external/buffers estáveis. Isso pede acompanhamento em ciclos mais longos e não sustenta uma alegação de vazamento ou de ausência de vazamentos. Nenhum GC forçado ou plano de energia alterado.

Foco no chat durante tecla mantida foi comprovado por keydown → limpeza/zero antes de soltar. Trocar abas pela ferramenta não produziu blur/foco falso; Edge não está disponível no conector de navegador. **Perda de foco da janela real do Windows com tecla mantida permanece pendência manual**, sem substituição por eventos sintéticos ou alegação de aprovação. Isso limita a validação, não autoriza esconder o teste não executado.

Fontes oficiais de netcode/Node já consultadas na implementação de 27/10, listadas abaixo, mantidas junto às versões fixadas no lockfile. Não se fez atualização de dependências por conveniência nesta retomada. M0.5 externo segue sem ativação e não foi expandido o escopo do RPG.

---

## Histórico M0.6 — checkpoint pausado em 27/10/2026

O usuário solicitou pausa até enviar “CONTINUAR”; estado e pendências em [M06_CHECKPOINT.md](M06_CHECKPOINT.md). M0.6 não está encerrado. Os parágrafos M0.2 abaixo descrevem a versão histórica sem previsão, substituída parcialmente nesta continuação.

Simulação escolhida: relay de bytes TCP em loopback, filas ordenadas com atraso por sentido e jitter semeado. Atinge todo o protocolo real, sem mexer na rede global. Não simula perda TCP por descartar mensagens da aplicação. RTT observado inclui atraso adicional e agendamento local. Semente não torna chunks/timers do Windows idênticos entre execuções. Fontes: [Node net](https://nodejs.org/api/net.html) e testes de eco/Colyseus locais.

Resposta visual medida antes: 233,5 ms no perfil 100 ms e 290,8 ms no de 150 ms. Isso justificou previsão apenas do visitante local. Depois: 48,1 e 23,5 ms nesses perfis, com convergência após parar. Uma sequência por perfil, sem alegação estatística ou meta de jogabilidade universal. Usuário avaliou o controle como adequado.

Mantido o contrato pequeno `{seq,x,z}` e transporte `room.send` existente. Consumir um comando por passo fixo, ACK somente ao consumir, restaurar posição recebida e repetir pendentes permite replay da mesma lógica compartilhada de colisão. Fila do servidor limitada a seis, história do cliente a 64; sem dt/posição comandados pelo cliente. Comando expirado é consumido/rejeitado sem movimento. Sem comando novo, não repetir intenção anterior. Mudança deliberada de semântica em relação a M0.2, coberta pelos testes. Não se introduziu engine, rollback de mundo, combate ou compensação de lag de acertos.

Documentação oficial atual consultada: [entrada/passo fixo](https://docs.colyseus.io/netcode/server-input), [previsão/reconciliação](https://docs.colyseus.io/netcode/client-prediction) e [reconexão](https://docs.colyseus.io/room/reconnection). Colyseus 0.18 também oferece primitivas integradas de netcode; optou-se por preservar o contrato do protótipo e limitar a alteração ao personagem local, sem migrar todos os testes/harness para outro protocolo nesta medição. Essas páginas orientam a distinção entre recebimento, consumo e replay; comportamento concreto validado pelos testes do projeto.

Laboratório é opt-in no build e usa portas próprias; servidor compilado em processo filho permite medir RSS separado do harness. Comparações curtas concluídas não substituem coleta gráfica prolongada nem 30 SDKs por cinco minutos; ambos pendentes na pausa. Memória de JS/RSS/GPU não será somada como se fosse uma única métrica. Instrumentação original de RTT continha recíproco genérico `fps`; esse campo não é FPS e foi removido do código atual, preservando JSONs originais.

---

Atualização: 27/10/2026. O usuário autorizou M0.2–M0.4 em sequência e preparação local de M0.5. `AGENTS.md`, README e STATUS substituem a pausa antiga. Os documentos atualizados pelo usuário em CTX foram lidos e preservados; nenhuma conta/identidade Git foi inventada.

## Dependências e fronteiras

Continuam npm workspaces e versões fixadas no lockfile: Node usado 24.19.0, npm 12.2.0, TypeScript 7.0.2, Babylon.js 9.32.0, Vite 8.3.5, Colyseus core 0.18.23, ws-transport 0.18.4, SDK 0.18.8, Schema 5.0.42, tsx 4.23.15, concurrently 10.0.6 e tipos Node 24.19.2. Nenhuma dependência adicional foi necessária nesta continuação. A instalação pelo lockfile já havia sido validada em M0.1; tipos/build/testes foram repetidos com a implementação atual.

Cliente não importa servidor, DOM não chega ao servidor e contratos públicos não levam credenciais. Região JSON única contém tamanho, posições iniciais e obstáculos, lida pelos dois lados. Não há engine genérica, plugins internos, editor próprio, banco ou serviço contratado.

## M0.2: movimento e câmera

Intenções são `{seq,x,z}` em até 20 envios/s normais enquanto se move. Zero é enviado ao parar/perder foco; idle não envia heartbeats desnecessários. Servidor valida números finitos, componentes, sequência estritamente crescente e frequência (40 aceitas/s); nunca usa posição/dt enviados pelo cliente. Intenção vence em 300 ms por padrão e é retirada imediatamente quando a queda é detectada.

Simulação de 20 Hz em passos fixos de 50 ms, independente do FPS. Acumulador aceita no máximo 250 ms de recuperação por callback para não entrar em espiral após travamento; sob sobrecarga prolongada pode haver desaceleração, não avanço de tempo comandado pelo cliente. Patch de estado também em 50 ms. Diagonal normalizada, velocidade provisória 5 unidades/s, corpo com raio 0,38, colisão círculo/AABB e limites da região. Subpassos evitam atravessar os blocos; eixos separados permitem deslizamento. Não há colisão entre visitantes.

Cliente mantém alvo canônico e aproxima visualmente: constante de 45 ms no local e 80 ms nos remotos, usando tempo de frame limitado para apresentação. **Não há previsão/reconciliação local nesta versão**. Essa escolha foi suficiente para o teste em loopback e para a avaliação inicial do usuário; redes mais lentas podem exigir a próxima investigação. Apresentação não altera posição do servidor.

WASD é relativo à projeção horizontal da câmera, sem teclas da própria câmera competindo. Campo, botão, perda de foco e aba oculta suspendem movimento e limpam teclas. O usuário considerou movimento/mira adequados, mas identificou câmera fixa no espaço. Corrigido usando `ArcRotateCamera.setTarget(..., false, true, true)`: translada a órbita sem reconstruir alpha/beta/radius a partir da posição antiga. Teste de regressão mede translação/distância; navegador confirmou deslocamento de 4,75 unidades com raio/distância mantidos em 18. O scroll continua controlando o raio.

## M0.3: comunicação e sessão

Chat de sala usa mensagens efêmeras: até 240 caracteres, quatro tentativas por cinco segundos; entradas inválidas também consomem cota. Avisos limitados para não amplificar spam. Autor/nome/horário/ID pertencem ao servidor. Cliente renderiza exclusivamente com `textContent`, limita histórico local a 40 itens e não interpreta HTML. Novos visitantes não recebem histórico anterior; não há persistência/moderação/denúncia ou canais globais nesta etapa técnica.

Reconexão usa o fluxo atual Colyseus 0.18: `onDrop` marca desconectado, limpa intenção e chama `allowReconnection`; `onReconnect` restaura o mesmo ID sem reativar movimento antigo; `onLeave` remove após saída consentida ou expiração. Janela padrão de 8 s configurável. SDK tenta recuperar em memória; UI bloqueia envio durante interrupção, informa recuperação ou expiração e oferece nova entrada. Recarregar/fechar página é saída consentida; não se salva token em armazenamento. Queda de rede física só para imediatamente após ser detectada; antes disso o timeout de intenção limita avanço.

Shutdown marca a sala antes de desconectar com `SERVER_SHUTDOWN`, impedindo reservar reconexão enquanto ela é descartada. Rejeição concorrente de `allowReconnection` é consumida; cleanup de visitante continua no ciclo do framework. Regressão inclui um visitante conectado e outro com vaga reservada, detectando rejeições assíncronas não tratadas.

Campo de sala específica usa `joinById` e trata vaga indisponível. Sem ID, `joinOrCreate` permite cópias. A sala técnica admite 30 visitantes para os testes, sem prometer capacidade do RPG final. Slots são reutilizados e a sala vazia é descartada. Apelidos não são identidade de conta.

## M0.4: renderização e métrica

WebGL 2 obrigatório, capsulas de baixa tesselação, um plano, dois blocos, materiais reaproveitados, luz hemisférica, sem sombras/efeitos/texturas externas. UI em CSS e buffer gráfico separado, sem amplificação por DPR. Tetos 1280×720, 960×540 e 640×360; valores reais dependem do aspecto/tamanho do canvas e aparecem no painel. `ResizeObserver` observa contêiner e agenda resize no próximo frame.

Qualidade automática: duas janelas acima de 22 ms reduzem escala em 0,15; oito abaixo de 15 ms recuperam 0,1; escala 0,5–1, cooldown 5 s para reduzir e 10 s para recuperar. Histerese/cooldown/limites testados com tempos sintéticos. Não forçar carga artificial para induzir queda no notebook; os ensaios reais registram se houve ajuste, sem declarar uma redução não observada.

FPS é 1000 dividido pela média dos intervalos entre frames, com percentis e contagem acima de 50 ms. CPU de render mede somente o trecho da aplicação em torno da atualização/apresentação de `scene.render`, não tempo de GPU. Amostra de 30 s aceita apenas intervalos inteiramente dentro da janela e com página visível/com foco; abas ocultas não viram prova de FPS. Relatório JSON inclui duração ativa, excluídos, buffer, viewport, DPR, navegador, renderer, build, figuras e RTT. Memória só quando `performance.memory` existe: JS heap aproximado, não GPU/processo/RAM total.

RTT de sala usa ping/pong com nonce, relógio `performance.now` no cliente e eco do servidor; painel/relatório gráfico mostram a última amostra. Teste de carga calcula distribuição com múltiplas amostras. Não dividir RTT por dois e chamar de latência medida de uma via.

Figuras extras do diagnóstico são cápsulas locais explicitamente rotuladas, apenas para carga de desenho. Não alteram mapa de visitantes e não simulam multiplayer. Teste de protocolo abre SDKs reais com intenção/estado/RTT e compara snapshots finais, sem renderização. A medição padrão de memória/CPU do harness combina servidor e bots; em modo separado mede apenas os bots. Processo separado no mesmo host não representa outra máquina/rede. Dados concretos ficam em `docs/metrics/` e no STATUS.

## M0.5: preparação, sem ativação externa

Configuração separa host/portas/origens/endpoint/prazos/chave. Node aceita apenas bind de loopback; futura entrada passa por proxy TLS/rede privada. CORS por origem exata para matchmaking, rejeição de origem antes do upgrade WebSocket e chave opcional validada com comparação constante no servidor. Modo restrito exige origem HTTPS e chave longa. CORS não é autenticação. Chave não entra no schema, bundle, URL ou logs; campo de senha fica só na memória da página.

Limites de payload, frequência total, chat, intenção, upgrades e reserva inicial reduzem abusos básicos. Não são proteção suficiente para um serviço público. HTTP de matchmaking também precisa ficar atrás do controle de acesso do proxy, pois ele pode reservar/criar salas antes do handshake autenticado. Template Caddy exige Basic Auth global inclusive assets, matchmaking e WebSocket; não misturar conta permanente do jogo com essa credencial temporária.

Rota proposta: Tailscale Serve restrito à tailnet com grants explícitos, HTTPS/WSS, Caddy 127.0.0.1:8080 e Node 127.0.0.1:2567. Proposta de custo/condições e passos de validação/revogação em `LOCAL_OPERATIONS.md`. Não houve instalação, login, DNS, túnel, firewall, gasto ou publicação. Configuração Caddy/TLS/política real ainda não executada; validar antes de qualquer convidado externo.

Pacote local usa ZIP nativo do .NET, fontes/builds/lockfile, checksums e exemplos sem segredos. Não inclui node_modules, .env de execução nem .git. Não altera ExecutionPolicy. Falha de bind no Node termina a instância nova com código 1 sem pendurar o watcher ou matar outro servidor.

A conferência do ZIP identificou separadores de diretório dependentes do Windows PowerShell/.NET legado. O empacotador cria entradas com `/` explicitamente; a verificação leu cada arquivo comprimido e comparou os hashes do manifesto, além de rejeitar arquivos de ambiente de execução.

## Fontes oficiais

- [Colyseus rooms](https://docs.colyseus.io/room), [lifecycle](https://docs.colyseus.io/room/lifecycle), [reconexão](https://docs.colyseus.io/room/reconnection), [SDK](https://docs.colyseus.io/sdk), [transporte WS](https://docs.colyseus.io/server/transport/ws).
- [Babylon.js npm](https://doc.babylonjs.com/setup/frameworkPackages/npmSupport/), [especificações](https://www.babylonjs.com/specifications/). Assinatura e comportamento de `setTarget` também conferidos no código/tipos da versão 9.32.0 instalada.
- [Vite](https://vite.dev/guide/) e [Node releases](https://nodejs.org/en/about/previous-releases).
- [Tailscale preços](https://tailscale.com/pricing), [Serve](https://tailscale.com/docs/features/tailscale-serve), [Caddy Basic Auth](https://caddyserver.com/docs/caddyfile/directives/basic_auth), [reverse proxy](https://caddyserver.com/docs/caddyfile/directives/reverse_proxy).

Direção D continua contexto futuro; os pixels não foram disponibilizados/inspecionados nesta implementação. As cápsulas não representam raça, anatomia ou arte definitiva.

## Missão noturna — 30/10/2026

Autorização humana direta substituiu pausas M2 e autorizou conteúdo/arte/combate experimentais locais. Decisões permanentes preservadas. Jardim do Eco usa JSON v2 separado; tipos de sala fixos no servidor, hash das regras inclui interações/tuning. Poder/progresso/desafio por visitante em memória, sem contas/PvP/economia. Dash usa mesma intenção/seq/predição/ACK e colisão varrida, sem invulnerabilidade. Números centralizados em prototype.tuning, não aprovados como balanceamento final.

Painel nativo leve usa csc já instalado e supervisor Node de ações fixas, portas próprias2577/5190, healthcheck e encerramento IPC/EOF; nenhum shell genérico ou encerramento amplo. GUI sem inspeção por permissão indisponível; Jogar Local.cmd fornece alternativa validada de início/encerramento pelo mesmo supervisor. Fonte técnica preservada por hash. Fontes originais/procedência: ASSETS_NIGHT.md; decisões detalhadas: NIGHT_DECISIONS.md. Referência D foi inspecionada nesta missão, substituindo apenas a observação histórica de indisponibilidade dos pixels.

Retomada após mudança de rede não reverteu arquivos do usuário; checkpoint anterior comparado sem divergência. Testes45/45/tipos/build/150ms passaram, memória coletada analisada e ciclos completos reais documentados. Não inferir aprovação de sensação/arte, duração humana ou foco físico. Pacote final local com manifesto, sem publicação/gastos/identidade Git inventada.
