# ISEKAI ADVENTURES — M3: autoria visual da aventura

Plano de execução para o novo agente implementador — 02/11/2026.

## Adaptação à troca de plataforma — 02/11/2026

O implementador agora é o novo agente escolhido pelo usuário, não necessariamente Codex. Primeiro executar o prompt 02_PROMPT_CONTEXTO_E_ACESSO.md e produzir ADOPTION_REPORT.md; esse diagnóstico termina antes de M3. Em seguida, o usuário envia 03_PROMPT_EXECUCAO_M3.md, autorizando a implementação sem pausas por subfase. Usar ferramentas reais da nova plataforma, mantendo os requisitos do projeto. Permissões do agente anterior não são herdadas.

A pasta original é C:/Users/vaniv/DAN/IseAdv. Se estiver em cópia importada, usar a raiz projeto/ efetiva e registrar o mapeamento. Não sobrescrever o original com o snapshot. Reconciliar a base0.14 fornecida com CTX0.13 antigo, preservar histórico e conferir alterações posteriores à transferência. M3 não foi implementado nesta preparação.

Limitação de GUI deve produzir relatório honesto e verificações alternativas identificadas; não trocar WinForms/Editor ou declarar ciclo completo validado por testar apenas código. O escopo, contratos e critérios técnicos abaixo são os mesmos do plano autorizado.

## Objetivo e autorização

Permitir que o usuário edite o Jardim do Eco no Babylon.js Editor e aplique as alterações pelo painel existente, sem copiar comandos, converter unidades ou sincronizar posições manualmente. Entregar um ciclo completo e seguro de abrir, editar, salvar, conferir, aplicar, reiniciar e jogar.

O usuário autorizou este incremento após testar a maioria dos pontos da missão noturna e informar que os demais funcionaram corretamente. A edição da aventura era uma pendência de implementação, não um teste humano faltante. Isso confirma o funcionamento relatado, sem transformar a arte provisória, valores de combate ou decisões de longo prazo em escolhas definitivas. Não inferir que cada item técnico da revisão, como memória total ou restauração em outra pasta, recebeu comprovação específica.

Executar M3.0–M3.4 continuamente, com correções e decisões locais reversíveis, sem pedir aprovação a cada subetapa. Ao final, apresentar o resultado e uma lista curta de revisão humana. O plano supera instruções antigas que limitem o trabalho a M2, proíbam integrar a aventura ou exijam pausa antes de cada incremento. Atualizar AGENTS.md e CTX quando necessário para refletir o escopo autorizado; preservar as restrições ainda aplicáveis.

Este documento orienta o agente com acesso ao repositório Windows C:/Users/vaniv/DAN/IseAdv. Não é um relato de funcionalidades já implementadas. Nesta conversa foi feito planejamento e leitura dos relatórios; a implementação passa ao novo agente do projeto após a auditoria de adoção.

## Base que deve ser preservada

- TypeScript, Babylon.js/WebGL 2, Node/Colyseus, servidor autoritativo e contratos compartilhados.
- JSON em content/regions como fonte única; content/generated é derivado. Não trocar o projeto do jogo pelo template do Editor nem importar cenas inteiras como código executável.
- Região técnica e suas edições humanas preservadas, inclusive objetos deliberadamente fora do piso. Não corrigir composições sem relação com o trabalho.
- Fluxo M2: IDs estáveis, validação, proteção por revisão/hash, diff, transações e reversão. Não relaxar essas proteções para aceitar conteúdo novo.
- Jardim do Eco: cenário separado, GLBs locais originais, relicário, poder individual, sentinela individual, retorno ao farol, dash e colisões. Progresso permanece temporário.
- Painel WinForms, supervisor e launcher existentes; aproveitar a arquitetura atual. Preservar ações fixas, processos próprios e alternativa por launcher.
- Direção visual D: personagens/equipamentos B, ambiente C. A referência foi fornecida e inspecionada na missão noturna segundo o relatório. Usar o arquivo local de referência se necessário; não redesenhar a arte nesta etapa.

Relatórios consultados: NIGHT_REPORT.md, REVISAO_MANHA.md e base do projeto. O relato noturno informa 45/45 testes, tipos/build e aproximadamente 59,51 FPS em dez minutos, a 1280×720 com dois visitantes. São evidências do recorte anterior, não medições de M3. O agente deve inspecionar o estado atual antes de usar nomes de funções, caminhos internos ou contagens como se fossem atuais.

## M3.0 — Reconhecer o estado e preparar recuperação

1. Ler AGENTS.md, CTX, package.json, docs/WORLD_EDIT.md, WORLD_EDIT_INTERNALS.md, CONTENT_PIPELINE.md, ASSETS_NIGHT.md, NIGHT_REPORT.md, REVISAO_MANHA.md e código do painel/supervisor, adaptador e região adventure.
2. Conferir alterações humanas e processos/portas já ativos. Não encerrar instâncias do usuário. Criar checkpoint recuperável dos arquivos que serão alterados, sem segredos ou dependências instaladas. Usar commit somente se a identidade Git já estiver configurada; não inventar identidade, remoto ou push.
3. Registrar baseline dos checks existentes uma vez. Investigar falhas reais; não repetir grandes ensaios de desempenho por rotina.
4. Decidir a menor extensão do adaptador que cubra os objetos reais da aventura. Documentar a decisão brevemente e prosseguir.

## M3.1 — Seleção explícita de região e cena derivada

Generalizar a seleção da região dentro do conjunto permitido, mantendo o padrão anterior da área técnica quando necessário para compatibilidade. O painel deve mostrar claramente qual região está selecionada e para qual região uma ação será aplicada.

Preparar/reabrir uma cena derivada específica da aventura, distinta de technical.scene, com os GLBs reais já existentes, posições, rotações e escalas corretas. Não substituir tudo por caixas quando o asset real está disponível. Usar representações auxiliares para colisores e áreas de interação, identificadas como guias que não viram geometria do jogo.

Selecionar no Graph uma raiz identificável e estável por objeto, com nomes legíveis e IDs preservados. Filhos técnicos de malha, conversão glTF e guias não devem se tornar a unidade normal de edição. Evitar ambiguidades de unidade, origem e eixo; o usuário opera os controles do Editor, e o adaptador cuida da conversão.

Reconhecer dados sem suporte e impedir descarte silencioso. Uma ida e volta sem mudança não deve alterar o JSON nem sua revisão. A cena antiga e o exemplo histórico permanecem preservados. Não importar scripts, câmeras, luzes ou materiais arbitrários do Editor por consequência desta extensão.

## M3.2 — Objetos visuais, colisões e interações coerentes

Escopo mínimo: mover decorações; mover os componentes de cenário com colisão; reposicionar relicário, sentinela e farol/ponto de retorno com suas funções correspondentes.

### Decorações e obstáculos

- Permitir translação e as transformações de escala/rotação que a representação atual realmente suporta.
- Quando um objeto visual representa um obstáculo, mover sua raiz deve levar junto os colisores vinculados. Quando existem vários colisores, como as colunas de um arco, preservar a relação local de cada um.
- A física atual usa colisores AABB no piso: não aceitar rotação ou escala que torne a aparência incompatível com o bloqueio. Pode restringir transformações de objetos vinculados em vez de criar agora um motor de colisão orientada. Explicar a restrição na interface/guia.
- Não ampliar automaticamente um colisor para fechar o vão de um arco. Se a transformação não pode ser representada com segurança, rejeitar e preservar a fonte.
- O usuário não deve mover o visual e depois procurar coordenadas equivalentes para os colisores.

### Relicário, sentinela e farol

- Uma única edição de posição deve atualizar a apresentação e a posição lógica usada pelo servidor: distância de interação, origem do desafio/ataque e destino seguro de retorno, conforme as relações reais do código.
- Distinguir o ponto de interação do farol de um destino seguro adjacente. Se o vínculo inclui um deslocamento para não aparecer dentro do objeto, conservar esse deslocamento e validar o destino. Não fundir pontos semanticamente diferentes só porque estão próximos.
- Para a sentinela, preservar a área lógica do desafio e as referências relacionadas. Não introduzir pathfinding nem mudar o modelo individual de combate.
- Áreas de interação e outros guias podem aparecer como volumes auxiliares. Não exigir editor genérico de propriedades para todos os parâmetros. Nesta etapa, pode manter raios/recargas/vida/dano fora da edição visual, desde que suas posições acompanhem corretamente o objeto e o limite esteja claro.
- Manter IDs e referências. Não permitir que mover um relicário crie outro ou faça um jogador perder o direito de concluir porque outro interagiu primeiro.

### Contrato e falhas

Criar ou estender um vínculo explícito entre a raiz editável e os dados associados, aproveitando o formato existente. Evitar inferência por proximidade, ordem no array, nome de arquivo ou lista de coordenadas duplicadas no código.

Validar números finitos, dimensões, limites quando aplicáveis, referências, IDs únicos e destinos viáveis. Transformações incompatíveis devem indicar o objeto, a regra e como corrigir, sem aplicação parcial. Não prometer solver geral de acessibilidade: conferir os destinos e colisões relevantes dentro do modelo atual.

Add/Duplicate/Delete pela UI do Editor NÃO são requisito de M3. A estrutura de conteúdo pode continuar sendo criada por ações explícitas já existentes. Se detectar remoção, filho alterado, reparenting ou novo objeto não suportado, orientar o usuário e preservar os dados. Não interpretar automaticamente ausência como exclusão intencional. Esse suporte poderá vir depois.

## M3.3 — Fluxo pelo painel, sem PowerShell no uso normal

Adaptar o painel atual, sem criar outro launcher ou interface concorrente. Cobrir as ações seguintes; os textos podem ser ajustados para clareza:

| Ação do usuário | Resultado esperado |
| --- | --- |
| Selecionar Área técnica ou Jardim do Eco | Exibir região e estado de edição; não aplicar em outra região por padrão oculto. |
| Abrir no Editor | Preparar/reabrir a cena correta com o procedimento seguro de M2. |
| Conferir alterações | Mostrar resumo legível de objetos afetados e efeitos associados; não exigir leitura de um log enorme para saber o que mudou. |
| Aplicar alterações | Validar a proposta completa, registrar transação e atualizar dados derivados. |
| Reiniciar jogo | Encerrar/iniciar apenas os serviços gerenciados pelo painel, usando a revisão nova. |
| Abrir jogo | Abrir a URL real da instância gerenciada; orientar seleção da mesma região editada. |
| Reverter última aplicação | Identificar a transação/região, explicar o que será revertido e proteger alterações posteriores. |

Pode combinar ações se isso simplificar o ciclo, por exemplo Aplicar e reiniciar, contanto que o estado seja explícito e o reinício não ocorra após validação rejeitada. Informar que reiniciar encerra sessões e perde o progresso provisório; essa é uma confirmação operacional concreta, não um pedido ao assistente de autorização para continuar o desenvolvimento.

Reutilizar o comportamento seguro de M2 para Editor aberto e salvamento. Se uma operação exigir fechar as janelas do Editor/Dashboard, explicar isso antes de falhar; não matar o Editor para contornar o procedimento. Ctrl+S e conclusão do salvamento continuam sendo ações do usuário, a menos que exista suporte explícito e confiável para automatizá-las.

Operações assíncronas não podem congelar a janela; desabilitar ações incompatíveis enquanto trabalham. Mostrar em português progresso, sucesso, falha e ação seguinte. Preservar logs úteis e o erro original. Não permitir comandos arbitrários, caminhos vindos de mensagens de rede ou comandos montados a partir de texto livre.

A reversão do JSON não autoriza sobrescrever uma cena com trabalho não aplicado. Arquivar/preservar a cena e exigir escolha clara antes de regenerá-la. Mudanças em ambas as fontes devem produzir conflito claro, sem adivinhar qual lado vence. O painel deve facilitar um caso normal, não esconder a proteção de conflitos.

Se o jogo é uma instância não gerenciada ou há porta ocupada, informar o estado e preservar o processo existente. Não usar encerramento genérico de node.exe. Manter isolamento do seletor técnico/aventura, saúde real e URLs/portas do supervisor; não copiar 5173 ou 5190 sem conferir o modo em uso.

## M3.4 — Verificação e entrega

Executar tipos, build e testes adequados à mudança. Estender os testes comportamentais existentes, sem buscar uma quantidade artificial de casos.

Cobertura necessária:

- Round-trip sem alteração para as duas regiões, sem reescrita ou revisão nova desnecessária.
- Uma decoração movida, um obstáculo movido com seu bloqueio, um objeto com múltiplos colisores e as três entidades lógicas reposicionadas.
- O visual não muda de orientação inesperadamente ao reabrir o GLB; conversões e hierarquia preservadas.
- Aplicação inválida, conflito de fonte/revisão, filho/reparenting sem suporte: rejeição sem perda de dados ou transação parcial.
- Reversão de aplicação válida e recusa quando houve mudança posterior; uma região nunca reverte a outra por engano.
- Painel/supervisor: região correta por ação, concorrência, falha de validação sem reinício, portas ocupadas e preservação de processos alheios.
- Cliente antigo continua recusado quando a revisão de conteúdo não coincide; reinício é necessário, não edição multiplayer ao vivo.

Fazer pelo menos um ciclo prático: Editor real → salvar → aplicar → reiniciar pelo fluxo entregue → abrir duas sessões → verificar objeto/colisão e relicário/sentinela/retorno nas novas posições. Confirmar progresso independente e ausência de ações enquanto o chat recebe texto. Validar que interagir no lugar antigo não funciona mais, inclusive com pedidos enviados diretamente no teste do servidor. Não desativar a checagem de distância para fazer o ensaio passar.

Testar a janela nativa quando houver ferramenta/permissão disponível; testes do supervisor não provam cliques ou layout da GUI. Se não houver acesso, registrar exatamente essa limitação, testar o componente disponível e entregar um guia humano curto. Não trocar uma evidência ausente por declaração de sucesso.

Reutilizar cenário/arte existentes. Se custo de renderização não mudou materialmente, uma verificação curta de render/carga/descarte é suficiente; não repetir dez ou quinze minutos de benchmark sem motivo novo. Se houver mudança relevante de recursos ou comportamento de rede, medir o recorte afetado com condições explícitas. Editor + jogo simultâneos não são prova do requisito de jogar em 8 GB.

Para prova, usar uma transação de teste ou checkpoint e restaurar o conteúdo aprovado depois, preservando quaisquer mudanças humanas posteriores. Não entregar o mapa todo deslocado por causa dos ensaios. Registrar como reproduzir uma alteração simples sem depender do estado de uma sessão secreta.

### Arquivos de entrega no repositório

- docs/M3_REPORT.md: fases, decisões, testes realmente executados, evidências, limitações e recuperação.
- docs/EDITAR_AVENTURA.md: guia curto com nomes exatos dos botões e cena. Nada de 'execute o fluxo habitual'.
- docs/M3_REVISAO.md: somente testes humanos/decisões que ainda precisam de resposta. Separar funcionalidades ausentes de testes não executados.
- Atualizar docs/WORLD_EDIT.md, STATUS.md, CTX e documentação do painel, evitando guias contraditórios. Preservar relatórios históricos como evidência datada.
- Checkpoint/pacote conforme a prática atual, sem segredos/dependências; conferir hashes se produzir arquivo de entrega. Não prometer instalação reproduzida em outra pasta sem executar.

O guia humano deve levar cerca de cinco minutos para uma edição representativa, sem navegação por coordenadas adivinhadas:

1. Abrir painel e escolher Jardim do Eco.
2. Abrir a cena correta no Editor e selecionar uma raiz pelo nome exato fornecido.
3. Fazer uma mudança pequena com valor/alvo já conferido pelo agente, em um lugar livre; salvar e esperar terminar.
4. Conferir/aplicar pelo painel e reiniciar a instância gerenciada.
5. Abrir duas sessões e verificar mudança visual e comportamento relacionado.
6. Reverter pelo painel e conferir o retorno; explicar o procedimento seguro de reabertura da cena.

Dar também um teste curto de objeto interativo para confirmar que posição visual e lógica acompanham juntas. Usar o valor real da versão entregue, não um exemplo possivelmente fora dos limites. O usuário não precisa editar JSON, executar scripts ou acompanhar hashes para esses testes.

## Limites e critério de conclusão

Não criar editor próprio, terreno, streaming, OBB, novo sistema de combate, contas, persistência, economia, armas, transformações, novas raças ou conteúdo adicional. Não refinar a arte final por consequência desta etapa. Se um pequeno ajuste no contrato é necessário para a autoria coerente, está autorizado; documentar e migrar explicitamente, sem apagar campos desconhecidos.

Nenhum gasto, serviço pago, API paga adicional, publicação, convite externo, conta de serviço ou alteração de firewall/segurança/global está autorizado. Se uma ação necessária exigir aprovação técnica real que não possa ser obtida, concluir todo o restante e registrar o bloqueio; não contornar a restrição. Não repetir perguntas de autorização sobre o escopo local já concedido.

Concluído quando os objetos e as três entidades funcionais da aventura podem ser reposicionados pelo Editor, os dados associados acompanham corretamente, o painel opera o ciclo sem comandos manuais, a área técnica continua funcionando e a reversão protege trabalho humano. Entregar essas capacidades e parar com o relatório consolidado; não iniciar outro marco por inferência. Bloqueios reais devem produzir entrega parcial honesta e lista precisa do que falta.

## Como iniciar

Usar primeiro 02_PROMPT_CONTEXTO_E_ACESSO.md e, após a auditoria, 03_PROMPT_EXECUCAO_M3.md. Esses prompts substituem o antigo prompt de lançamento no Codex.
