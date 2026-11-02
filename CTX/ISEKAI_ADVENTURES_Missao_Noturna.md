# ISEKAI ADVENTURES — Missão autônoma noturna

30/10/2026. Especificação para o agente Codex implementador no repositório existente C:/Users/vaniv/DAN/IseAdv. Este plano prepara trabalho; não declara implementação concluída.

## 1. Autorização atual e objetivo de manhã

O usuário deixará o computador ligado com o Codex e autorizou criação, implementação, testes, produção e decisões autônomas para progredir sem pausas de aprovação. Tudo que depender de decisão ou teste humano deve ir para uma lista final de revisão, sem bloquear trabalho independente. Essa instrução substitui as antigas pausas em M2 e proibições de produzir conteúdo/arte, personagem e combate do protótipo. Atualizar AGENTS.md/CTX preservando restrições que continuam aplicáveis.

Meta principal: entregar uma pequena experiência multiplayer local de 5–10 minutos, com entrada, exploração de uma área nova, descoberta de um poder, dash e um desafio simples, acompanhada de um painel de operação por botões. O usuário deve conseguir abrir, jogar e entender o que foi feito sem ler um relatório técnico longo.

Prioridade: uma versão integrada e demonstrável acima de muitos sistemas incompletos. Usar incrementalmente a base M0–M2. Manter uma versão funcional anterior recuperável. Não encerrar apenas porque terminou uma fase; seguir para a próxima e concluir a missão dentro dos recursos de execução disponíveis.

Não prometer execução ininterrupta ou preencher horas artificialmente. Ao cumprir os essenciais, fazer melhorias limitadas do backlog abaixo; ao atingir bloqueio geral/limite real, consolidar trabalho e deixar retomada clara. Não iniciar ciclos infinitos, esperas longas ou testes de carga contínuos só para continuar ocupado.

## 2. O que permanece decidido

- Navegador em computadores, TypeScript/Babylon.js/WebGL 2 e servidor autoritativo Node/Colyseus. Notebook i5-1235U, Intel UHD, 8 GB de RAM compartilhada.
- Prioridades: explorar/descobrir poderes, evoluir personagem e conviver. Dash é defesa principal; parry não é universal. Raças escolhidas, sem sorteio.
- Direção D: personagens/equipamentos cartoon com volumes suaves e superfícies lisas, ambiente pictórico simplificado, silhuetas legíveis e escala fantasiosa.
- JSON continua fonte única da região; Editor é ferramenta de autoria. Preservar transações/IDs, proteção de conflito, campos alheios e trabalho visual não aplicado.
- O usuário dirige criação e qualidade. Decisões novas durante a noite são propostas experimentais reversíveis. Não redefinir definitivamente níveis/status, loadout, raças, profissões, economia, monetização ou encantamentos.
- Novos valores de velocidade, alcance, recarga, vida e dano são parâmetros de protótipo centralizados e documentados, não balanceamento final aprovado.

## 3. Autonomia e limites operacionais

Pode corrigir, refatorar pontualmente, adicionar dependências gratuitas justificadas, produzir assets originais leves e protótipos, adaptar schemas com migração explícita, escrever scripts e testes e escolher soluções reversíveis. Não pedir microaprovações ou parar para testar conforto humano. Recursos novos devem ser mantidos isolados por dados/configuração e não reescrever a arquitetura existente por gosto.

Não gastar, assinar planos, usar API cobrada adicional, publicar, abrir acesso externo, enviar mensagens a terceiros, configurar contas, alterar firewall/segurança, instalar atualizações globais ou substituir a identidade Git. A autorização é ampla para desenvolvimento local, não altera a exigência anterior de aprovar gastos. Ferramentas gratuitas/recursos já disponíveis são suficientes; qualquer necessidade fora desses limites vai para revisão final. Não contornar aprovações obrigatórias do ambiente.

Se uma função exigir instalação inacessível, licença, login, passo humano ou ferramenta indisponível, registrar e seguir com uma alternativa local provisória. Não solicitar credenciais durante a noite. Preserve instâncias/processos preexistentes do usuário; use portas próprias para testes. Nunca encerrar todos os processos Node/Editor/navegador indiscriminadamente. Não executar limpezas recursivas genéricas no Windows.

## 4. Referência visual concreta

Imagem D aprovada, identificada: 'Praça fantástica com heróis estilizados.png', Library ID libfile_1dacd77f08688191af6f1e4cae2858b5.
Link: https://chatgpt.com/library?file_id=libfile_1dacd77f08688191af6f1e4cae2858b5&account_id=personal

A imagem é fornecida como anexo ou arquivo de referência junto ao plano quando possível. Procurar primeiro referências presentes no repositório/CTX e inspecionar os pixels antes de alegar fidelidade. Link não garante acesso automático do agente. Se o arquivo não estiver acessível, não bloquear ferramentas/rede/gameplay: usar os critérios textuais e produzir arte provisória identificada como tal, deixando comparação visual para revisão. Não afirmar que viu ou reproduziu uma referência inacessível.

Criar assets originais, manter fontes editáveis e procedência. Não extrair personagens de Flyff ou de outros jogos. Não usar uma imagem plana da cena como se fosse ambiente 3D navegável. Aparência vem de geometria/material/iluminação coerentes. Evitar microtexturas, pelos individuais, transparências excessivas e luzes/sombras caras. Priorizar um recorte pequeno e bem composto.

## 5. Fases contínuas — nenhuma pausa humana obrigatória

### N0 — Estado, checkpoint e execução recuperável

Ler AGENTS.md, CTX, STATUS, decisões e código pertinente. Verificar alterações reais, porta/processo em uso e versão do mapa; não presumir que a demonstração anterior é o estado atual. Criar checkpoint local do estado anterior com fontes/dados/lock e exclusão de node_modules, caches e segredos. Não sobrescrever checkpoints anteriores. Se Git estiver utilizável, commits locais coerentes; sem identidade, usar snapshots, não parar nem inventar nome/email. Não fazer push.

Criar docs/NIGHT_STATUS.md com checklist, estado atual, comandos e próxima tarefa, atualizado a cada bloco concluído. Manter docs/NIGHT_DECISIONS.md com escolhas temporárias, motivo e reversão. Se perder contexto, reler esses arquivos e retomar sem refazer tudo.

Rodar baseline pertinente uma vez. Se já houver falha, registrar e corrigir ou isolar antes de acumular alterações. Não entrar em auditoria irrestrita do projeto.

### N1 — Painel local de operação

Construir janela pequena, legível e funcional, com ações: Editar região; Aplicar alterações; Iniciar jogo; Reiniciar jogo; Abrir jogo; Parar jogo. Se simples, também Ver alterações/Reverter última alteração com resumo explícito.

Reutilizar os scripts world:* e dev existentes. Escolher solução leve que use recursos disponíveis no Windows; preferir integração nativa e evitar Electron/framework pesado só por estética. Permitir iniciar por duplo clique em um launcher documentado. Não mudar ExecutionPolicy ou exigir colar comandos toda vez. Se execução de script for bloqueada, encontrar alternativa local suportada sem desativar proteção ou deixar instrução humana final.

A UI não deve congelar durante processos. Mostrar progresso, estado real, erros úteis e log curto acessível. Ações fixas com argumentos separados, não shell genérico. Detectar Editor aberto e operações concorrentes incompatíveis, preservando sua proteção. Gerenciar apenas processos iniciados pelo painel. Não chamar porta ocupada de erro resolvido, não declarar serviço ativo antes de healthcheck. Ao fechar painel, comportamento dos processos deve ser explícito e previsível, sem processos órfãos inesperados.

Não gastar a noite polindo esse painel: se solução escolhida exigir grande infraestrutura, reduzir à janela nativa mínima funcional e seguir para o jogo. Aparência refinável vai para revisão.

### N2 — Recorte novo explorável

Criar uma área pequena separada dos dados técnicos anteriores: um ponto de encontro e um caminho curto até uma descoberta, com retorno. Usar módulos leves de arquitetura/vegetação/rochas, um marco monumental distante e boa leitura espacial, sem produzir uma cidade inteira. Manter chão plano e física atual quando possível; grandiosidade pode vir de objetos visuais distantes, sem introduzir terreno/rampas/voo.

Oferecer seleção local clara de 'Área técnica' e 'Protótipo de aventura' na entrada, ou configuração equivalente simples. Servidor resolve IDs de regiões permitidas e usa a definição correta; cliente recebe/valida revisão e regras correspondentes. Não aceitar JSON de mapa enviado no join como autoridade. Cada sala usa região consistente e dados de colisão compartilhados. Não implementar streaming/transferência de jogador entre regiões a menos que essenciais estejam concluídos.

Não alterar/deslocar a edição humana do mapa técnico para abrir espaço ao protótipo. Generalizar o pipeline só no necessário para esse segundo conteúdo. Preservar compatibilidade ou migração documentada.

Se houver ferramentas de arte disponíveis, produzir um personagem de teste estilizado e poucos props originais, com fontes. Se o rig/animação não for viável, usar representação provisória expressiva e locomação simples, sem bloquear a aventura. Não gastar tentativas indefinidas em geração 3D. Pode ampliar de modo explícito o loader/validador para o subconjunto real de assets próprios necessário; não simplesmente remover validação ou aceitar scripts/cenas arbitrárias.

### N3 — Descoberta, interação e capacidade nova

Acrescentar interação contextual simples, com tecla apresentada na tela. Um objeto de descoberta permite desbloquear um único poder experimental durante a sessão. Objetivos claros e curtos: chegar ao local, interagir, usar o poder e voltar ao ponto de encontro. Narrativa/conteúdo são provisórios, sem definir origens raciais ou lore permanente.

Servidor valida objeto, distância e estado da interação. Desbloqueio é individual por sessão/personagem provisório, sem o primeiro jogador impedir os demais. Manter progresso na reconexão da mesma sessão quando suportado. Não prometer salvamento após encerrar servidor/recarregar se não houver persistência. Não criar sistema de contas ou economia para esse teste.

HUD mínimo: objetivo atual, dica de interação, indicador do poder e recarga. Chat continua acessível. Escolher layout claro com escala/resolução responsivas e sem esconder a visão. Evitar sistemas grandes de inventário/árvore de habilidades.

### N4 — Dash e um desafio de combate controlado

Implementar dash consistente com movimento autoritativo/previsão: comando único, recarga e direção validadas, caminho respeitando colisões, sem teleporte através de paredes e sem repetir a ação durante replay de entradas. Interromper/limpar entradas corretamente ao focar chat, perder visibilidade ou desconectar.

Criar um único desafio PvE: sentinela/constructo simples, com ataque bem anunciado e área/tempo legíveis, contra o qual dash e o poder descoberto possam ser usados. IA pequena (parado ou patrulha curta/perseguição simples) basta; sem pathfinding complexo ou boss.

Servidor controla acerto, dano, vida e recargas. Cliente solicita ações, nunca determina resultado. Bloquear uso sem desbloqueio, fora de alcance, em recarga ou comandos repetidos. Nenhum PvP. Cada jogador deve poder completar a demonstração sem depender do outro; se alvo for compartilhado, prever recuperação/reaparecimento e progresso individual.

A redução de dano pelo dash pode ser obtida por sair da área antes do impacto. Não introduzir obrigatoriamente invulnerabilidade se o design ainda não a definiu. Se uma janela experimental for necessária, parametrizar e colocar a escolha na revisão. Não implementar parry universal. Dano, morte e recompensa são seguros para demonstração: retorno ao ponto inicial, sem perda permanente ou moeda. Estado anterior inválido não pode ficar preso após reconexão.

Usar efeitos leves e feedback legível de preparação/impacto, dano, acerto e descoberta. Animar o necessário para compreender a ação; sofisticar apenas depois do fluxo integrado funcionar.

### N5 — Integração, testes e entrega para manhã

O painel deve conseguir iniciar e abrir a demonstração, e preservar a área técnica. Jogar o ciclo inteiro com duas sessões reais quando browser disponível. Testar entrada/saída, objetivos individuais, interação, poder, dash, dano, retorno, chat e reconexão. Verificar que o clique/tecla no chat não dispara habilidades. Se automação nativa de foco não estiver disponível, manter teste físico Windows como pendência; não chamá-lo de concluído por eventos sintéticos.

Rodar tipos/build/testes pertinentes. Acrescentar testes de comportamento significativo para servidor/ações/colisões/progresso e regressões novas; não perseguir contagem arbitrária de testes. Testar cenário de latência com a ferramenta M0.6 já existente, ao menos um perfil de 100–150 ms, se rede/movimento/ações mudaram. Reaproveitar harness sem reconstruir laboratório.

Medir a nova cena no notebook com método honesto: resolução real, qualidade, foco, FPS/frame times e contagens de objetos/efeitos. Comparar com baseline como contexto, não como prova de mesmo custo. Se próximo de 60 FPS no teste ativo, preservar; se houver queda, simplificar efeitos/sombras/complexidade antes de expandir conteúdo. Não reduzir silenciosamente metas ou qualidade mínima apenas para exibir número melhor. Uma execução de 10–15 minutos após mudanças materiais é suficiente para primeira evidência; não fazer soak toda a noite.

Capturar screenshots reais e, se suportado, vídeo curto de gameplay real. Imagens geradas não são prova de execução. Registrar memória com escopo identificado; investigar crescimento persistente se surgir, sem tratar aumento de heap por GC como vazamento provado. Fazer checks pertinentes de processos próprios e encerramento.

Criar checkpoint final e pacote local restaurável, com lockfile, fontes/dados/assets e manifesto; excluir segredos, dependências instaladas e caches. Verificar conteúdo e hashes uma vez. Preferir deixá-lo pronto para iniciar pelo painel, sem carga de bots, benchmarks ou servidores de teste órfãos. Se deixar um processo aberto para demonstração, documentar exatamente a instância e como encerrar.

## 6. Backlog autônomo após os essenciais

Escolher melhorias pelo valor para experiência e risco, sem pedir permissão: melhorar feedback de combate; ajustar câmera/oclusão; legibilidade do HUD; corrigir gargalos medidos; pequenos emotes/gestos sociais; opções simples de volume/gráficos/controles; melhorar ergonomia de adicionar/duplicar objetos e painel. Uma melhoria por vez, com versão integrada preservada.

Regiões conectadas por portal, mais um inimigo ou personagem com animação são extensões possíveis só se o ciclo principal e testes estiverem completos. Não começar todos. Não avançar para monetização, conteúdo massivo, dezenas de raças, inventário completo, persistência de contas ou framework multiagente.

## 7. Como decidir sem o usuário

- Decisão reversível dentro do protótipo: escolher, implementar e registrar como temporária; não esperar aprovação.
- Referência/asset indisponível: usar alternativa provisória e seguir nas frentes independentes.
- Tentativas repetidas sem progresso: após aproximadamente três tentativas distintas ou cerca de 30–45 minutos sem evidência nova, reduzir o problema, guardar o diagnóstico e mudar de frente. Essas referências são limites de esforço, não exigência de relógio perfeito.
- Regressão: corrigir ou isolar/remover apenas a própria alteração problemática preservando checkpoint, nunca reset destrutivo do repositório.
- Mudança de produto duradoura, custo, publicação ou passo humano: registrar em revisão e continuar no que independe dela. Não simular aprovação.
- Sem mais tarefa útil dentro do escopo/recursos: consolidar relatório e encerrar limpo. Nunca manter loops/sleeps só para ocupar a noite.

## 8. Entregáveis obrigatórios

1. Código e conteúdo integrados em versão executável; nada de apenas mockup ou promessa.
2. Painel e instrução curta de abertura por duplo clique, ou limitação concreta com launcher alternativo utilizável.
3. docs/BOM_DIA.md: uma página, onde abrir, como jogar, controles, o que procurar e como encerrar. Explicar pelo comportamento do jogador, não pela estrutura de arquivos.
4. docs/REVISAO_MANHA.md: tabela com item, decisão/teste necessário, recomendação do agente, local de verificação e impacto de adiar. Incluir arte nova, valores de combate, sensação de câmera/dash, referência inacessível, pendências de foco/memória e tudo que exigiu autorização não disponível. Distinguir decisão pendente de bug bloqueante.
5. docs/NIGHT_REPORT.md: concluído/parcial/bloqueado por fase, testes realmente executados, métricas reais, falhas encontradas/corrigidas, limitações, arquivos relevantes, checkpoints e próximos passos recomendados.
6. STATUS/DECISIONS atualizados, evidências reais e fontes de assets. Incluir registro do que foi visto/produzido, sem inventar verificações.

Não declarar aprovação artística ou diversão comprovada. Ao terminar, a mensagem final deve ser curta e conduzir o usuário a BOM_DIA e REVISAO_MANHA, sem exigir que ele leia todo o histórico de execução.

## 9. Prompt para iniciar a missão

Execute a missão autônoma noturna deste arquivo no repositório existente. Estou ausente e autorizo implementação, criação de conteúdo/arte de protótipo, testes, correções e decisões reversíveis sem pausas por etapa. Esta autorização substitui as antigas instruções de parar em M2 ou aguardar minha aprovação para protótipos de arte/combate; atualize AGENTS/CTX para refletir isso. Preserve as decisões permanentes do jogo e os limites de gastos/publicação/segurança.

Progrida de N0 a N5: checkpoints, painel local de operação, recorte explorável, descoberta de um poder, dash e um desafio PvE simples, integrados ao multiplayer existente. Priorize um ciclo jogável completo e estável. Use a referência D fornecida quando acessível; não bloqueie gameplay/ferramentas se faltar alguma ferramenta de arte. Não pare após uma fase concluída nem peça microaprovações. Registre decisões temporárias e impedimentos, trabalhe em alternativas independentes e mantenha docs/NIGHT_STATUS.md para retomar após perda de contexto. Use backlog apenas depois dos essenciais.

Tudo que precisar de minha decisão, autorização adicional ou teste pessoal deve ir para docs/REVISAO_MANHA.md. Entregue docs/BOM_DIA.md, relatório consolidado, evidências reais e checkpoint final. Se não conseguir tudo, entregue a melhor versão funcional com cortes explícitos, sem alegar conclusão falsa. Não gaste, publique, altere segurança ou invente identidade Git. Comece a executar agora.
