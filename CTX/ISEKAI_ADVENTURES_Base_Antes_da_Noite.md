# ISEKAI ADVENTURES — Base do projeto

Versão 0.8 — 27/10/2026

Este documento consolida as decisões atuais para o RPG independente e prevalece sobre regras antigas do projeto Roblox quando houver conflito. Ideias mantidas no plano não significam funcionalidades obrigatórias da primeira versão.

## Atualização de autoria — 29/10/2026

O usuário aprovou a usabilidade do Babylon.js Editor. M2 autoriza adotá-lo para autoria visual da região técnica, com JSON como fonte única, transações protegidas e cena derivada. Fluxo corrente: CTX/ISEKAI_ADVENTURES_M2_Edicao_de_Regioes.md e docs/WORLD_EDIT.md. Avaliações anteriores abaixo são históricas; arte final permanece adiada.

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

- Raças são escolhidas pelo jogador, não sorteadas.
- Raças mais raras podem ser desbloqueadas por conteúdo in-game.
- Haverá vantagens em manter mais de um personagem na conta, incentivando novos personagens com as raças desbloqueadas. Benefícios, compartilhamento entre personagens e alcance dos desbloqueios ainda serão detalhados.
- Cada grupo de raças começa em uma região própria, com introdução focada em mecânicas diferentes.
- Após as primeiras missões, os percursos convergem para uma cidade central.
- O mundo terá diversas profissões nas quais o jogador pode se especializar.
- A composição dos grupos de raças, suas regiões e mecânicas introdutórias não está detalhada neste documento; não inventar essas associações.
- Lista de profissões, limites de especialização e vínculos com a economia ainda serão definidos.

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
- A etapa atual é estudo em imagens com percepção tridimensional. O usuário adiou validação em 3D e construção de ambiente por serem trabalhosas. Não iniciar produção 3D como consequência da aprovação visual.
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

## Próximas definições

Plano de execução desta etapa: ISEKAI_ADVENTURES_Etapa_01_Codex.md. O usuário realiza as implementações no ChatGPT Codex, no repositório C:/Users/vaniv/DAN/IseAdv. M0.1 foi relatado pelo implementador como concluído, com typecheck/build/testes e duas sessões reais validados; não houve revisão independente do código pelo assistente de planejamento. FPS e memória ainda não medidos; aviso de bundle e commit sem identidade Git registrados como pendências no relato.

Fluxo atualizado pelo usuário: o implementador está autorizado a prosseguir por M0.2–M0.4 e preparar localmente M0.5, verificando e corrigindo cada incremento sem exigir aprovação ou repasse de relatórios ao assistente de planejamento. Substitui a antiga pausa obrigatória a cada marco. Solicitar ao usuário um teste curto de sensação de movimento/câmera após M0.2, sem bloquear trabalho independente; consolidar resultado e métricas ao final. Escalar apenas bloqueios reais, decisões materiais não resolvidas, testes sem acesso ao hardware, gastos ou publicação não autorizada. Não ampliar para produção artística ou outros sistemas do RPG. Ausência de identidade Git não bloqueia desenvolvimento e não autoriza inventar nome/email.

1. Usar a cena D aprovada como referência visual; complementar posteriormente referências de interface e movimentação.
2. Detalhar uma introdução regional para a primeira demonstração, preservando o plano de múltiplas origens e convergência à cidade central.
3. Avaliar a proposta técnica no hardware de referência identificado; alvo de jogadores já estabelecido no questionário.
4. Preparar a arquitetura e o primeiro marco de acesso/multiplayer com elementos provisórios, seguido do recorte equilibrado aprovado; preservar o adiamento de produção 3D elaborada.

Esses próximos itens são propostas de trabalho, ainda não decisões aprovadas de design.
