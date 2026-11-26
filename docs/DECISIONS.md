# Servidor Unificado em Porta Única para Túnel (`CLIENT_DIST` + `scripts/tunnel-local.mjs`), 26/11/2026

- **Servir `apps/client/dist` via `express(app)` no próprio servidor Colyseus quando `CLIENT_DIST` está definido (`apps/server/src/server.ts`, `apps/server/src/config.ts`):** em vez de exigir que o usuário instale e configure Caddy manualmente para unir `:5173` e `:2567`, o próprio servidor Node já existente pode servir os estáticos em `127.0.0.1:2567` sob `same-origin` sem novas dependências npm e sem afetar os testes/rotas padrão quando `CLIENT_DIST` não é informado.
- **Preservação estrita de `ALLOWED_ORIGINS` (`scripts/tunnel-local.mjs`):** em vez de afrouxar `config.ts` para aceitar qualquer origem em modo túnel, o script `tunnel-local.mjs` aceita a URL `https://...` via `--origin`, detecção automática do `cloudflared` ou entrada no terminal e reinicia o processo filho com a origem exata liberada.

---

# CascadedShadowGenerator (3 Cascatas), Callback Pós-GLB do Herói e ShiftLock em `targetScreenOffset`, 26/11/2026

- **CSM de 3 cascatas em vez de `ShadowGenerator` único (`apps/client/src/atmosphere.ts`):** um único frustum ortográfico de `±140 m` em `1024×1024` diluía a resolução para `~27 cm/texel`. O `CascadedShadowGenerator` concentra a primeira cascata perto da câmera (`lambda = 0,78`, `stabilizeCascades = true`), dando borda definida a personagens e árvores sem sacrificar o alcance de `260 m`.
- **Registro pós-fetch de `hero.glb` e offset *over-the-shoulder* (`apps/client/src/hero.ts`, `apps/client/src/scene.ts`):** `heroFactory` aceita `onMeshesChanged` para reinscrever as malhas reais após `populateFromGlb()` substituir o *fallback*, e `camera.targetScreenOffset` desloca o personagem para a esquerda sob `ShiftLock` mantendo a mira central livre.

---

# Sombras Focadas no Jogador, Física Vertical em `vertical-motion.ts` e ShiftLock no Cliente, 26/11/2026

- **`ShadowGenerator` ortográfico móvel (`±140 m`) + `rimLight` (`apps/client/src/atmosphere.ts`):** em vez de cobrir `28 km` com cascatas pesadas na Intel UHD, o frustum ortográfico de `1024×1024` acompanha a posição do foco a cada frame junto de uma luz direcional de contorno (`rimLight`), garantindo sombras nítidas perto do jogador e custo previsível.
- **Física vertical e ShiftLock no cliente sem alterar o protocolo `MoveInput` (`apps/client/src/vertical-motion.ts`, `apps/client/src/input.ts`):** pulo (`Espaço`), queda de viadutos e **`Voo Livre (V)`** operam sobre `terrainY` no loop de renderização preparando a base mecânica de montarias voadoras, mantendo `Space = dash` intocado em `technical` e `adventure` (`KeyX` assume o dash em `echoes-continent`).

---

# Viadutos Monumentais da Bastilha via `ThinInstance` (5 Draw Calls) e `viaductDeckY` em Dois Níveis, 26/11/2026

- **Estrutura multi-material em `ThinInstance` sem inflar `continent.json` (`apps/client/src/bastilha-viaducts.ts`):** em vez de adicionar centenas de blocos individuais ou gerar GLBs pesados para os vãos de `1,96 km` e `3,12 km`, toda a alvenaria basáltica, pista, vigas de ferro, detalhes em bronze e braseiros dos 2 viadutos são instanciados em apenas 5 *draw calls*, com sapatas até `Y = -112 m` e rampas de `55 m` encaixadas nos platôs originais.
- **Caminhabilidade sobre/sob os arcos sem colisor plano que impeça passar por baixo (`apps/client/src/scene.ts`):** `terrainY` só eleva o personagem para `viaductDeckY` quando sua cota prévia (`prevY`) ou o solo local está próximo do tabuleiro/rampa, mantendo livre a circulação pelo fundo do cânion e fiorde sob os vãos.

---

# Elementos de Convergência e Detritos de Sutura via `ThinInstance` (5 Draw Calls), 26/11/2026

- **Ancoragem progressiva por `chunkStreamer.heightAt` em `apps/client/src/border-props.ts`:** em vez de pré-computar alturas via *raycast* ou adicionar centenas de entradas em `continent.json`, as 5 malhas-mestre (`portalPillar`, `portalCrystal`, `iceSaltShard`, `basaltSpike`, `umbraCluster`) são preenchidas por `thinInstanceSetBuffer` conforme os *chunks* carregam (`alwaysSelectAsActiveMesh = true`, `isPickable = false`), somando apenas 5 *draw calls* para o continente inteiro.

---

# Avaliador Contínuo de Suturas Tectônicas (`sampleBiomeWeights`) Separado da HUD, 26/11/2026

- **Fronteira visual orgânica preservando `continentSectorName` no servidor (`apps/client/src/terrain-biomes.ts`, `apps/client/src/atmosphere.ts`):** em vez de mudar `continentSectorName` em `packages/shared/src/index.ts` (que sustenta contratos/testes do servidor e texto da HUD), o cliente calcula pesos contínuos a partir das mesmas equações de sutura de `scripts/build-continent-base.py` com *domain warp* e costura mineral, evitando divisas retas e mantendo atmosfera e chão sincronizados.

---

# Splatting Procedural em Vertex Colors + Águas Locais em Camadas Leves, 26/11/2026

- **Coloração por *vertex colors* nos *chunks* em vez de *multi-texture splatting* em shader customizado (`apps/client/src/terrain-biomes.ts`):** aproveita a densidade de `15,625 m` do LOD0 para variar solo, ruído, baixa altitude, praça central e escarpas rochosas sem aumentar *samplers* de textura ou *shaders* pesados na Intel UHD 8 GB, mantendo `StandardMaterial` único compartilhado pelos *chunks*.
- **Águas regionais como malhas isoladas sem alteração da cota do mar (`apps/client/src/water.ts`):** em vez de perfurar ou duplicar malhas de terreno, a lagoa elevada da *Salina* (`-31,5 m`) e o rio da *Mata das Feras* (`+36,0 m`) usam malhas translúcidas pontuais posicionadas acima do leito esculpido e abaixo das margens/vaus, mantendo `isPickable = false` e zero impacto sobre `terrainY`.

---

# SkyDome Procedural e Iluminação Dupla Sem Shadow Map para Continente `28 km`, 26/11/2026

- **SkyDome por *ShaderMaterial* analítico + `DirectionalLight` sem sombras em tempo real (`apps/client/src/atmosphere.ts`):** em vez de carregar *skyboxes* PNG por região ou ativar *shadow maps* em escala de quilômetros (que consumiriam VRAM e largura de banda na Intel UHD 8 GB), o céu é desenhado em uma única esfera infinita procedural sem texturas e o relevo das mesas/cânions é ressaltado por luz direcional solar rasante somada à `HemisphericLight` céu/solo, mantendo `technical` e `adventure` intactas.

---

# Fatiamento em Chunks Binários `129 × 129` (`uint16`) + 4 LODs em Runtime, 26/11/2026

- **Heightfield binário `uint16` em vez de múltiplos GLBs por bloco:** exportar `79` GLBs decimados individuais aumentaria tráfego HTTP e impediria troca barata de resolução sem triplicar assets. O *heightfield* `129 × 129` quantizado (`2,57 MB` para os `28 km × 16 km`) permite construir LOD0..LOD3 (`15,6 m` a `125 m`), evitar frestas com *skirts* de `28 m`, manter normais contínuas nas emendas e resolver `terrainY` em $O(1)$ sem *raycast* por frame.
- **Preservação do `continent-base.glb` no contrato `continent.json`:** `continent.json` e `continent.scene` (Babylon.js Editor) não precisaram ser alterados; em runtime no navegador, `ContinentTerrainStreamer` assume terreno e altitude assim que o raio próximo (`4,5 km`) carrega, mantendo o GLB como fallback e comparação instantânea via **`Chunks LOD (L)`**.

---

# Locomoção Veloz e Painel de Avaliação Restritos a `echoes-continent`, 25/11/2026

- **Multiplicador em `MoveInput.speed` sem mudar o schema `Visitor`:** em vez de adicionar campo replicado ao schema `Visitor` (o que impactaria snapshots de rede e separação de estado), `MoveInput` ganhou `speed?: ContinentSpeedTier` validado pelo servidor e replayado por `movementStep`/`LocalPrediction`, garantindo ausência de *rubberbanding* em até `400 m/s` (`80×`) e mantendo `technical_region` e `adventure_region` estritamente travadas em `5 m/s`.
- **Canal `eval` isolado para inspeção continental (`ContinentRoom`):** teleporte (`teleport` com *clamp* nos limites `28 km × 16 km`, desvio de AABB e `eval-ack` para `view.snapTo`) e restauração de vida/recargas (`resetCooldowns`) são aceitos exclusivamente quando `regionKey === 'continent'`, acoplados a ferramentas locais não invasivas (câmera livre até `18 km`, *wireframe* descongelando materiais GLB sob demanda, névoa, balizas 3D não selecionáveis e leitura de cota `Y`/FPS).

---

# Escala Real `28.000 m × 16.000 m` em `continent.scene` e Cliente (`SX=100, SY=35, SZ=100`), 25/11/2026

- **Fator horizontal `100×` e vertical `35×` sobre `continent-base.glb`:** em vez de regenerar a malha mestre para vértices de `28.000 m` (o que quebraria densidade sem *streaming* por *chunks*), `continent-base` foi escalado no contrato `content/regions/continent.json` com `x: 100, y: 35, z: 100`, preservando `~24,17 km × 13,33 km` de massa continental e elevações de até `+525 m` (picos alpinos da *Geleira*) com mar em `-63 m` (`-1,8 × 35`), evitando desníveis extremos que ocorreriam em `y: 100` (`+1.500 m`).
- **Compatibilidade com Editor, Câmera e Objetos `1:1` (`scripts/world-edit.ts`, `scripts/world-workspace.ts`, `apps/client/src/scene.ts`, `packages/shared/src/index.ts`):** plano do mar/piso passou a multiplicar `-1,8` (`-180` cm) pelo `scale.y` do `continent-base`, câmera e *raycast* `terrainY` foram ampliados (`maxZ` `45–60 km`, zoom `1.200 m`, raio `2.500 m`), limites de `continentSectorName` escalados `100×` e objetos/spawns regionais das 3 raças posicionados nos platôs planos com `Y` calibrado por *raycast* mantendo *Convergenia* em `(0, 0)` na escala humana `1:1`.

---

# Escultura Regional R7 · Cicatriz da Colisão (`Continente_Base`), 25/11/2026

- **Abertura da caldeira fechada para arena em 2 níveis com brecha WNW (`scripts/build-continent-base.py`):** substituída a cratera fechada em 360° e as fissuras estreitas `cos ** 10` por uma arena plana de 2 níveis (patamar intermediário `+3,80 m`, piso amplo `+1,25 m` e pedestal central plano em `+2,07 m`), aberta a Oeste-Noroeste (`ang_cal ~ 2,78 rad`) por `breach_mask` para conectar o *Platô NW* (`+4,15 m`) diretamente ao epicentro.
- **Substituição de ruído pontiagudo por 4 fendas radiais explícitas e recuo costeiro:** adotadas 4 polilinhas largas (`d_rifts`) e máscara `coast_safe_c` sobre `rim_1`/`rim_2`/`outer_shatter`, eliminando serrilhados triangulares no topo das cristas e preservando os 2 materiais neutros e zero estruturas ao concluir o ciclo das 7 regiões externas.

---

# Escultura Regional R3 · Bastilha da Forja e Cânions (`Continente_Base`), 24/11/2026

- **Verticalização em 3 níveis no cânion e eliminação da linha d'água serrilhada (`scripts/build-continent-base.py`):** substituída a parede única abrupta de `h_bastilha` por três cotas estruturadas (bastiões superiores `+4,85..+5,55 m`, terraço intermediário de forja `~+2,55 m` e cais/pedreira seca `+0,42..+0,66 m`), enquanto a cabeceira da baía sul passou a usar máscara elíptica `fjord_head` e limpeza restrita ao canal `[560..660, 402..496]` para extinguir os dentes horizontais de `yy=390` sem corroer os promontórios laterais.
- **4 cabeceiras planas alinhadas aos futuros viadutos:** posicionados pares opostos simétricos em `(18,0; -28,0)`/`(37,0; -33,0)` (`+5,25 m`) e `(5,5; -42,5)`/`(36,5; -46,0)` (`+4,45 m`), além de platô plano `(52,0; -20,5) = +4,85 m` alinhado a `spawn-21..30`, sem construir pontes ou edifícios na etapa de escultura de terreno.

---

# Escultura Regional R4 · Salina das Miragens (`Continente_Base`), 24/11/2026

- **Supressão de polígonos dentro da lagoa espelhada e adição de bancos de sal (`scripts/build-continent-base.py`):** `salt_ridges` e ruído `fbm` foram zerados pela máscara `lagoon_clear` dentro da lagoa espelhada orgânica (`-1,18 m`, preservando `(-60, -18) < 0`), destacando o contraste entre o espelho d'água, a crosta poligonal a `-0,55 m` e as duas ilhas planas secas (`+0,23 m` e `+0,34 m`).
- **Sutura sudeste fechada em `1,15 m` e rampa para a Bastilha:** `fault_salina_e` foi reduzida para `1,15 m` e aberta por `salina_trails` (`(-32,-11) -> (-22,-22,5) -> (-15,5;-25)`), conectando o piso da *Salina* (`-0,55 m`) aos platôs da *Bastilha da Forja* (`+4,95 m`).

---

# Escultura Regional R5 · Bosques Micóticos de Umbria (`Continente_Base`), 24/11/2026

- **Substituição de crateras Voronoi por 3 bacias e 2 dolinas explícitas (`scripts/build-continent-base.py`):** as crateras celulares `voronoi_edge` criavam cortes próximos à falésia noroeste e dificultavam a leitura de espaços jogáveis; foram substituídas pelas bacias planas em `(-55,5; 16,0)`, `(-59,5; 31,0)` e `(-83,5; 22,5)` e por duas dolinas posicionadas fora das trilhas com recuo costeiro `sstep(0.68, 0.92, land_val)`.
- **Ligação em circuito Leste-Oeste e descida para a Salina:** `passes[3]` foi estendida até `(-53,5; 15,5)` em `+3,65 m` e conectada por `bosques_trails` à trilha vinda da *Mata das Feras* (`+4,65 m`), à península oeste (`+3,20 m`) e a uma passagem sul (`-63,8; 1,8 -> -65,0; -4,5`) que atravessa `south_ridge` (`sigma = 1,95 m`, `fault_salina_n = 1,10 m`) rumo à *Salina das Miragens*.

---

# Escultura Regional R2 · Mata das Feras e Espíritos (`Continente_Base`), 24/11/2026

- **Alinhamento de clareiras aos spawns e correção de `passes[2]` (`scripts/build-continent-base.py`):** a *Clareira Noroeste* (`(-32,0; 31,5)`, `~+4,45 m`) foi dimensionada para cobrir integralmente os spawns de despertar da região (`spawn-11..20` em `x = -36..-28, z = 28..31` no `continent.json`), e `passes[2]` passou a desembocar suavemente na *Clareira Sul* (`+3,45 m`), eliminando a trincheira seca deixada pelo término antigo em `(-20, 28)` a `+2,2 m`.
- **Vale fluvial em 2 níveis e vau contínuo:** o cânion fluvial recebeu terraço aluvial (`~+1,85 m`) + canal interno (`~+0,85 m`) com abertura da foz (`river_mouth_open`), e a trilha entre *Clareira Sul* e *Clareira Central* cruza `main_river` rebaixada em vau (`(-14,2; 29,8) = +1,54 m`) para não barrar o leito do rio nem inserir pontes antes da fase de estruturas.

---

# Escultura Regional R6 · Geleira do Relógio Parado (`Continente_Base`), 24/11/2026

- **Supressão de ruído em degraus e isolamento de arenas (`arena_clear` em `scripts/build-continent-base.py`):** removidos os blocos caóticos `ice_slabs` e as ondas apertadas de `3,3 m` na *Geleira do Relógio Parado*; cada uma das 3 arenas concêntricas passou a usar máscara `arena_clear` para zerar `alpine_peaks` no interior, garantindo fundo plano caminhável com bisel externo baixo e preservando `(40, 48) = +6,94 m > 5 m`.
- **Recuo costeiro da moldura alpina e conexão Oeste:** `north_rim` e `ne_massif` foram recuados pela máscara `sstep(0.68, 0.92, land_val)` para eliminar picos serrilhados na linha de falésia costeira, e adicionada a passagem oeste `(18,5; 38,5) -> (8,5; 39,5) -> (-1,5; 40,5)` ligando a *Geleira* à *Mata das Feras* sem estruturas avançadas nem alteração dos 2 materiais neutros.

---

# Escultura Regional R1 · Planalto da Alvorada (`Continente_Base`), 24/11/2026

- **Rampas e passagens por polilinha com elevação contínua (`polyline_track_np` em `scripts/build-continent-base.py`):** introduzido rastreamento por segmento 3D `(x, y, z)` com mistura larga nos ombros (`w_tr`) para esculpir trilhas curvas (*Mesa Oeste -> Sela -> Mesa Leste*, *Passagem Norte* e *Descida Sul-Leste*) sem degraus abruptos no meio do caminho nem perda dos platôs planos de combate/exploração.
- **Separação entre trilha Sul-Leste e gargantas secas:** inspeção visual do primeiro render revelou que a trilha Sul-Leste cruzava e barrava `gully_c`; a rota foi deslocada para a crista entre `gully_w` e `gully_c` (`(42,14) -> (47,5) -> (50,-4) -> (49,-15)`), mantendo as três gargantas secas contínuas e desobstruídas até a escarpa sul, preservando os 2 materiais neutros e zero estruturas nesta etapa.

---

# Refinamento da Escultura Macro (`Continente_Base`, `0,65 m` + Suturas Tectônicas), 24/11/2026

- **Separação entre malha mestre no Blender e GLB de protótipo WebGL (`scripts/build-continent-base.py`):** o arquivo fonte [continent-base.blend](file:///C:/Users/vaniv/DAN/IseAdv/content/sources/continent-base.blend) mantém a escultura suave completa em `GRID_STEP = 0,65 m` (`115.870` triângulos com *Shade Smooth* + `Sharp Edges` acima de `33°`), enquanto [continent-base.glb](file:///C:/Users/vaniv/DAN/IseAdv/apps/client/public/assets/continent/continent-base.glb) é exportado a partir de cópia decimada (`ratio = 0,24`, `27.807` triângulos) com recálculo de normais e *winding* para manter fluidez em Intel UHD 8 GB até a etapa de fatiamento por *chunks* (`28.000 m × 16.000 m`).
- **Colisão direta entre regiões e leitura neutra:** removidas as cores por bioma e adotados 2 materiais neutros (`mat-terreno-escultura`, `mat-base-submersa`) com suturas tectônicas estreitas (`1,6 m`) e 6 gargantas estreitas de acesso a partir de *Convergenia*, evidenciando apenas pela forma geológica cada território sem adicionar estruturas avançadas.

---

# Modelo Base Bruto do Continente dos Ecos (`continent-base.glb`), 24/11/2026

- **Escala métrica fiel às referências (`1 quadrado = 10 m`, `3,78 px/m`, `bounds: 280m × 160m`):** calibrado a partir da grade do mapa de limites (`1024 × 572`, centro `(0, 0)` de *Convergenia* em `(530; 280,5)` px) e alinhado pixel a pixel ao mapa tematizado (`content/reference/continent-bounds-map.jpg` e `continent-themed-map.jpg`), mantendo a praça central de *Convergenia* compatível com as construções existentes e o continente completo em `~241 m × 133 m` rodeado de mar (`#2b5d78` em `y = -1,8 m`).
- **Gerador reprodutível e geometria leve (`scripts/build-continent-base.py`, `content/sources/continent-base.blend`, `apps/client/public/assets/continent/continent-base.glb`):** construído no Blender 5.2.1 LTS via *Marching Squares* (`passo 2,5 m`) sobre máscara costeira extraída por *flood-fill* oceânico (preservando espelhos da Salina, descartando rosa dos ventos, escala gráfica e fumaça vulcânica sobre o mar) com saia costeira em 2 anéis sem tampa inferior (`4.693` vértices, `9.032` triângulos, `0` arestas *non-manifold* e `9` materiais PBR planos sem texturas externas, dentro da Direção D / Tratamento C).
- **Orientação e suporte em terreno no cliente e no Editor (`apps/client/src/scene.ts`, `apps/client/src/camera.ts`, `scripts/world-edit.ts`, `scripts/world-workspace.ts`):** `continent-base` entra em `content/regions/continent.json` com `rotationY: Math.PI` para alinhar `(+X Leste, +Z Norte, +Y Cima)` entre Blender, Babylon Runtime e `continent.scene` do Babylon.js Editor. `extractGlbPrimitives` passou a ler buffers glTF via `DataView` (suportando índices `Uint8`/`Uint16`/`Uint32` e multi-primitivas de Blender sem restrição de alinhamento). O cliente amostra a altura do terreno por `Ray` com cache por visitante para apoiar personagens, anel de seleção e alvo da câmera mantendo a simulação autoritativa 2D em XZ intacta, e `continentSectorName` foi expandido para reconhecer as 8 regiões do continente.

---

# WB-5 · Planejamento do Continente Macro Inicial (`Continente dos Ecos`), 17/11/2026

- **Retirada dos Faróis de Eco:** o conceito de *Faróis de Eco* foi removido do cânone; almas reencarnadas atravessam diretamente **Portais de Convergência** para chegar ao mundo convergido (mantendo o identificador técnico `hub` no protótipo para compatibilidade).
- **Macro-estrutura assimétrica em 8 territórios (`docs/WORLDBUILDING.md`, `CTX/ISEKAI_ADVENTURES_Base_do_Projeto.md`):** o primeiro continente combina o núcleo contínuo inicial (**Convergenia** + **Planalto da Alvorada**, **Mata das Feras e Espíritos** e **Bastilha da Forja e Cânions**) com **4 grandes regiões externas** de biomas e temas extremamente destoantes (**Salina dos Espelhos e Miragens**, **Bosques Micóticos de Umbria**, **Geleira do Relógio Parado** e **Cicatriz da Colisão**).
- **Escala gigante e montarias:** adotadas grandes distâncias entre os centros das regiões para comportar eventos, ações, missões, monumentos, segredos e paisagens ao longo do trajeto, incentivando o uso de **montarias**.
- **Despertar de `Draconiano` e futuras raças:** `Draconiano` (Raça Rara) passa a despertar na **Mata das Feras e Espíritos** junto aos Bestiais; novas regiões exclusivas de despertar ficam reservadas apenas para raças **Únicas ou acima**.
- **Ameaça central e adiamento explícito:** **Ecos Corrompidos** vazando da colisão dos mundos formam o conflito crescente do continente. Profissões e recursos por região não foram definidos nesta etapa e ficam para decisão futura.

---

# Continente Macro · Continente dos Ecos e Cidade Central Convergenia, 16/11/2026

- **Mapa contínuo único `140m × 140m` (`content/regions/continent.json`, `scripts/content-build.ts`, `scripts/world-workspace.ts`, `apps/server/src/server.ts`)**: criado `echoes-continent` (`CONTINENT_ROOM_NAME = 'continent_region'`, sala `ContinentRoom`) reunindo a Cidade Central **Convergenia** em `(0, 0)` e os três setores iniciais ao redor (*Planalto da Alvorada* NE, *Mata das Feras e Espíritos* NW, *Bastilha da Forja e Cânions* S/SE) sem telas de loading, reutilizando os 9 GLBs locais validados e mantendo suporte no pipeline `content:build` e `world:*`.
- **Spawn por setor racial e roteamento de entrada (`packages/shared/src/index.ts`, `apps/server/src/TechnicalRoom.ts`, `apps/client/src/content.ts`, `apps/client/play.html`, `apps/client/src/play.ts`, `apps/client/index.html`)**: adicionados `INITIAL_REGION_BY_RACE`, `preferredSpawnRange`, `selectSpawnSlot` e `continentSectorName`. Ao entrar no continente, o servidor aloca cada jogador no bloco de spawns do setor da sua raça (`0..9`, `10..19`, `20..29`). `/play.html` entra diretamente no Continente dos Ecos; `/index.html` preserva `adventure` (`Jardim do Eco`) e `technical` intactos com opção adicional de seleção no `#region-select`.

---

# WB-2 e WB-4 — Raças visíveis em 3D/rede, desbloqueio de Draconiano e Ressonância da Conta, 16/11/2026

- **WB-2 · Identidade visual 3D sem custo extra de materiais (`packages/shared/src/index.ts`, `apps/server/src/TechnicalRoom.ts`, `apps/client/src/hero.ts`, `apps/client/src/scene.ts`)**: adicionado `Visitor.race` ao schema Colyseus (padrão `'humano'`), propagado entre `ProfileStore`, `onJoin`/`claim`/`persistVisitor` e listas de jogadores em `/play.html` e `/index.html`. No cliente 3D, `heroFactory` diferencia as 6 raças (`RACE_VISUALS`) variando escalas de raiz/tronco/cabeça/lâminas e combinações dos 7 materiais já existentes (`hero-0` a `hero-6`), mantendo exatamente `7` materiais congelados na cena para Intel UHD 8 GB.
- **WB-4 · Raça Rara `Draconiano` e Ressonância da Conta (`packages/shared/src/index.ts`, `apps/server/src/profile-store.ts`, `apps/client/play.html`, `apps/client/src/play.ts`)**: formalizada `draconiano` como 6ª raça desbloqueável permanentemente na conta quando qualquer personagem conclui a etapa 4 (`quest >= 4` em sala ou via `claim`). O painel da conta passa a exibir `rareRaceUnlocked` e `resonanceLevel` (contagem de personagens da conta com etapa 4 concluída), habilitando o seletor `#character-race` sem recarregar a sessão; efeitos numéricos de combate para `resonanceLevel` ficam adiados para marco futuro.

---

# WB-1 e WB-3 — Raças iniciais, cosmogonia e mapa macro continental, 15/11/2026

- **Contrato e seleção de raça (`packages/shared/src/index.ts`, `apps/server/src/profile-store.ts`, `apps/server/src/server.ts`, `apps/client/play.html`, `apps/client/src/play.ts`)**: formalizadas as 5 raças iniciais jogáveis (`humano`, `celestino`, `bestial`, `ogro`, `anao`) via `PLAYABLE_RACES`/`RACE_LABELS`/`parseRace` com persistência por personagem em `StoredCharacter.race` (retrocompatível para perfis legados com padrão `humano`) e seleção na criação de conta e de novos personagens em `/play.html`, mantendo visível e desabilitada a opção `Raça Rara (Desbloqueável no mundo)` e rejeitando valores fora da lista inicial no servidor.
- **Canon de world building e escopo geográfico (`docs/WORLDBUILDING.md`, `CTX/ISEKAI_ADVENTURES_Base_do_Projeto.md`)**: definida a cosmogonia *Convergência dos Ecos* e o mapa macro de **um único grande continente terrestre** com 3 regiões iniciais convergindo para a Cidade Central Continental; `Jardim do Eco` permanece registrado apenas como região técnica de testes (fora do jogo final) e ilhas flutuantes/oceânicas ficam fora do cenário inicial e desta etapa de modelagem 3D.

---

# Interface visual de login do jogador e login por e-mail/nome de usuário, 14/11/2026

- **Página `/play.html` com visual de referência e sobreposição sobre o mundo 3D (`apps/client/play.html`, `apps/client/src/play.ts`, `apps/client/src/style.css`, `apps/client/public/assets/login-bg.png`, `apps/client/public/assets/login-card-frame.png`, `apps/client/public/assets/login-btn-gold.png`)**: extraídos diretamente da imagem de referência o brasão/logo `ISEKAI ADVENTURES` e as bordas ornamentais (`login-card-frame.png`) e a moldura dourada do CTA (`login-btn-gold.png`), combinados com a arte de fundo dedicada em resolução `5013×2823` (`login-bg.png`) e efeito de paralaxe em duas camadas guiado pelo ponteiro via `--px`/`--py` (respeitando `prefers-reduced-motion`). Após autenticar ou entrar como visitante, o cartão fecha automaticamente para dar foco ao mundo 3D e pode ser reaberto a qualquer momento via `Conta / Personagens` (preservando vínculo `claim` durante sessão de visitante).
- **Login por e-mail ou apelido de personagem (`packages/shared/src/index.ts`, `apps/server/src/profile-store.ts`)**: adicionado `parseLoginIdentifier` e unicidade global de apelidos entre contas em `ProfileStore` para permitir `POST /auth/login` tanto com e-mail quanto com o apelido/nome de usuário de qualquer personagem da conta (ativando automaticamente o personagem informado).

---

# M5A — múltiplos personagens por conta (até 4 slots com progresso isolado), 14/11/2026

- **Gerenciamento de personagens sobre `ProfileStore` (`apps/server/src/profile-store.ts`, `apps/server/src/server.ts`, `apps/server/src/TechnicalRoom.ts`)**: cada conta suporta até `MAX_ACCOUNT_CHARACTERS = 4` personagens (`POST /auth/characters`, `POST /auth/characters/select`, `POST /auth/characters/delete`), com validação de ID (`parseCharacterId`), unicidade de apelido dentro da conta (case-insensitive, HTTP `409`), proteção contra exclusão do último personagem e fixação do `characterId` da sessão conectada em `TechnicalRoom` para evitar contaminação de `quest`/`returns` ao trocar de personagem ou encerrar sala anterior.
- **Interface funcional em `/play.html` (`apps/client/play.html`, `apps/client/src/play.ts`)**: controles simples para listar personagens com progresso individual, criar novo slot, alternar personagem (reconectando automaticamente se já estiver em sala ativa) e excluir personagens extras sem interferir na estética livre do usuário.

---

# M4D — contas provisórias com e-mail/senha e interface separada do jogador (`/play.html`), 14/11/2026

- **Contas no servidor sobre `ProfileStore` + roteador do Colyseus (`apps/server/src/profile-store.ts`, `apps/server/src/server.ts`)**: sem banco externo ou novas dependências; `POST /auth/register`, `POST /auth/login` e `GET /auth/me` armazenam credenciais em `PROFILE_STORE_PATH` (`artifacts/profiles.json`) com `scryptSync` + `randomBytes(16)` + `timingSafeEqual` e tokens indexados por `sha256(token)`, mantendo senhas e tokens crus fora do disco. O modelo da conta já guarda lista de personagens (`characters: StoredCharacter[]` e `activeCharacterId`), iniciando com 1 personagem (`char-1`) definido no cadastro.
- **Separação entre laboratório local e página dos jogadores (`apps/client/play.html`, `apps/client/src/play.ts`, `apps/client/index.html`, `apps/client/vite.config.ts`)**: `/index.html` fica intocado como expedição local/diagnóstico técnico, enquanto `/play.html` expõe a nova entrada limpa para jogadores no Jardim do Eco com modo visitante, login/cadastro (inclusive com sessão de visitante ativa enviando `claim` para transferir `quest`/`returns` e adotar o apelido do personagem da conta via `TechnicalRoom`) e sessão em `localStorage` (`isekai:account`).

---

# M4B — persistência local enxuta (Visitante -> Conta local em disco), 14/11/2026

- **Persistência em arquivo JSON indexado por hash (`apps/server/src/profile-store.ts`)**: sem banco externo, dependências novas ou sistema de senhas; o cliente gera e guarda um token aleatório em `localStorage` (`isekai:profile`), enviado opcionalmente no `JoinOptions.profileToken` ou durante a sessão via mensagem `claim`. O servidor valida com `parseProfileToken`, indexa o registro por `sha256(token)` em `PROFILE_STORE_PATH` (`artifacts/profiles.json` por padrão) para não expor o token bruto em disco e usa escrita atômica por arquivo temporário.
- **Estado preservado por região**: visita sem token continua efêmera (`Visitor.saved = false`). Ao vincular durante a sessão (`claim`) ou entrar com token salvo, o servidor restaura/persiste `quest` normalizado (`0`, `1`, `3`, `4` — nunca voltando para progresso menor) e `returns` no Jardim do Eco, preservando a Área Técnica sem contaminar progresso entre regiões.

---

# M4A — composição completa pelo Painel/CLI e giro de 90° em colisores AABB, 13/11/2026

- **Composição via Painel (`ISEKAI-Painel.exe`) e `world-cli.ts`**: em vez de liberar `Add/Duplicate/Delete` arbitrário no Babylon.js Editor (que perderia vínculo de colisores AABB e metadados `isekai:<id>`), estendemos `authorObject` (`scripts/world-edit.ts`), `scripts/world-cli.ts`, `ops/operator.mjs` e `ops/OperationPanel.cs` para criar (`tree`, `rock`, `banner`, `paving`, `house`, `arch`, `box`, `marker`), duplicar e remover diretamente sobre o JSON com transação reversível (`world:undo`) e regeneração automática da cena (`Editor` fechado e sem edições pendentes). `hub`, `discovery`, `sentinel` e colisores avulsos pertencentes a obstáculos compostos ficam protegidos contra remoção parcial.
- **Rotação em múltiplos de 90° mantendo física AABB**: `worldPatch` e `generateWorld` aceitam `Rotation Y` em múltiplos exatos de `90°` para caixas AABB e obstáculos com colisores vinculados (`house`, `arch`), recalculando os deslocamentos relativos no plano `XZ` (rotação Babylon left-handed Y-up) e alternando `width`/`depth` em `±90°` sem exigir OBB no servidor autoritativo; ângulos fora de `90°` seguem recusados.

---

# M4C — personagem Direção D via Blender (`hero.glb`) e reversão da edição de teste 06/11, 13/11/2026

- **Reversão da edição de teste (`06/11`)**: `house-1` restaurado de `x = 12.13` para `x = -29` em `content/regions/adventure.json`, pasta `pilots/` restaurada e artefatos temporários de 06/11 removidos, retornando `adventure` ao hash base `b66d83caf75e5868c704170bbc2871826f907807a954d79822900bb2a00356cb`.
- **Construção reprodutível de `hero.glb`**: script headless `scripts/build-hero-glb.py` executado com `blender.exe --background --factory-startup` (Blender 5.2.1 LTS) gera `content/sources/hero-direction-d.blend` e exporta `apps/client/public/assets/night/hero.glb` (15 nós articulados, 1.668 triângulos, 7 materiais `hero-0`..`hero-6`, sem extensões, câmeras ou animações embutidas) sem interferir na sessão aberta/MCP do usuário.
- **Integração no cliente sem bloating**: `apps/client/src/hero.ts` lê `hero.glb` diretamente (síncrono em Node e via `fetch` no navegador com fallback imediato, convertendo glTF RH para Babylon LH via reflexão em Z) mantendo apenas os 7 `StandardMaterial`s compartilhados e realizando troca de paleta remota (`hero-2` → `hero-6` em `collar`/`cape`), enquanto `apps/client/src/scene.ts` aciona `idle`, `run`, `dash` e `pulse` a partir das transições de recarga/pulso.

---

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
