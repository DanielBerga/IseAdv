# ISEKAI ADVENTURES · Protótipo local

**Marco M3 + Missão noturna:** Jardim do Eco (`adventure.scene`) integrado ao **Babylon.js Editor 5.5.3** e ao painel nativo Windows (**`Abrir Painel.cmd`** / `ISEKAI-Painel.exe`), mantendo JSON como fonte única. Roteiro de 5 minutos para editar a aventura pelo painel: **[EDITAR_AVENTURA.md](docs/EDITAR_AVENTURA.md)** · [Relatório M3](docs/M3_REPORT.md) · [Revisão humana M3](docs/M3_REVISAO.md). Para jogar direto: dê duplo clique em **`Abrir Painel.cmd`** (ou **`Jogar Local.cmd`** → aguarde pronto e abra http://127.0.0.1:5190; encerre com **Q+Enter**). [Guia da aventura](docs/BOM_DIA.md), [revisão da manhã](docs/REVISAO_MANHA.md), [relatório noturno](docs/NIGHT_REPORT.md). Servidor autoritativo, progresso temporário e apenas loopback.

Autoria visual M2/M3: [editar a aventura pelo painel](docs/EDITAR_AVENTURA.md) e [referência geral e CLI de edição](docs/WORLD_EDIT.md). JSON continua fonte única; Editor aprovado e separado do runtime.

TypeScript, Babylon.js/WebGL 2 e Colyseus real. M1 acrescenta região versionada por dados e importação/lifecycle GLB à base de M0.6. Servidor continua controlando movimento, limites, colisões e sessões, com previsão/reconciliação local. M0.5 externo permanece preparado, sem ativação. Sem contas permanentes ou arte final; combate/progresso experimentais somente na aventura. Resultados e pendências em docs/STATUS.md.

## Iniciar e encerrar no Windows

Pré-requisito: Node **24 LTS** com npm e navegador atual com WebGL 2. Sem Docker, banco, editor 3D ou instalação global.

```powershell
Set-Location C:\Users\vaniv\DAN\IseAdv
npm.cmd ci
npm.cmd run dev
```

Abra [http://127.0.0.1:5173](http://127.0.0.1:5173). Servidor padrão: `http://127.0.0.1:2567`. Ambos escutam somente no loopback. `npm.cmd` evita depender da política de scripts PowerShell.

**Encerrar ambos:** Ctrl+C no terminal raiz e **S** se aparecer `Deseja finalizar o arquivo em lotes (S/N)?`. Uma nova instância falha se a porta estiver ocupada; não encerre outros processos Node indiscriminadamente.

Para build compilado:

```powershell
npm.cmd run build
# Terminal 1, na raiz:
npm.cmd run start:server
# Terminal 2, também na raiz:
npm.cmd run preview:client
```

Abrir o mesmo endereço. Encerrar com Ctrl+C em cada terminal (S se perguntado). Preview é uma verificação local, não implantação. Para desenvolvimento separado, primeiro `npm.cmd run content:build`, depois `npm.cmd run dev:server` e `npm.cmd run dev:client` em terminais distintos. Alterar contratos exige reconstruir e recarregar as sessões.

Regiões editáveis: `content/regions/adventure.json` (Jardim do Eco) e `content/regions/technical.json` (Área técnica preservada); `npm.cmd run content:build` valida e gera os artefatos usados pelos dois lados. Os comandos raiz e o painel já incluem essa etapa. Após editar regras, reiniciar o processo raiz (ou clicar em **Reiniciar jogo** no painel) e recarregar as duas páginas; cliente com revisão canônica antiga é recusado. Fluxo completo, convenções, ownership de assets e decisão sobre Babylon.js Editor: [CONTENT_PIPELINE.md](docs/CONTENT_PIPELINE.md), [EDITAR_AVENTURA.md](docs/EDITAR_AVENTURA.md) e [WORLD_EDIT.md](docs/WORLD_EDIT.md). Não editar `content/generated/*.json`.

## Roteiro técnico de teste com duas sessões

Para este roteiro, selecione **Área técnica preservada**. A aventura é o destino padrão; seu roteiro está em BOM_DIA.

1. Abra duas janelas/abas. Entre como A e B; use o ID no campo Sala específica se quiser escolher a cópia de A. Sem ID, o servidor procura/cria uma cópia. Cada entrada recebe sessão distinta, sem conta/cookie persistente.
2. Confira a mesma Sala, IDs diferentes em Sua sessão e ambas as cápsulas. Você tem cor clara/anel. Apelidos podem repetir.
3. Clique na cena e use **WASD**. Direções são relativas à câmera. Arraste para orbitar e use a roda para zoom. A câmera acompanha por translação, mantendo a distância escolhida enquanto você anda.
4. Contorne os dois blocos e alcance a borda da área. Teste diagonal; ela não deve ser mais rápida. Observe os movimentos na outra janela.
5. Digite no chat: WASD não move enquanto um campo/botão está com foco. Teste `<b>texto</b>`: aparece como texto literal. Limite: 240 caracteres, 4 tentativas a cada 5 s. Trocar foco solta os controles; clique na cena para voltar.
6. Em Teste de conexão, clique **Testar reconexão**. Deve recuperar o mesmo ID, parar a intenção antiga e manter uma só cápsula. Após expirar a janela de reserva (8 s padrão), é preciso nova entrada. Fechar/recarregar a página é saída consentida; não guarda progresso.
7. Saia em B ou feche sua aba. A deve remover a cápsula. Sala vazia é descartada. Sala específica cheia informa erro; limpar o ID permite outra cópia. Capacidade de teste: 30 vagas, sem promessa de capacidade dos personagens finais.
8. Pare servidor: conexão termina e nova tentativa informa indisponibilidade. Reiniciar servidor não recupera estado perdido da memória.

## Diagnóstico e medições

Clique **Diagnóstico**. Exibe FPS/intervalos entre frames, CPU do render, resolução real, visitantes reais, figuras locais de teste e RTT do ping/pong da sala. RTT é ida e volta pela aplicação, não latência de uma via. Memória aparece no relatório somente se o navegador fornecer JS heap, com seu escopo explícito.

Escolha resolução automática ou teto manual de 1280×720, 960×540 ou 640×360. A interface mantém resolução CSS; o canvas não multiplica por DPR. Automático reduz após duas janelas lentas e recupera após oito rápidas, com cooldown, limites e histerese. Aba oculta deixa de desenhar, mantendo a conexão.

**Medir 30 s** produz JSON no painel. Inclui só intervalos com documento visível e foco; registre condições e duração ativa. A câmera é recentrada para mostrar figuras quando o teste gráfico local é ativado. Selecionar 10/20/30 figuras completa o total com cápsulas estáticas locais, claramente separadas dos visitantes reais. Isso testa custo gráfico de geometria provisória, não multiplayer nem personagens finais. Voltar a Apenas visitantes reais restaura a órbita anterior.

## Verificações e pacote

Pare watchers antes de build/testes para evitar recargas da sua sessão:

```powershell
npm.cmd run typecheck
npm.cmd test
npm.cmd run build
npm.cmd run test:load
npm.cmd run package:local
```

`test` abre servidores em portas livres e testa movimento, validações, câmera, qualidade, presença, chat, isolamento, reconexão e configuração de acesso. `test:load` usa 10/20/30 SDKs reais com movimento por aproximadamente 10 s por grupo; salva `docs/metrics/protocol-load.json`. Sem renderização. O processo padrão combina servidor e bots, e a memória/CPU correspondem ao conjunto.

Opcionalmente, `LOAD_SERVER_URL` aponta para outro servidor e grava `protocol-load-separated.json`; nesse caso a memória medida é a dos bots, não a do servidor. `LOAD_DURATION_MS` aceita 3000–1200000 ms por grupo; `LOAD_COUNTS='30'` escolhe apenas o grupo de 30; `LOAD_LABEL` permite salvar um relatório nomeado em `docs/metrics/m06/`. Um servidor em outro processo no mesmo notebook continua sendo teste em loopback, não teste em outra máquina/rede.

M0.6 muda a confirmação dos comandos: um comando equivale a um passo fixo de 50 ms. O servidor confirma o resultado aplicado ou rejeitado, sem saltar comandos aceitos ainda na fila; assim, descarte por limite também permite convergir ao parar. Reconstruir cliente **e** servidor juntos; não misturar builds de M0.4 e M0.6. A previsão não altera autoridade, colisão ou velocidade no servidor. Reconexão descarta a história de previsão anterior.

Para reproduzir atraso bidirecional, coleta gráfica prolongada e carga separada: [M06_OPERATIONS.md](docs/M06_OPERATIONS.md). O laboratório está desativado por padrão, funciona somente em loopback e não valida internet. Não rodar build/bots durante coleta de FPS.

`package:local` verifica tipos/build e gera ZIP em `artifacts/` com hashes, sem dependências instaladas ou arquivos de ambiente de execução. Não publica nada.

## Configuração e documentação

Os padrões não exigem `.env`. Exemplos: `apps/server/.env.example` e `apps/client/.env.example`; copiar para `.env` somente se precisar mudar portas, origens, endpoint ou prazos. Configuração completa e rota restrita preparada: [LOCAL_OPERATIONS.md](docs/LOCAL_OPERATIONS.md). Nunca colocar chaves em `VITE_*`.

- [STATUS.md](docs/STATUS.md): resultado consolidado, testes, métricas reais e pendências.
- [DECISIONS.md](docs/DECISIONS.md): arquitetura, escolhas e fontes oficiais.
- [EDITOR_PILOT.md](docs/EDITOR_PILOT.md): piloto real do Editor 5.5.2, comandos de proposta/aplicação/reversão com hash e roteiro de avaliação humana. Projeto/dependências do Editor ficam em `pilots/editor-m13/`, separados do runtime; JSON continua fonte única.
- `apps/client`: UI, entrada, apresentação, câmera e diagnóstico.
- `apps/server`: sala, autoridade, ciclo da sessão e controles locais.
- `packages/shared`: schemas públicos, contratos e cálculo puro de movimento.
- `content/regions/technical.json`: área, spawns e obstáculos comuns a cliente/servidor.
- `tests`, `scripts`, `docs/metrics`, `docs/evidence`: verificações e evidências reproduzíveis.
- `CTX`: documentos do projeto preservados; direção D não autoriza produção artística antecipada.
