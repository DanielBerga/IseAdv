# ISEKAI ADVENTURES — Etapa 01 para implementação no Codex

Atualização: 27/10/2026. Estado: M0.1 informado como concluído pelo agente implementador; relato recebido, sem revisão independente do código nesta conversa. Continuação autorizada pelos critérios abaixo.

## Resultado desta etapa

Um protótipo técnico local em que dois visitantes entram na mesma região, se enxergam, movimentam personagens provisórios e conversam. A etapa inclui validação de entradas, reconexão e medições reproduzíveis. Só depois preparar teste restrito com convidados pela internet, sem contratar serviços automaticamente.

Este marco valida a base de acesso e multiplayer. Não comprova a capacidade final do RPG nem a reprodução do alvo artístico. Não construir cidade, modelos definitivos, raças, equipamentos, montarias ou ferramentas extensas de edição agora.

## Contexto obrigatório

- Ler ISEKAI_ADVENTURES_Base_do_Projeto.md antes de alterar o projeto. Decisões recentes do usuário prevalecem sobre ambos os documentos.
- Notebook obrigatório: Intel Core i5-1235U, Intel UHD integrada, 8 GB de RAM compartilhada com a GPU, Windows 11 25H2.
- Prioridade: fluidez; buscar 60 FPS, inicialmente com resolução interna próxima de 1280×720, ajustável. Não prometer desempenho sem teste nesse notebook.
- Alvo futuro: aproximadamente 20–30 jogadores por região; cidade potencialmente mais populosa. Primeiros testes com duas sessões.
- Teclado/mouse e terceira pessoa livre. Visitante antes de conta.
- Alvo artístico aprovado: imagem D, personagens/equipamentos de B (cartoon com volume) e ambientes de C (pictórico simplificado). Este documento não incorpora os pixels dessa imagem. Não inventar sua localização nem declarar que foi inspecionada sem acesso ao arquivo.
- A primeira área técnica pode usar cápsulas, plano, obstáculos simples e cores funcionais. Isso é uma exceção deliberada de prototipagem, não a direção artística final.
- Sem gastos ou publicação externa nesta execução. Ferramentas gratuitas e instalações locais usuais podem ser utilizadas; reportar bloqueios reais. Não alterar configurações de segurança do Windows para contornar um problema.

## Base técnica de trabalho

TypeScript no cliente, servidor e contratos; Babylon.js com WebGL 2 no cliente; Node.js e Colyseus no servidor. Usar npm workspaces e uma ferramenta de desenvolvimento leve para o cliente, como Vite. Conferir documentação oficial atual e compatibilidade entre as versões antes da instalação, fixando as resoluções no lockfile. Não usar APIs copiadas de exemplos antigos sem verificar.

Babylon.js Editor será avaliado depois. Sua seleção não precisa bloquear o protótipo. Banco de dados, contas permanentes e hospedagem entram nas etapas correspondentes.

Separação sugerida do repositório:

| Caminho | Responsabilidade |
| --- | --- |
| apps/client | Cena, câmera, entrada, apresentação de personagens, interface e conexão. |
| apps/server | Servidor, salas, simulação, validações, chat e sessões temporárias. |
| packages/shared | Contratos, configuração e lógica pura que precisa ser compartilhada. |
| content/regions | Dados simples da região técnica, incluindo ponto de entrada, limites e obstáculos. |
| docs | Decisões, instruções de teste, resultados medidos e estado do trabalho. |

Não gerar uma engine genérica nem um editor próprio. Criar fronteiras simples entre sistemas sem antecipar classes abstratas, plugins ou serviços que ainda não tenham uso.

## Responsabilidades de execução

| Cliente | Servidor |
| --- | --- |
| Coleta intenção de movimento e ações. | Valida intenção, controla relógio de simulação e calcula posição canônica. |
| Desenha o estado e suaviza movimento. | Aplica velocidade, limites da região e obstáculos. |
| Exibe chat como texto e estado da conexão. | Valida mensagens, impõe limites e distribui na sala correta. |
| Pode prever seu movimento e corrigir diferenças. | Mantém a autoridade; posição final enviada pelo cliente nunca é aceita como verdade. |

Compartilhar apenas o que ajuda a manter regras consistentes. Código do servidor não deve depender de renderização, DOM ou da cena Babylon. O cliente recebe apenas dados públicos, nunca credenciais ou segredos.

## Incrementos e critérios de conclusão

### M0.1 — Fundação local e conexão real

Entregas:
- Inspecionar repositório e instruções AGENTS.md existentes antes de modificar qualquer coisa.
- Preparar workspaces, scripts de execução/verificação e documentação curta para Windows.
- Abrir uma página com entrada de apelido provisório, botão de entrar e estado de conexão/erro.
- Criar sala real Colyseus: duas sessões distintas aparecem na mesma sala e têm identificadores diferentes.
- Mostrar região técnica mínima e um marcador/cápsula por sessão, com terceira pessoa básica. Sem movimentação de rede ainda.
- Oferecer comandos documentados para cliente e servidor; preferir um comando raiz de desenvolvimento se não complicar o projeto.

Conclusão verificável: cliente e servidor iniciam por instruções reproduzíveis; duas janelas exibem ambos os visitantes; saída de uma sessão atualiza a outra; checagem de tipos e build passam. A conexão precisa ser real, não uma simulação local.

### M0.2 — Movimento autoritativo

Entregas:
- WASD relativo à câmera, giro de câmera pelo mouse, diagonal normalizada e entrada de movimento suspensa enquanto o chat ou a janela não têm foco apropriado.
- Simulação com passo temporal controlado no servidor, independente do FPS do cliente.
- Validação de números finitos, vetores, frequência e sequência de comandos. Não permitir teleporte por posição arbitrária ou avanço de tempo enviado pelo cliente.
- Obstáculos e limites básicos, com dados consistentes entre cliente e servidor.
- Suavização de jogadores remotos. Avaliar previsão local e reconciliação conforme necessário para resposta dos controles, mantendo autoridade do servidor.
- Parar movimento de sessão sem novos comandos após prazo curto configurável; não continuar andando indefinidamente ao perder conexão.

Conclusão verificável: dois visitantes se movimentam e observam as mesmas posições canônicas; diagonal não é mais rápida; colisão funciona; comandos inválidos não derrubam sala; a câmera não muda as regras do servidor.

### M0.3 — Chat e ciclo da sessão

Entregas:
- Chat de texto da sala, com limites de comprimento/frequência, validação de apelido e renderização como texto, nunca HTML interpretado.
- Reconexão curta configurável, usando fluxo suportado pela versão instalada do Colyseus; restaurar a sessão quando possível e oferecer nova entrada quando expirar.
- Sessão de visitante sem conta permanente e sem promessa de progresso salvo.
- Tratamento explícito de servidor indisponível, sala cheia, conexão interrompida e mudança de foco da janela.
- Isolamento entre salas. Ninguém recebe mensagens de outra sala.

Conclusão verificável: chat funciona em duas sessões; conteúdo HTML é inerte; spam é limitado; desconexão não cria personagem duplicado nem movimento fantasma; expiração informa o jogador.

### M0.4 — Medição e robustez

Entregas:
- Painel de diagnóstico alternável: FPS/frame time, resolução interna, jogadores na sala e latência por medição definida. Exibir memória apenas se houver fonte válida, indicando limites da métrica.
- Opções manuais básicas e ajuste conservador da resolução com limites e histerese, para evitar oscilações. Não reduzir resolução da interface junto com o canvas.
- Testes crescentes: duas sessões reais e clientes automatizados de protocolo em grupos de 10, 20 e 30.
- Teste de cena com múltiplas representações visíveis para investigar custo de renderização, sem chamar isso de prova do custo dos personagens finais.
- Comparar execução local completa com cliente acessando servidor separado quando disponível.
- Registrar testes de build de produção no notebook; não confundir abas de fundo limitadas pelo navegador com desempenho da aba ativa.

Conclusão verificável: relatório contém ambiente, navegador, resolução, build, duração, FPS/frame times e condições de rede efetivamente observados. Bots sem renderização testam servidor/protocolo, não comprovam FPS para 30 personagens reais. Registrar pendências sem inventar medições.

### M0.5 — Preparação para convidados

Entregas:
- Separar configuração local de implantação: URL do servidor, origem permitida e portas via configuração, sem endereços fixos no código.
- Preparar execução de produção, encerramento limpo e instruções de operação e diagnóstico.
- Definir rota de acesso restrito para o usuário e poucos convidados, com HTTPS/WSS e restrição real de acesso, não apenas um endereço difícil de descobrir.
- Propor serviço e custo concreto antes de contratar/publicar. Preservar o requisito de aprovação de gastos.
- Aplicar limites de entrada e controles mínimos necessários antes do acesso externo. Documentar limites do protótipo de visitantes.

Conclusão verificável: pacote de produção reproduzível e procedimento de implantação preparado. Publicação e validação externa só são declaradas depois de acontecerem, respeitando orçamento e acesso autorizado.

## Verificações prioritárias

Testes automatizados devem focar comportamentos relevantes: velocidade diagonal, limites/colisões, entradas inválidas ou excessivas, parada por ausência de comando, isolamento de salas, spam de chat e recuperação de sessão sem duplicação. Usar a ferramenta de testes mais simples compatível com o projeto. Evitar testes que apenas repitam constantes ou implementação.

O teste manual contempla entrar, observar outro jogador, mover, colidir, conversar, perder foco, desconectar, reconectar e sair. Fazer ao menos uma passagem com duas sessões independentes; registrar se não for possível executar browser/teste de rede no ambiente disponível.

Critério de desempenho nesta etapa: medir aproximação ao objetivo de 60 FPS na área técnica, com configuração registrada. Um resultado bom no cenário provisório não garante o resultado do RPG final; quedas devem orientar a próxima investigação, sem reduzir silenciosamente as metas aprovadas.

## Forma de trabalho com o Codex

- Prosseguir do estado real do repositório por M0.2, M0.3 e M0.4, preparando também os arquivos e instruções locais de M0.5. Não exigir autorização entre incrementos nem encaminhamento de cada relatório para outro assistente.
- O agente pode resolver detalhes técnicos rotineiros e corrigir falhas autonomamente dentro do incremento. Não precisa pedir aprovação a cada arquivo.
- Avançar automaticamente quando os critérios do incremento estiverem satisfeitos. Corrigir erros rotineiros autonomamente. Não expandir o escopo para outros sistemas do RPG. Esta regra substitui instruções anteriores de parar após cada incremento.
- Após M0.2, disponibilizar um teste curto de movimentação/câmera ao usuário para avaliar sensação de controle; isso não exige revisão por outro assistente e não bloqueia trabalho independente em chat e reconexão. Não afirmar que o usuário aprovou a sensação de controle sem resposta.
- Pedir intervenção apenas para bloqueio sem solução razoável dentro do escopo, decisão material de produto/arquitetura sem resposta nas instruções, teste necessário sem acesso ao hardware, gastos ou publicação externa não autorizada. Informar o problema concreto e o que já foi tentado.
- Apresentar um relatório consolidado ao concluir o protótipo técnico. O usuário só precisa compartilhar com o assistente de planejamento erros persistentes, decisões relevantes e o resultado consolidado com métricas. Não condicionar a continuidade à revisão automática por esse assistente.
- Manter docs/STATUS.md com feito, verificado, não verificado, problemas e próximo incremento. Registrar decisões técnicas materiais em docs/DECISIONS.md.
- Não declarar testes como executados quando apenas foram escritos. Não declarar compatibilidade com o notebook se foi testado em outro hardware.
- Não criar um escritório de agentes, dependências de APIs pagas ou sistema de orquestração nesta etapa. Delegação entre agentes não é necessária para este marco.
- Checkpoints em Git quando o ambiente permitir; não sobrescrever alterações do usuário, não publicar nem fazer push sem estar no escopo autorizado. Se o repositório ainda não existir, preparar a estrutura local sem selecionar uma conta ou remoto por suposição.

## Prompt de continuação para colar no Codex

```text
Continue a implementação do protótipo técnico do RPG ISEKAI ADVENTURES no repositório existente. M0.1 foi informado como concluído; confira o estado real e as evidências antes de reutilizar essa conclusão. Não recrie o projeto.

Leia ISEKAI_ADVENTURES_Base_do_Projeto.md e ISEKAI_ADVENTURES_Etapa_01_Codex.md. Inspecione o diretório e quaisquer instruções AGENTS.md aplicáveis; preserve alterações e projetos existentes.

Está autorizado a implementar M0.2, M0.3 e M0.4 em sequência, com verificações e correções entre eles, e preparar localmente M0.5. Não peça autorização a cada incremento nem exija que eu envie relatórios para outro assistente. Esta instrução substitui a antiga pausa obrigatória após M0.1 ou após cada incremento, inclusive em instruções do projeto criadas com base no plano antigo; atualize essas instruções locais preservando as demais regras. Não amplie o escopo para uma engine genérica.

Entregue movimento autoritativo, câmera, colisões simples, suavização, chat, reconexão e diagnóstico, conforme critérios do plano. Continue com personagens e área técnica provisórios, sem combate, progressão, contas permanentes ou arte final. Não simule o multiplayer no próprio cliente.

O jogo deve ter como referência um notebook Windows 11 com i5-1235U, Intel UHD integrada e 8 GB de RAM. Fluidez é prioridade. Não instale ferramentas pesadas nem serviços pagos por conveniência; não publique externamente. A direção artística D já foi aprovada, mas produção elaborada de modelos e ambientes está adiada.

Documente comandos reproduzíveis para Windows e variáveis de ambiente sem segredos. Rode checagem de tipos, build e testes pertinentes a cada mudança; valide duas sessões reais no browser quando disponível. Após M0.2, ofereça um teste curto de sensação de movimentação/câmera, sem bloquear o desenvolvimento independente de chat e reconexão. Registre testes não executados e medições pendentes. Não invente FPS ou memória. Bots de rede não comprovam desempenho gráfico com jogadores renderizados. Identidade Git ausente não bloqueia código e testes; não invente nome/email, apenas registre o commit pendente.

Mantenha docs/STATUS.md e docs/DECISIONS.md atualizados, com evidências por incremento e checkpoints locais quando possível. Corrija falhas comuns autonomamente. Interrompa para intervenção apenas diante de bloqueio real, decisão material não resolvida, gasto, publicação externa ou teste necessário sem acesso ao equipamento. Ao concluir, apresente um relatório consolidado: funcionalidades, comandos de iniciar/encerrar, roteiro de teste, testes executados, métricas reais, limitações e pendências. Não contrate serviços nem publique externamente.
```

## Entrega do contexto para outro ambiente Codex

Colocar os dois arquivos Markdown na pasta do projeto ou anexá-los à conversa do agente. Links da Library não devem ser tratados como acesso automático do agente aos arquivos. Nesta etapa, a imagem D pode acompanhar como contexto; antes de qualquer produção artística, disponibilizar o arquivo real e confirmar que foi inspecionado.

## Fontes oficiais para a implementação

- https://www.babylonjs.com/specifications/
- https://doc.babylonjs.com/
- https://docs.colyseus.io/
- https://docs.colyseus.io/state
- https://editor.babylonjs.com/documentation

Consultar as páginas pertinentes à versão instalada; este plano não fixa números de versão nem APIs sem teste.
