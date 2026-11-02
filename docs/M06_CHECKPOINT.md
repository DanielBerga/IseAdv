# Checkpoint histórico M0.6 — retomado em 28/10/2026

**A pausa abaixo foi encerrada pelo “CONTINUAR” do usuário em 28/10/2026.** Manter este registro como histórico; o estado corrente está em STATUS.md. O backup do checkpoint original permanece preservado.

27/10/2026, 17:01 BRT (20:01 UTC). **Retomar somente quando o usuário enviar “CONTINUAR”.** O usuário vai mudar de rede/local. Não iniciar testes, desenvolvimento, monitoramento ou acesso externo durante a pausa.

## Escopo e estado preservado

Executar o prompt de `CTX/ISEKAI_ADVENTURES_M06_Rede_e_Estabilidade.md`. AGENTS e CTX base/etapa foram lidos. M0.1–M0.4 continuam entregues; M0.5 continua somente preparado. **M0.6 está parcial**, sem alegação de estabilidade prolongada. O relatório anterior permanece abaixo da atualização em STATUS.

Não houve instalação de dependências/ferramentas, gasto, publicação, Tailscale/Caddy, alteração de firewall, energia ou configuração global. Mantidas alterações pré-existentes do usuário nos dois documentos CTX, inclusive a diferença entre index e árvore de trabalho. Não usar reset/checkout/clean para retomar. Não inventar autor Git: o repositório ainda não tem commit e a identidade estava ausente. Este checkpoint é de arquivos locais, não commit/push.

## Implementado nesta continuação

- `scripts/lab/latency-relay.ts`: relay TCP em loopback, atraso nos **dois sentidos para todo o fluxo real** (HTTP/handshake, WebSocket, comandos, patches, chat e ping/pong). Perfis adicionais de RTT 0/50/100/150/250 ms e 150 ms com jitter de ±15 ms por sentido, semente 6006. Filas preservam bytes/ordem e aplicam backpressure. Não é internet nem simulação fiel de perda, retransmissão ou congestionamento TCP. A semente repete a sequência pseudoaleatória; fronteiras de chunks e agendamento do Windows ainda variam.
- `scripts/m06-lab.ts`: servidor **compilado em processo separado**, portas 3580–3585 de relay, servidor 3588, coletor 3589. Só loopback. Coletor aceita gravações JSON com nome limitado e origem local 5180. `/stop` encerra apenas o laboratório criado pelo script. Amostras privadas de memória do servidor via IPC, sem endpoint de memória no servidor do jogo.
- Cliente: laboratório oculto por padrão, habilitado apenas com `VITE_NETWORK_TESTS=true` no build. Comparação de seis perfis, coleta de frames/RTT/desvio, capturas de controles e ensaio gráfico de 15 minutos com intenção real/câmera orbitando. Coletor salva em `docs/metrics/m06/`, sem esperar download do navegador.
- Após medir atraso perceptível, previsão exclusiva do visitante local em `apps/client/src/prediction.ts`. Usa **a mesma função compartilhada de movimento/colisão**. Histórias limitadas a 64 comandos; ao exceder, suspende previsão até recuperar confirmação, sem extrapolação ilimitada. Reconciliação restaura posição recebida e repete apenas comandos pendentes. Remotos continuam suavizados.
- Servidor agora consome **no máximo um comando de 50 ms por visitante por passo**, fila máxima de seis, sem confiar em dt/posição do cliente. `lastSeq` passou de confirmação no recebimento para confirmação de consumo do comando; passo vencido é rejeitado sem deslocamento e consumido. Sequência recebida validada separadamente. Rajadas não aceleram a simulação. Sem novos comandos, não repete a última intenção.
- Entrada normal amostrada a cada 50 ms; keydown/keyup não criam passos extras. Blur/foco/visibilidade limpam teclas e enviam zero. Queda/reconexão descarta previsão antiga. Câmera corrigida continua acompanhando por translação, preservando raio/giro/scroll.
- `scripts/load-test.ts`: duração agora configurável até 20 min, seleção `LOAD_COUNTS`, `LOAD_LABEL` e amostras periódicas de memória/RTT do harness. Instrumentação preparada para 30 SDKs por 5 min, **ainda não executada nessa duração**.

## Resultados reais concluídos

Duas sessões de navegador conectadas à mesma sala, IDs distintos, personagens reais e chat do jogo. Comparação em produção, aproximadamente 8 s de sequência por perfil: leste/parada/oeste/parada/diagonal/inversão/parada. 483–484 frames por perfil; nenhum frame excluído por foco nessa comparação. Detecção de resposta a 0,02 unidade do início. Uma repetição por perfil: **amostra exploratória, não distribuição estatística de latência de entrada**.

| RTT adicional configurado | RTT médio observado antes / depois | Primeira resposta visual antes / depois |
| --- | --- | --- |
| 0 ms | 1,64 / 1,90 ms | 82,6 / 34,2 ms |
| 50 ms | 65,60 / 62,79 ms | 175,3 / 17,7 ms |
| 100 ms | 122,90 / 120,56 ms | 233,5 / 48,1 ms |
| 150 ms | 158,16 / 163,67 ms | 290,8 / 23,5 ms |
| 250 ms | 268,09 / 279,16 ms | 349,6 / 34,0 ms |
| 150 ms + jitter | 172,16 / 179,68 ms | 249,4 / 54,4 ms |

O atraso configurado é adicional, dividido por dois por sentido; overhead local/temporizadores explicam o RTT observado diferente. O início da entrada automatizada também aguarda a próxima amostragem de 50 ms na versão nova; a antiga publicava imediatamente. Isso faz parte da mudança medida, sem impor meta subjetiva silenciosa.

Após parar, os seis perfis convergiram: desvio visual final da última posição recebida < 1e-12 unidade. Durante movimento com previsão, esse desvio é esperado porque o snapshot recebido está atrasado; não o chamar de erro contra a posição corrente do servidor. Frames brutos, percentis/desvios e trajetória após parada nos JSONs. Os JSONs originais antes/depois contêm `observedRtt.fps`, um recíproco herdado da função genérica de resumo: **não representa FPS e deve ser ignorado**. A instrumentação atual já omite esse campo para RTT/CPU; preservar os originais como evidência.

**Avaliação do usuário: “Controle adequado”**, em resposta à oferta de teste sob 100–150 ms com a câmera corrigida. Não inferir aprovação de rede externa, arte final ou estabilidade prolongada.

### Verificações executadas

- `npm.cmd run typecheck`: passou após previsão, alteração de protocolo e extensão do harness. Alterações posteriores do painel também passaram pelo TypeScript do build.
- `npm.cmd run build` com `VITE_NETWORK_TESTS=true`: passou. Último cliente compilado `/assets/index-C2XhWq-y.js`, ~1,261 MB minificado / 315 kB gzip; aviso de chunk grande mantido. As comparações usaram `/assets/index-DUbDETF9.js` antes e `/assets/index-CgJch6Ik.js` depois; a última alteração adicionou metadados/captura e removeu estatística inadequada do painel, sem trocar a lógica de movimento.
- Suíte final `npm.cmd test`: **16 testes, 16 passaram**, 11,53 s. Testes novos: byte/ordem/jitter do relay; tráfego real atrasado; replay parcial/limite da previsão; pressão real contra bloco com 150 ms+jitter, ACK final, parada e reconexão sem duplicação; rajada/dt inválido/consumo com timeout. Suíte anterior de câmera, movimento, presença, chat, configuração, métricas e shutdown também passou.
- Primeiro teste de relay falhou por usar espera fixa curta; corrigido para aguardar patch com prazo limitado, preservando a asserção de que o estado não muda antes da viagem de rede. Passou isoladamente e na suíte final.
- Pressão contra bloco com 150 ms+jitter: posição prevista e canônica convergiram, fila pendente zerada, mesma sessão restaurada, duas visitas no observador e snapshots iguais. Sem movimento fantasma após reconectar.
- Navegador final: WASD/soltura da tecla observados; posição parou no limite da região. Chat enviado durante a comparação foi exibido localmente. Capturas `controls-1/2.json` guardam a sequência.
- **Perda real de foco durante tecla mantida ainda NÃO comprovada.** Clique DOM na outra aba não mudou o foco da janela; tentativa de ativar outra janela pela habilidade Computer Use não produziu evento blur durante a tecla no trace. Não marcar como aprovado. O último trace registra keydown→keyup, não blur no intervalo. A pausa chegou antes de nova tentativa. Nenhum texto foi enviado ao outro aplicativo.

## Testes ainda pendentes — prioridade ao retomar

1. Reinspecionar AGENTS/CTX/STATUS/checkpoint e mudanças ocorridas durante a pausa. Confirmar listeners atuais; não pressupor que PID/sessão de ferramenta ainda existe. Reabrir documentação do navegador após compactação. Não criar subagentes sem autorização explícita.
2. Revisar encerramento/startup do laboratório, especialmente falha de bind em uma das portas: garantir limpeza do filho/relays já iniciados em caso de falha parcial. Último shutdown normal foi solicitado via `/stop`; verificar listeners de fato antes de concluir checkpoint.
3. Repetir tipos/build/testes pertinentes se houver novas alterações. Exercitar no navegador foco no chat com WASD, perda real de foco durante tecla mantida, parada, giro/scroll enquanto anda, reconexão e observação remota. Salvar evidência verificável. Não substituir eventos reais por dispatch de eventos artificiais e chamá-los de teste do Windows.
4. **Ensaio gráfico de 15–20 min ainda não começou.** Registrar hardware atual, alimentação, resolução real, renderer, foco e processos concorrentes. Usuário vai mudar de local: não reutilizar alimentação/condições antigas. Coletar janelas início/meio/fim com movimento e câmera; não rodar build/testes/bots em paralelo. O instrumento oferece 900 s, janelas 0–30/435–465/870–900 s, snapshots por segundo e salvamento a cada 30 s. Foco indevido deve ser reportado, não mascarado. Usar nova sala/posição de spawn antes do ensaio; a última sessão manual estava no limite z=9,62.
5. **Ensaio separado com 30 SDKs por ≥5 min ainda não começou.** Após encerrar coleta gráfica, rodar comando abaixo, acompanhar desconexões/timeouts/convergência; servidor já é outro processo e sua memória é coletada via IPC. Falha deve preservar relatório parcial e ser corrigida antes da repetição. Harness estendido ainda precisa ser exercitado por completo.
6. Analisar memória por escopo (heap aproximado do navegador, RSS do servidor, RSS do harness), duração/foco/RTT e crescimento persistente; não declarar vazamento por snapshots de GC. Não há temperatura medida, RAM de GPU ou RAM total do jogo disponível.
7. Consolidar STATUS/DECISIONS e evidências, encerrar só processos próprios. Pacote anterior `artifacts/isekai-technical-local.zip` ainda é M0.4/M0.5, **não contém este M0.6**. Regenerar pacote final somente depois dos ensaios, com build normal sem flag de laboratório. Não publicar.

## Reabrir o laboratório após “CONTINUAR”

Na raiz `C:\Users\vaniv\DAN\IseAdv`, verificar portas antes de iniciar. Dependências já estão instaladas pelo lockfile; `npm.cmd ci` só se necessário.

```powershell
# Build do laboratório, fora da coleta gráfica
$env:VITE_NETWORK_TESTS='true'
npm.cmd run build
Remove-Item Env:VITE_NETWORK_TESTS

# Terminal 1, na raiz
npm.cmd run lab:m06

# Terminal 2, na raiz
npm.cmd exec --workspace @isekai/client -- vite preview --host 127.0.0.1 --port 5180 --strictPort
```

Abrir duas sessões em `http://127.0.0.1:5180`. Entrar com apelidos distintos; conferir mesma sala e IDs distintos. Diagnóstico → perfil (vale na próxima entrada). Não iniciar comparação automatizada durante teste manual do usuário. Para gráfico prolongado, manter cena com foco; o botão ativa movimento real e câmera. A outra sessão é conexão real, não prova de FPS em segundo plano. Medir tamanho real do canvas; não presumir 1280×720. UA atual das comparações reportou Chrome **156** no Windows, não reutilizar o Chrome 155 registrado em M0.4 como se fosse atual.

Somente após finalizar o ensaio gráfico:

```powershell
$env:LOAD_SERVER_URL='http://127.0.0.1:3583' # perfil 150 ms adicionais, tráfego completo
$env:LOAD_DURATION_MS='300000'
$env:LOAD_COUNTS='30'
$env:LOAD_LABEL='protocol-30-five-minutes'
npm.cmd run test:load
Remove-Item Env:LOAD_SERVER_URL,Env:LOAD_DURATION_MS,Env:LOAD_COUNTS,Env:LOAD_LABEL
```

`protocol-30-five-minutes-progress.json` é parcial; o JSON sem `-progress` só aparece ao concluir. `server-process.json` é o processo filho compilado, separado do harness/relay. Correlacionar timestamps da fase correta, pois esse arquivo também inclui preparação/ensaios anteriores.

Encerrar sessões pelo botão Sair e os dois terminais com Ctrl+C. Alternativa controlada: `Invoke-WebRequest -Method Post http://127.0.0.1:3589/stop` encerra o laboratório, não a prévia 5180. Não matar todos os processos Node. Laboratório desativado por padrão no uso normal: remover flag, `npm.cmd run build` e usar os comandos README. Tudo em loopback; mudança de Wi-Fi não exige firewall nem publicação.

## Arquivos para retomar

- Plano completo: `CTX/ISEKAI_ADVENTURES_M06_Rede_e_Estabilidade.md`.
- Resultados: `docs/metrics/m06/response-before.json`, `response-after.json`, `controls-1.json`, `controls-2.json`, `server-process.json`, `relay-stats.json` (quando shutdown concluir).
- Evidência: `docs/evidence/m06-checkpoint.png`.
- Fonte/testes novos: `apps/client/src/prediction.ts`, `network-lab.ts`; `scripts/m06-lab.ts`, `scripts/lab/latency-relay.ts`; `tests/prediction.test.ts`, `m06-network.test.ts`, `latency-relay.test.ts`.
- Backup de fontes/evidências: `artifacts/checkpoints/m06-paused-20261027-1701.zip`, com manifesto SHA-256, excluindo `.git`, `node_modules`, builds reproduzíveis e ambientes de execução. Não substitui a árvore atual; preservá-la como principal. O index Git não foi alterado por este checkpoint.

Encerramento conferido: duas sessões próprias fechadas; `/stop` respondeu 200; servidor registrou encerramento normal, processo do laboratório terminou com código 0 e não ficaram listeners em 3580–3585/3588/3589/5180. Na mesma conferência, 2567/5173 também não tinham listeners; não foi enviado comando de encerramento a essas portas ou a todos os processos Node.

Próxima resposta ao usuário após “CONTINUAR”: retomar os itens pendentes deste checkpoint, sem reiniciar trabalho concluído, sem pedir autorização entre verificações locais já autorizadas e sem declarar M0.6 concluído antes dos ensaios.
