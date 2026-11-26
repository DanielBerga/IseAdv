# ISEKAI ADVENTURES — Base do projeto

Versão 0.14 — 02/11/2026

Este documento consolida as decisões atuais para o RPG independente e prevalece sobre regras antigas do projeto Roblox quando houver conflito. Ideias mantidas no plano não significam funcionalidades obrigatórias da primeira versão.

## Estado atual e autorização — M3, 02/11/2026

A missão noturna foi entregue. O relatório NIGHT_REPORT.md informa Jardim do Eco separado, nove GLBs originais, personagem provisório, descoberta de Eco individual, dash, sentinela com ataque anunciado e retorno ao farol; painel WinForms, supervisor e launcher locais. Informa tipos/build, 45/45 testes e dez minutos a aproximadamente 59,51 FPS em 1280×720, com dois visitantes no notebook. Esses são resultados relatados do recorte noturno; não foram repetidos nesta conversa, nem validam arte final ou carga pública.

O usuário informou que testou a maioria dos pontos da revisão e que os demais funcionaram corretamente, exceto a dúvida sobre “edição da aventura”. Esclarecido: esse item era uma capacidade ainda não implementada, não um teste humano faltante. O fluxo M2/painel ainda edita somente a região técnica; a aventura é definida por JSON e scripts de fontes. Não converter o retorno geral do usuário em comprovação individual de memória total/GPU, restauração em cópia limpa ou cada teste que não foi identificado explicitamente. Arte, balanceamento, lore e parâmetros continuam provisórios quando ainda não definidos pelo usuário.

Próximo incremento autorizado: **M3 — autoria visual da aventura**, conforme ISEKAI_ADVENTURES_M3_Autoria_da_Aventura.md. Integrar Jardim do Eco ao Babylon.js Editor e ao painel existente: selecionar região, abrir cena derivada, editar raízes por IDs estáveis, acompanhar colisões e posições lógicas de relicário/sentinela/farol, conferir/aplicar transação, reiniciar os próprios serviços e reverter com proteção de conflitos. JSON permanece fonte única. Não exigir comandos ou conversão manual de coordenadas no ciclo normal do usuário.

O Codex implementador pode executar M3.0–M3.4 sem pausas intermediárias, decidir aspectos locais reversíveis, corrigir falhas, testar e consolidar a revisão no final. Atualizar AGENTS.md/CTX se contiverem limites antigos incompatíveis. Este escopo supera antigas pausas em M2 e a limitação de autoria à região técnica; não autoriza expansão indefinida. Preservar edições humanas, processos alheios e a região técnica. Limitações reais de automação devem ser declaradas.

Não ampliar este incremento para editor próprio, adição/duplicação/exclusão arbitrária pela UI, arte final, novos sistemas de jogo, contas, persistência ou economia. Não publicar, contratar ou alterar segurança/global. Gastos e exposição externa continuam sujeitos a autorização específica. O plano é para execução no Codex com acesso ao projeto; esta conversa preparou a documentação, sem implementar M3.

Entregas: docs/EDITAR_AVENTURA.md com botões, objeto e valores exatos para um teste curto; docs/M3_REPORT.md com evidências reais e recuperação; docs/M3_REVISAO.md com pendências humanas. Não repetir grandes benchmarks sem mudança material ou preocupação nova. Concluir com versão utilizável e relatório consolidado, sem iniciar outro marco por inferência.

## Conceito e prioridades

RPG de fantasia 3D estilizada, online, acessível por navegador em computadores. Multiplayer não massivo e entrada simples. Engine e ferramentas específicas para este jogo.

Prioridades do jogador:
1. Explorar e descobrir poderes.
2. Evoluir personagens.
3. Conviver com outros jogadores.

AdventureQuest Worlds é referência de acessibilidade e comunidade duradoura, sem assumir seu estilo de jogo. Produtos físicos e eventos são possibilidades futuras vinculadas ao crescimento da comunidade.

## Ideias mantidas

- Nome: ISEKAI ADVENTURES.
- Universo: reencarnação e colisão de universos.
- Identidade própria; poderes inspirados em referências, sem copiar nomes e personagens.
- Diferentes raças e evolução racial.
- Armas, poderes espirituais, estilos corporais e transformações permanecem como ideias do projeto; sua seleção, combinação e funcionamento estão em aberto.
- Equipamentos e raridades permanecem no plano; detalhes e relações econômicas serão definidos depois.

## Raças, chegada ao mundo e profissões

- Cosmogonia e mapa macro canônicos detalhados em [docs/WORLDBUILDING.md](../docs/WORLDBUILDING.md) (`Convergência dos Ecos`, sem Faróis de Eco — chegada direta pelos **Portais de Convergência**).
- Raças são escolhidas pelo jogador, não sorteadas: **5 raças iniciais jogáveis** (`Humano`, `Celestino`, `Bestial`, `Ogro`, `Anão`) e **1 Raça Rara desbloqueável** (`Draconiano`, liberada para toda a conta após pelo menos 1 personagem concluir a etapa 4). Regiões exclusivas de despertar ficam reservadas para raças **Únicas ou acima** no futuro.
- Manter múltiplos personagens que concluem a etapa 4 eleva a **Ressonância da Conta** (`resonanceLevel`, exibida na interface da conta; efeitos numéricos de combate permanecem adiados para etapa futura).
- O primeiro continente (**Continente dos Ecos**) é um gigantesco continente terrestre com **8 territórios** (**Convergenia** no centro + **7 grandes regiões** com biomas extremamente destoantes e grandes distâncias entre centros para eventos, monumentos, segredos e uso incentivado de **montarias**), enfrentando a ameaça crescente dos **Ecos Corrompidos** vazando da colisão:
  - **Núcleo contínuo inicial (`content/regions/continent.json`):** **Convergenia** (`0, 0`) + **Planalto da Alvorada** (`Humano`, `Celestino` · NE, foco em Dash e Poder Espiritual à distância), **Mata das Feras e Espíritos** (`Bestial`, `Draconiano` · NW, foco em mobilidade, perseguição e golpes rápidos) e **Bastilha da Forja e Cânions** (`Ogro`, `Anão` · S/SE, foco em impacto corpo a corpo e leitura de área/defesa).
  - **Grandes regiões externas (planejadas para os próximos marcos):** **Salina dos Espelhos e Miragens** (Oeste/SW), **Bosques Micóticos de Umbria** (Extremo NW), **Geleira do Relógio Parado** (Extremo NE) e **Cicatriz da Colisão** (Extremo SE, endgame do continente).
- `Jardim do Eco` é mantido apenas como região técnica de testes nesta fase e não fará parte do mapa definitivo do jogo final.
- O mundo terá diversas profissões nas quais o jogador pode se especializar a partir de **Convergenia**.
- Lista de profissões, recursos por região, limites de especialização e vínculos com a economia serão definidos futuramente.

## Combate

- Dash é o principal mecanismo de redução de dano.
- Parrys estão associados apenas a habilidades de determinadas fontes; nem todos os jogadores terão essa mecânica.
- Distância, duração, recarga, invulnerabilidade e demais propriedades do dash ainda não foram definidas.
- A decisão sobre parrys não determina, por si só, todas as demais formas de defesa.

## Direção visual

- Visual menos parecido com Roblox.
- Anatomia mais humana, ainda cartoonizada, com proporções de anime.
- Liberdade para grande diversidade de silhuetas, corpos e criaturas; One Piece é referência dessa amplitude, não uma obrigação de reproduzir seu traço.
- Fantasia estilizada, identidade reconhecível e qualidade estética, sem buscar realismo.
- Sem obrigação de compatibilidade com R15 ou proporções corporais do Roblox.
- Limites de geometria e texturas serão definidos por testes; 5.000 faces não é um teto fixo.
- Anatomia geral de Blue Protocol e Dragon Quest XI como referências, com liberdade obrigatória de formas e tamanhos de One Piece Odyssey.
- Identidade imediatamente legível como em Wayfinder: silhueta, equipamento e arma comunicam características e atributos do personagem mesmo em uma olhada rápida. Isso não define classes fixas ou regras numéricas.
- Equipamentos e armas precisam adaptar-se aos diferentes formatos corporais, preservando sua identidade.
- Peles lisas, cores marcantes, roupas e equipamentos com texturas simplificadas. Evitar detalhamento realista; pelagem pode ser representada por volumes, sem fios individuais.
- Armas de proporções exageradas e criaturas com tamanhos e características fantasiosas são desejadas.
- Atmosfera de Blue Protocol, Ni no Kuni e Genshin Impact como referências, simplificando os aspectos percebidos como realistas para encontrar o equilíbrio próprio do jogo.
- Mundo com sensação de vastidão, grandes estruturas e variação de alturas da arquitetura e da geografia.
- Cidades com vida: NPCs devem transmitir a sensação de estar realizando atividades.
- Construções simples, paredes com texturas planas e estruturas reproduzíveis em variações.
- Variedade de equipamentos e contrastes visuais que escapem dos clichês de fantasia.
- Clima, ambientação e exploração recompensadora são qualidades desejadas.
- Alvo visual aprovado: cena D, identificada na imagem como 'PERSONAGENS B + AMBIENTE C', após comparação das cenas A (anime gráfico), B (cartoon com volume) e C (pictórico simplificado).
- Personagens, equipamentos e criaturas: tratamento B, volumes suaves, superfícies lisas, materiais simples e sombras graduais; preservar silhuetas legíveis e adaptação ao corpo.
- Cenários e ambientes: tratamento C, pictórico simplificado com planos de cor e pinceladas amplas, escala monumental e atmosfera acolhedora. Evitar microdetalhes e realismo.
- Integrar ambos por iluminação, paleta e sombras coerentes. A cena D é referência de direção visual; personagens, raças, cores e cidade nela ilustrados não se tornam automaticamente conteúdo definitivo do jogo.
- Na revisão da prancha foi aceita maior liberdade anatômica do terceiro personagem (pescoço muito longo, quadris largos, pernas curtas), armadura correspondente adaptada, lobo com menos recortes de pelagem e cenário simplificado.
- O adiamento inicial de produção 3D foi superado pela autorização explícita da missão noturna em 30/10/2026: produção de conteúdo/arte e sistemas experimentais está permitida dentro do plano, sem assumir aprovação artística definitiva.
- Implementação técnica de materiais, iluminação e sombreamento ainda será definida; aprovação da imagem não comprova desempenho ou fidelidade de reprodução na engine.

### Observações das galerias fornecidas pelo usuário

Os números abaixo são as posições relatadas pelo usuário nas galerias da conversa. A correspondência com imagens/URLs individuais não foi recuperada com segurança; usar as descrições como evidência e não inventar a identificação das imagens.

| Referência | Posição relatada | Aspecto apreciado |
| --- | --- | --- |
| Blue Protocol | 2 | Grandiosidade e variação das alturas e tamanhos de construções e geografia; não sua estética de estilização. |
| Blue Protocol | 3 | Cidade com vida e NPCs aparentemente ocupados. |
| Blue Protocol | 7 | Armadura adaptada ao corpo; casa simples ao fundo, paredes com texturas planas e estrutura reproduzível com variações. |
| Blue Protocol | 8 | Arma com proporções absurdas. |
| Blue Protocol | 9 | Clima e ambientação. |
| Blue Protocol | 10 | Montaria simplificada; lobo sem detalhamento de pelos. |
| Dragon Quest XI | 3 | Equipamentos simplificados e roupas sem muitas texturas. |
| Dragon Quest XI | 7, 8, 9, 11 | Criaturas com tamanhos e características exagerados e liberdade fantasiosa. |
| Wayfinder | 1 | Características legíveis imediatamente, como distinguir tanque de DPS. |
| Wayfinder | 4 | Variedade de equipamentos. |
| Wayfinder | 8 | Contrastes visuais fora do clichê de fantasia. |
| Wayfinder | 11 | Grandiosidade e sentimento de mundo vasto. |
| One Piece Odyssey | 1 | Silhuetas muito distintas. |
| One Piece Odyssey | 4 | Textura de anime simplificado, peles lisas e cores marcantes, sem detalhes realistas. |
| One Piece Odyssey | 11 | Criaturas diversas e exploração recompensadora. |
| One Piece Odyssey | 13 | Mundo vasto e estruturas enormes. |

## Requisitos técnicos e de produção aprovados

Respostas ao questionário: 2A, 3A, 4B, 5A, 6C, 7A, 8C, 9A, 10A, 11A, 12A, 13C, 14B, 15B, 16B; 17A depois C.

| Tema | Decisão |
| --- | --- |
| Equipamento obrigatório | Intel Core i5-1235U (10 núcleos / 12 processadores lógicos), Intel UHD Graphics integrada, 8 GB de RAM, Windows 11 Home Single Language 25H2. GPU usa memória compartilhada: não somar o limite mostrado de 3,9 GB aos 8 GB como memória extra. |
| Desempenho | Priorizar fluidez; buscar 60 FPS como objetivo inicial sujeito a medição, ajustando detalhes gráficos. |
| Gráficos | Ajuste automático com opções manuais. |
| População | Objetivo de aproximadamente 20–30 jogadores por região; cidade central pode comportar mais pessoas que áreas de aventura. Capacidade real e limite da cidade dependem de testes. |
| Estrutura do mundo | Híbrida: continuidade dentro de áreas maiores e transições entre elas. |
| Regiões cheias | Criar cópias da região, permitindo escolher ou acompanhar a cópia dos amigos. |
| Entrada de amigos | Link de convite e lista de amigos da conta. |
| Câmera | Terceira pessoa livre, girando ao redor do personagem. |
| Controles iniciais | Teclado e mouse. Não assumir suporte obrigatório inicial a touchpad ou controle. |
| Primeiro acesso | Visitante pode experimentar; criar conta para guardar progresso. Transferência do progresso de visitante ainda será detalhada. |
| Comunicação inicial pública | Chat de texto local, grupos e gestos; bloqueio e denúncia acompanham a proposta inicial. Voz, mensagens privadas e canais amplos não fazem parte deste escopo inicial aprovado. |
| Desconexão | Combinar tentativa de reconexão/recuperação da sessão e retorno a ponto seguro conforme a atividade. Regras e prazos ainda serão definidos. |
| Edição pelo usuário | Além de dirigir e testar, quer montar mapas e ajustar personagens, luzes e objetos visualmente. |
| Primeiros testes online | Usuário e alguns convidados pela internet. |
| Orçamento | Aceita custos pequenos, sempre aprovados previamente; nenhum valor mensal nem gasto específico foi autorizado. |
| Ordem dos marcos | Primeiro validar acesso e multiplayer com personagens provisórios, movimentação, chat e conexão; depois recorte pequeno com aproximação visual e interação multiplayer básica. Não antecipar produção elaborada de modelos/ambientes. |

## Proposta técnica inicial — sujeita à validação

Hardware informado pelo usuário identifica o notebook de referência; dados transitórios de utilização e identificadores do equipamento não são requisitos do projeto.

- Cliente: TypeScript e Babylon.js como base gráfica; sistemas de RPG e ferramentas específicas construídos sobre ela. A escolha é uma recomendação técnica, não uma medição de desempenho já realizada.
- Renderização inicial: WebGL 2; avaliar WebGPU posteriormente, sem torná-lo requisito obrigatório inicial. Conferir suporte real no navegador em testes.
- Multiplayer: Node.js/TypeScript e Colyseus, com servidor autoritativo e regiões representadas por salas. Framework não substitui a implementação de movimento, validações, convites, persistência, segurança ou regras de combate.
- Edição visual: avaliar Babylon.js Editor para composição e ajustes, mantendo formatos de dados acessíveis aos agentes. Não presumir que será equivalente ao Roblox Studio ou que atende todo o fluxo sem experimentar.
- Arte: Blender e exportações GLB/glTF quando retomada a produção de assets.
- Banco de dados, autenticação e hospedagem: selecionar na etapa correspondente; nenhum serviço contratado nem gasto autorizado.
- Objetivo experimental de renderização no notebook: buscar 60 FPS em resolução interna inicial de 1280×720, ajustável, com efeitos/sombras econômicos. Não é garantia nem resolução obrigatória de interface.
- Carregar e descarregar regiões; reutilizar materiais/geometria; controlar memória, personagens animados próximos, sombras e efeitos transparentes. Preservar formas e cores centrais do alvo visual.
- Primeiro marco: área técnica mínima com elementos provisórios, entrada como visitante, câmera, movimento sincronizado, chat e medição. Testes começam com duas sessões e crescem gradualmente. Não produzir cidade final, raças completas ou montarias neste marco.
- Validar jogo em configuração de uso e testar servidor/editor separadamente; executar cliente, editor, servidor e ferramentas simultaneamente impõe carga adicional e não equivale ao requisito de jogar em 8 GB.

Fontes técnicas consultadas:
- Babylon.js: https://www.babylonjs.com/specifications/
- Babylon.js Editor: https://editor.babylonjs.com/documentation
- Colyseus: https://docs.colyseus.io/
- Colyseus, sincronização de estado: https://docs.colyseus.io/state

## Decisões em aberto ou adiadas

- Progressão de níveis e status: curvas, fórmulas, limites e distribuição de pontos.
- Escolha e combinação de armas, estilos corporais e transformações.
- Encantamentos: retirados do plano ativo; reconsiderar futuramente.
- Economia e monetização: serão bem diferentes da versão anterior; discutir posteriormente. Não herdar loja rotativa, passe ou regras econômicas antigas.
- Validação da proposta técnica e escolha de hospedagem; limites medidos de população e desempenho. Hardware de referência já identificado.

Não assumir como requisitos atuais: nível máximo 350; três pontos por nível; limite 450 por atributo; fórmulas antigas de vida/energia; loadout de duas armas, um poder, um estilo e uma transformação; dash obrigatoriamente curto.

## Produção e direção

- Referências visuais e comparáveis são requisito do fluxo de implementação de elementos visuais e da experiência do jogo. O usuário observou resultados extremamente melhores ao fornecê-las antes da implementação.
- Antes de implementar, organizar referências e explicitar o que aproveitar de cada uma: proporções, composição, cores, materiais, movimento, interação ou outro aspecto relevante.
- Quando adequado, validar um mockup, estudo visual ou protótipo pequeno antes de expandir a implementação.
- Avaliar resultados por comparação com as referências, usando capturas, vídeos e testes. A avaliação final de qualidade permanece com o usuário.
- O usuário participa de toda a direção criativa e dos testes de qualidade.
- IAs apoiam implementação, revisão, documentação e verificações.
- A estrutura de agentes será ampliada conforme demonstrar utilidade na produção.
- Engine, ferramentas e RPG evoluem juntos, com versões jogáveis para validar decisões.
- Gastos devem ser discutidos previamente.
- Blender, modelos, referências e mockups anteriores são candidatos a reaproveitamento, mediante avaliação.

## Histórico — autorização da missão noturna, 30/10/2026

Usuário autorizou trabalho contínuo do Codex durante sua ausência, incluindo criação, implementação, testes, produção e decisões do agente para obter bastante progresso. Não há pausas de aprovação entre fases; decisões/testes humanos vão para lista final de revisão. A autorização prevalece sobre antigas instruções de parar em M2 e proibições de arte, personagem ou combate de protótipo. Não transformar escolhas experimentais em decisões permanentes de design. Permanecem aprovação prévia de gastos e limites de exposição externa/segurança.

Plano: ISEKAI_ADVENTURES_Missao_Noturna.md. Meta: painel local de operação e pequena experiência multiplayer com exploração, interação, descoberta de poder, dash e desafio PvE simples. Checkpoints, progresso recuperável e redução de escopo em bloqueios; melhorias opcionais depois dos essenciais. Implementação delegada ao Codex, não executada pelo assistente de planejamento nesta conversa. Nenhuma promessa de concluir toda a meta em uma noite.

Entregáveis: versão funcional, launcher/painel, docs/BOM_DIA.md com instruções curtas, docs/REVISAO_MANHA.md com decisões/testes/autorizações pendentes e docs/NIGHT_REPORT.md com evidências reais. Não exigir envio de relatórios intermediários.

Referência visual D identificada: Praça fantástica com heróis estilizados.png, Library ID libfile_1dacd77f08688191af6f1e4cae2858b5, https://chatgpt.com/library?file_id=libfile_1dacd77f08688191af6f1e4cae2858b5&account_id=personal . Fornecer arquivo/anexo ao agente; não presumir acesso automático pelo link. A inspeção e comparação são necessárias para alegar fidelidade. Se inacessível, trabalhar nos critérios textuais e registrar a limitação sem bloquear outras tarefas.
## Histórico — M2 e melhorias futuras, 30/10/2026

M2 entregue conforme relatório e documentação consultados: world:edit, world:apply, preview/status/undo e composição por comandos explícitos; cena derivada technical.scene, JSON fonte única, proteção de conflito e retorno por transações. Tipos/build e 37/37 testes informados. Adicionar/duplicar/excluir pela UI do Editor ainda não integrado; reinício do dev continua manual. O usuário considerou as instruções detalhadas de teste claras e práticas; não inferir resolução do foco real Windows nem execução de toda verificação humana.

Melhoria futura solicitada: pequena janela local com botões para ações existentes, dispensando abrir PowerShell e colar comandos repetidamente. Planejar interface sobre os scripts de trabalho já implementados: abrir Editor, aplicar alterações, iniciar/reiniciar/parar o jogo, abrir navegador e consultar mensagens de operação. Mostrar estado real dos processos, impedir operações concorrentes incompatíveis e preservar o trabalho/instâncias não gerenciadas pela ferramenta. Chamar processos por ações fixas, sem uma interface genérica de execução de shell. Escolha de tecnologia e implementação ficam para etapa futura; não construir agora nem exigir confirmação novamente apenas para registrar essa intenção.

Nova referência de viabilidade/experiência: Flyff Universe, descoberto pelo usuário. Gostou dos gráficos e jogabilidade e sentiu encorajamento por ser MMORPG 3D jogável diretamente no navegador. Não adotar suas mecânicas no ISEKAI ADVENTURES por inferência, nem substituir a direção visual D aprovada. Referência oficial consultada: https://universe.flyff.com/ . O exemplo demonstra a categoria de produto, não garante desempenho ou escopo do nosso jogo.
## Histórico — Editor aprovado em 29/10/2026

M1.3 relatado e documentado como concluído no recorte de bloco/decoração, com patch validado/hash/reversão, duas sessões, colisão e revisão antiga recusada, tipos/build e 26/26 testes. O usuário testou e informou: funcionou corretamente; ferramenta completa e intuitiva, semelhante ao Roblox Studio com que já tem familiaridade. Adotar Babylon.js Editor como ferramenta de autoria visual. A integração continua estreita e não equivale ainda a fluxo universal de edição.

Próximo plano: ISEKAI_ADVENTURES_M2_Edicao_de_Regioes.md, simplificando ciclos de editar/salvar/aplicar e generalizando objetos suportados, com JSON como fonte única. O usuário não deve sincronizar posições manualmente, converter unidades, nomear sessões ou operar hashes. Sem produção artística elaborada, editor próprio, combate, contas ou publicação. Foco real e acompanhamento de memória seguem pendentes quando não verificados especificamente.
## Histórico M1 e autorização do piloto — 28/10/2026

M1.1/M1.2 relatados como implementados e verificados: região por dados, validação, derivado compartilhado, duas instâncias GLB/material compartilhado, erro/retry/descarte, 22/22 testes, tipos/build e contagens de recursos retornando à base em dez ciclos. Pacote de 378 hashes conferidos segundo relatório. M1.3 anterior foi apenas avaliação documental, sem teste prático do Editor. Foco real e memória seguem pendentes.

Usuário autorizou explicitamente baixar e instalar o Babylon.js Editor oficial para piloto separado do jogo. Esta é uma exceção específica à restrição anterior de ferramenta pesada; não requer reconfirmação para o mesmo escopo. Implementação pelo agente Codex segundo ISEKAI_ADVENTURES_M13_Piloto_Editor.md. Manter JSON como fonte única, adaptar apenas alterações estreitas por IDs, sem migração para template do Editor nem importação de cena integral. Aprovação da instalação não significa adoção definitiva ou aprovação de usabilidade. Não houve instalação ou execução do piloto pelo assistente de planejamento.
## Histórico M0.6 e proposta M1 — 28/10/2026

M0.6 local entregue segundo o relatório do implementador e STATUS consultado: 17/17 testes, tipos/build; sessão gráfica de 15min05s com aproximadamente 60 FPS em três janelas medidas a 1265×718, duas sessões reais e sem desconexões; carga de 30 SDKs por cinco minutos com RTT médio de 157,24 ms e estados finais iguais; resposta visual exploratória final de 16,7–52 ms nos seis perfis. Previsão/reconciliação local introduzida; corrigida confirmação de comandos rejeitados por fila cheia. Estes resultados não validam internet nem personagens finais. A revisão do assistente de planejamento não repetiu toda a suíte.

Pendências preservadas: foco real da janela Windows com W mantido ainda não comprovado; RSS cresceu sob carga e estabilizou no idle observado, sem prova de vazamento. Usuário considerou controles adequados sob atraso conforme STATUS. M0.5 externo continua preparado, sem publicação/gasto.

Próxima etapa proposta: ISEKAI_ADVENTURES_M1_Fluxo_de_Conteudo.md, com região por dados, lifecycle de GLB mínimo e avaliação limitada de edição visual. Não autoriza arte final/cidade nem editor próprio. Não repetir benchmarks amplos sem preocupação nova; acompanhar memória nas verificações normais. Revisão humana principal na escolha do fluxo de edição visual; continuar sem repassar cada incremento ao assistente de planejamento.

## Histórico do planejamento anterior

Plano de execução desta etapa: ISEKAI_ADVENTURES_Etapa_01_Codex.md. O usuário realiza as implementações no ChatGPT Codex, no repositório C:/Users/vaniv/DAN/IseAdv. M0.1 foi relatado pelo implementador como concluído, com typecheck/build/testes e duas sessões reais validados; não houve revisão independente do código pelo assistente de planejamento. FPS e memória ainda não medidos; aviso de bundle e commit sem identidade Git registrados como pendências no relato.

Fluxo atualizado pelo usuário: o implementador está autorizado a prosseguir por M0.2–M0.4 e preparar localmente M0.5, verificando e corrigindo cada incremento sem exigir aprovação ou repasse de relatórios ao assistente de planejamento. Substitui a antiga pausa obrigatória a cada marco. Solicitar ao usuário um teste curto de sensação de movimento/câmera após M0.2, sem bloquear trabalho independente; consolidar resultado e métricas ao final. Escalar apenas bloqueios reais, decisões materiais não resolvidas, testes sem acesso ao hardware, gastos ou publicação não autorizada. Não ampliar para produção artística ou outros sistemas do RPG. Ausência de identidade Git não bloqueia desenvolvimento e não autoriza inventar nome/email.

1. Usar a cena D aprovada como referência visual; complementar posteriormente referências de interface e movimentação.
2. Detalhar uma introdução regional para a primeira demonstração, preservando o plano de múltiplas origens e convergência à cidade central.
3. Avaliar a proposta técnica no hardware de referência identificado; alvo de jogadores já estabelecido no questionário.
4. Preparar a arquitetura e o primeiro marco de acesso/multiplayer com elementos provisórios, seguido do recorte equilibrado aprovado; preservar o adiamento de produção 3D elaborada.

Esses próximos itens são propostas de trabalho, ainda não decisões aprovadas de design.




