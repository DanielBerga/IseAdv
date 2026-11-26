# STATUS · Modo Túnel em Porta Única para Testes com Amigos · 26/11/2026

**Preparado o servidor unificado em porta única (`127.0.0.1:2567`) com `VITE_SERVER_URL=same-origin`, comando `npm.cmd run tunnel` / `Abrir Tunel.cmd` e correção de `/auth/*` em `ops/Caddyfile.private.example` para liberar `/play.html` (com painel de avaliação) via túnel.**

- **Servidor unificado opcional (`apps/server/src/config.ts`, `apps/server/src/server.ts`)**: adicionadas variáveis opcionais `CLIENT_DIST` e `CLIENT_DEFAULT_PAGE` (`play.html` ou `index.html`) para servir o cliente compilado diretamente pelo servidor Colyseus em loopback sem dependências novas, preservando rotas `/auth/*`, `/matchmake/*`, `/__healthcheck`, WebSocket e proteção contra *path traversal*; `ops/Caddyfile.private.example` atualizado para encaminhar `/auth/*`.
- **Inicializador de túnel (`scripts/tunnel-local.mjs`, `package.json`, `Abrir Tunel.cmd`, `docs/LOCAL_OPERATIONS.md`, `.gitignore`)**: compila `shared`/`content`/`server`/`client` (`VITE_SERVER_URL=same-origin`) em `artifacts/tunnel/client`, detecta automaticamente `cloudflared` (ou aceita colar a URL `https://...` no terminal para reiniciar o servidor com `ALLOWED_ORIGINS` atualizado) e inclui `__pycache__/` + `*.pyc` no `.gitignore` visando o upload ao Git.
- **Verificações e pendências**: pendente apenas validação externa ao vivo quando o usuário abrir o túnel (`cloudflared`/`ngrok`/`tailscale`) e configurar o remoto Git para envio.

---

# STATUS · Sombras CSM de Alta Definição (3 Cascatas), Sombra Real no Herói e ShiftLock Over-the-Shoulder · 26/11/2026

**Migrado o mapa de sombras para `CascadedShadowGenerator` (`1024×1024`, 3 cascatas), corrigido o registro de sombras pós-carregamento assíncrono de `hero.glb`, ativado reflexo especular calculado pela luz solar e adicionado deslocamento lateral *over-the-shoulder* ao `ShiftLock`.**

- **Iluminação calculada e sombras nítidas (`apps/client/src/atmosphere.ts`, `apps/client/src/hero.ts`, `apps/client/src/border-props.ts`, `apps/client/src/scene.ts`)**: `CascadedShadowGenerator` (`numCascades = 3`, `shadowMaxZ = 260 m`, `lambda = 0,78`, `stabilizeCascades = true`, `QUALITY_MEDIUM`) concentra alta definição ao redor do personagem e estende sombras para arcadas, portais e viadutos; `heroFactory` invoca `onMeshesChanged(root)` após carregar `hero.glb` (resolvendo a ausência de sombra do herói ao substituir o *fallback*); `sunLight.specular` e materiais metálicos do herói calculam brilho direcional na engine.
- **ShiftLock *Over-the-Shoulder* (`apps/client/src/scene.ts`)**: ao ativar `ShiftLock (K)`, `camera.targetScreenOffset` desliza suavemente para `(-1,5..-4,2; -1,15..-3,0)`, enquadrando o herói no quadrante esquerdo inferior e mantendo a mira mais alta e livre sobre o ombro direito; `camera.upperBetaLimit` subiu de `1,4` para `2,25` em `echoes-continent` (`2,35` em câmera livre), liberando olhar acima do horizonte.
- **Verificações e pendências**: após o ajuste de enquadramento e pitch do `ShiftLock`, `npm.cmd run content:build`, `npm.cmd run typecheck` e `npm.cmd run build` (`1224` módulos Vite) passaram (`0`), e `node --import tsx --test tests/vertical-motion.test.ts tests/models.test.ts tests/atmosphere.test.ts` aprovou `2/2` casos executados (`vertical-motion.test.ts` e `atmosphere.test.ts`, além de `65/66` + `3/3` isolado em `m06-network.test.ts` na verificação completa anterior). Pendente: revisão ao vivo no navegador após **Reiniciar jogo** no Painel.

---

# STATUS · Iluminação com Sombras Dinâmicas, Física Vertical/Voo e ShiftLock · 26/11/2026

**Adicionados contraste solar com `ShadowGenerator` dinâmico e luz de recorte (`rimLight`), pulo com gravidade (`Espaço`), modo de avaliação `Voo Livre (V)` com controle vertical e `ShiftLock (K)` mantendo compatibilidade total com `adventure` e `technical`.**

- **Iluminação e sombras (`apps/client/src/atmosphere.ts`, `apps/client/src/terrain-chunks.ts`, `apps/client/src/bastilha-viaducts.ts`, `apps/client/src/scene.ts`)**: calibrada a razão sol/hemisfério nos 8 biomas, adicionada `rimLight` direcional complementar de recorte e `ShadowGenerator(1024)` PCF suave centralizado dinamicamente no jogador/câmera (`ortho ±140 m`), projetando sombras de personagens, objetos GLB e viadutos da *Bastilha* sobre o terreno e tabuleiros (com toggle **`Sombras`** no painel).
- **Física vertical, Voo Livre e poses aéreas (`apps/client/src/vertical-motion.ts`, `apps/client/src/hero.ts`, `apps/client/src/input.ts`)**: no continente, `Espaço` salta (`9,2 m/s`, gravidade `-26 m/s²`), bordas de viaduto iniciam queda suave e **`Voo Livre (V)`** habilita voo sustentado por marcha (`Espaço` sobe, `Q`/`Ctrl` desce, paira ao soltar) com poses aéreas/planar em `hero.ts`; `dash` passa para **`X`** no continente (mantendo `Espaço` nas regiões técnica e aventura).
- **ShiftLock (`apps/client/src/scene.ts`, `apps/client/src/continent-tools.ts`, `apps/client/src/style.css`)**: **`ShiftLock (K)`** trava a orientação do personagem na direção horizontal da câmera (`facingYaw`) com mira central discreta e suporte opcional a `requestPointerLock` ao clicar na cena.
- **Verificações e pendências**: `npm.cmd run content:build`, `npm.cmd run typecheck`, `npm.cmd run build` (`1210` módulos Vite) e `node --import tsx --test --test-concurrency=2 tests/*.test.ts` (**`66/66` aprovados**, `0` falhas/pulados — incluindo [vertical-motion.test.ts](file:///C:/Users/vaniv/DAN/IseAdv/tests/vertical-motion.test.ts)). Pendente: revisão ao vivo no navegador após **Reiniciar jogo** no Painel.

---

# STATUS · Etapa 4A — Os 2 Viadutos Monumentais da Bastilha da Forja · 26/11/2026

**Construídos os 2 viadutos monumentais e caminháveis da *Bastilha da Forja e Cânions* (*Viaduto da Alta Forja* `1.965 m` em `Y = 185,5 m` e *Viaduto do Fiorde* `3.120 m` em `Y = 157,5 m`) com apenas `5` *draw calls* (`ThinInstance`), zero partes flutuantes e transição contínua de rampa/pista.**

- **Arquitetura tematizada e ancorada (`apps/client/src/bastilha-viaducts.ts`, `packages/shared/src/index.ts`)**:
  - **5 materiais em `ThinInstance` (`stone`, `road`, `iron`, `brass`, `ember`):** tabuleiro pavimentado (`24 m`), viga-caixão e parapeitos de basalto com reforços em ferro/bronze, arcos parabólicos segmentados com montantes verticais ligados à viga (`7` vãos no Norte, `11` no Sul), pórticos monumentais com braseiros acesos nas extremidades/pilares e sapatas escalonadas descendo até **`Y = -112 m`** (cravadas abaixo do fundo do fiorde em `-96,25 m` e do cânion).
  - **Caminhabilidade em dois níveis (`apps/client/src/scene.ts`):** `terrainY` integra `viaductDeckY(x, z)` com rampas suaves de `55 m` nos platôs e rastreamento de cota prévia (`prevY`), permitindo atravessar por cima dos tabuleiros e passar por baixo dos arcos no fundo do cânion sem puxar o personagem; novo marco adicionado em `CONTINENT_WAYPOINTS` (`Bastilha · Viaduto do Fiorde (550, -4250)`).
- **Verificações e pendências**: `npm.cmd run content:build`, `npm.cmd run typecheck` e `npm.cmd run build` (`1169` módulos Vite) passaram (`0`); `node --import tsx --test --test-concurrency=2 tests/*.test.ts` obteve `64/65` (falha intermitente de `64 ms` no `serverTime` de `tests/m06-network.test.ts:41` sob carga concorrente, que passa isolado em `node --import tsx --test tests/m06-network.test.ts`), incluindo [bastilha-viaducts.test.ts](file:///C:/Users/vaniv/DAN/IseAdv/tests/bastilha-viaducts.test.ts) aprovado. Pendente: revisão visual no navegador após **Reiniciar jogo** no Painel e próxima subetapa da *Bastilha* (plataformas de forja nos 3 níveis do cânion / Bastião).

---

# STATUS · Elementos de Convergência e Detritos de Fronteira (`ThinInstance`) · 26/11/2026

**Adicionados portais/marcos de convergência nas 15 passagens do continente e detritos geológicos contrastantes sobre as suturas tectônicas via `ThinInstance` (`5` *draw calls* fixos), acentuando a desconexão entre regiões colididas sem alterar `continent.json` ou `terrainY`.**

- **Marcos e detritos (`apps/client/src/border-props.ts`, `apps/client/src/scene.ts`)**:
  - **15 Portais de Convergência (`BORDER_PASSAGES`):** pares de obeliscos inclinados (`portalPillar`, `22 m` de altura flanqueando a via a `±11 m`) com cristal flutuante de Eco (`portalCrystal`, `y + 23 m`) posicionados nas 6 gargantas de *Convergenia* e nas 9 passagens inter-regionais (*Planalto↔Geleira*, *Planalto↔Bastilha*, *Geleira↔Mata*, *Mata↔Umbria*, *Umbria↔Salina*, *Salina↔Bastilha*, *Bastilha↔Cicatriz*, *Brecha da Cicatriz*).
  - **Detritos contrastantes nas costuras (`seam > 0,32`):** instâncias procedurais determinísticas ancoradas na cota real `chunkStreamer.heightAt` (`iceSaltShard` glacial/salino, `basaltSpike` vulcânico/basáltico, `umbraCluster` escuros), com `alwaysSelectAsActiveMesh = true` e `isPickable = false`.
- **Verificações e pendências**: `npm.cmd run content:build` (`36f5b8e235cb` / `a9145cb84f5f` / `f2c04098af4e`), `npm.cmd run typecheck`, `npm.cmd run build` (`1168` módulos Vite) e `node --import tsx --test --test-concurrency=2 tests/*.test.ts` (**`64/64` aprovados**, `0` falhas/pulados — incluindo [border-props.test.ts](file:///C:/Users/vaniv/DAN/IseAdv/tests/border-props.test.ts)). Pendente: inspeção visual no navegador após **Reiniciar jogo** no Painel antes de iniciar a **Etapa 4 — Grandes Marcos Arquitetônicos**.

---

# STATUS · Fronteiras Orgânicas Alinhadas às Suturas + Atmosfera Espacial Contínua · 26/11/2026

**Substituídos os retângulos retos na coloração do terreno e na atmosfera pelo avaliador contínuo `sampleBiomeWeights` fiel às equações de sutura tectônica de `scripts/build-continent-base.py`, com *domain warping* orgânico, mistura larga (`850 m` / `1.400 m`) e costura mineral/rochosa nas divisas.**

- **Fronteiras de terreno (`apps/client/src/terrain-biomes.ts`)**: `sampleBiomeWeights` aplica *domain warp* de duas frequências (`±420 m` macro + `±140 m` micro) sobre as curvas reais de sutura (*Convergenia octogonal*, *Salina*, *Umbria*, *Geleira*, *Cicatriz*, *Planalto*, *Mata*, *Bastilha*), combina paletas numa faixa contínua (`850 m`) e destaca a costura (`seam`) com cascalho mineral neutro e reforço de rocha em escarpas, mantendo `continentSectorName` intacto na HUD e no servidor.
- **Atmosfera espacial contínua (`apps/client/src/atmosphere.ts`)**: `blendedAtmosphereForPosition` pondera céu, luz solar/hemisférica e neblina ao longo de `1.400 m` pelas mesmas suturas reais, iniciando a transição visual antes mesmo do cruzamento da divisa.
- **Verificações e pendências**: `npm.cmd run content:build` (`36f5b8e235cb` / `a9145cb84f5f` / `f2c04098af4e`), `npm.cmd run typecheck`, `npm.cmd run build` (`1167` módulos Vite) e `node --import tsx --test --test-concurrency=2 tests/*.test.ts` (**`63/63` aprovados**, `0` falhas/pulados; na concorrência padrão com `Blender` e `BabylonJS Editor` abertos ocorreu oscilação pré-existente de `63–68 ms` em `serverTime` de `presence.test.ts` / `m06-network.test.ts`, aprovados em `concurrency=2`). Pendente: inspeção visual no navegador e definição dos **elementos físicos de convergência/desconexão nas fronteiras entre regiões**.

---

# STATUS · Etapa 3 — Materiais/Splatting por Bioma e Inclinação + Águas Locais · 26/11/2026

**Substituído o terreno monocromático por *splatting* procedural via *vertex colors* (bioma, inclinação, altitude e ruído orgânico) e adicionadas águas locais translúcidas na *Salina*, na *Mata das Feras* e oceano com brilho solar.**

- **Paleta de terreno e encostas (`apps/client/src/terrain-biomes.ts`, `apps/client/src/terrain-chunks.ts`)**: `sampleTerrainColor` suaviza transições entre as 8 regiões por amostragem em cruz (`±320 m`), diferencia solo plano de rocha em escarpas íngremes (`ny`), destaca a praça de *Convergenia* e transita falésias abaixo de `-63 m` para leito submarino escuro — tudo por *vertex colors* sem texturas adicionais nem *draw calls* extras.
- **Águas locais e oceano (`apps/client/src/water.ts`, `apps/client/src/scene.ts`)**: oceano global refinado (`#24526b`, especular solar), espelho turquesa translúcido da *Lagoa da Salina* (`x = -6700, y = -31,5, z = -1650`) e fita fluvial esmeralda do rio principal da *Mata das Feras* (`y = +36,0 m`), todos `isPickable = false`.
- **Verificações e pendências**: `npm.cmd run content:build` (`36f5b8e235cb` / `a9145cb84f5f` / `f2c04098af4e`), `npm.cmd run typecheck`, `npm.cmd run build` (`1167` módulos Vite) e `npm.cmd test` (**`62/62` aprovados**, `0` falhas/pulados — incluindo [terrain-biomes.test.ts](file:///C:/Users/vaniv/DAN/IseAdv/tests/terrain-biomes.test.ts)). Pendente: revisão ao vivo no navegador após **Reiniciar jogo** no Painel e próxima etapa da trilha (**Etapa 4 — Grandes Marcos Arquitetônicos**, começando pelos 2 viadutos e plataformas nos 3 níveis da *Bastilha da Forja* ou revisão de *Convergenia*).

---

# STATUS · Etapa 2 — Atmosfera Dinâmica, SkyDome Procedural e Iluminação por Região · 26/11/2026

**Implementados o SkyDome procedural com halo solar, iluminação dupla (`HemisphericLight` + `DirectionalLight` rasante sem *shadow map*) e transição contínua de céu, luz e neblina entre as 8 regiões do `Continente dos Ecos`.**

- **Atmosfera procedural e paletas regionais (`apps/client/src/atmosphere.ts`, `apps/client/src/scene.ts`)**:
  - **SkyDome (`continentSky` shader + esfera infinita `diameter: 36000`):** gradiente contínuo zênite/horizonte/solo sem texturas externas (1 *draw call*, `disableDepthWrite`), com disco e halo solar orientados para SW em contraste com o relevo.
  - **Transição dinâmica nos 8 setores (`BIOME_ATMOSPHERES`):** interpola cor de céu, `fogStart`/`fogEnd`, `fogColor`, luz solar direcional e luz hemisférica conforme `continentSectorName` do jogador (ou alvo da Câmera Livre), cobrindo *Convergenia*, *Planalto da Alvorada*, *Geleira*, *Mata das Feras*, *Bosques Micóticos de Umbria*, *Salina*, *Bastilha da Forja* e *Cicatriz da Colisão*. Regiões `technical` e `adventure` preservam iluminação original.
- **Verificações e pendências**: `npm.cmd run content:build` (`36f5b8e235cb` / `a9145cb84f5f` / `f2c04098af4e`), `npm.cmd run typecheck`, `npm.cmd run build` (`1165` módulos Vite) e `npm.cmd test` (**`61/61` aprovados**, `0` falhas/pulados — incluindo [atmosphere.test.ts](file:///C:/Users/vaniv/DAN/IseAdv/tests/atmosphere.test.ts)). Pendente: revisão visual no navegador após **Reiniciar jogo** no Painel e próxima etapa da trilha (**Materiais/*Splatting* do terreno por bioma e inclinação + Águas locais**).

---

# STATUS · Fatiamento do Continente em Chunks Binários + 4 Níveis de LOD · 26/11/2026

**Implementado o sistema de *streaming* por *chunks* de *heightfield* binário (`2.000 m × 2.000 m`) com 4 níveis de LOD dinâmico, *skirts* de vedação e consulta de altitude $O(1)$ para o `Continente dos Ecos` (`28.000 m × 16.000 m`).**

- **Gerador offline a partir do campo escultórico (`scripts/build-continent-chunks.py`)**: reaproveita diretamente `extract_land_field`, `sample_field_np` e `compute_heights_np` de `scripts/build-continent-base.py`, produzindo `79` *chunks* não oceânicos em `apps/client/public/assets/continent/chunks/c_<cx>_<cz>.bin` (`129 × 129` vértices `uint16` quantizados em `Y ∈ [-120 m, +600 m]`, `33.282` bytes/chunk, total de **`2.629.278` bytes / `2.567,7` KB**) e o manifesto `manifest.json`. Cotas validadas: *Convergenia* `0,00 m`, *Planalto* `+151,31 m`, *Mata* `+155,21 m`, *Bastilha* `+169,75 m` e *Salina* `-41,30 m`.
- **Motor runtime de LOD e *skirts* (`apps/client/src/terrain-chunks.ts`, `apps/client/src/scene.ts`, `apps/client/src/continent-tools.ts`, `apps/client/play.html`, `apps/client/src/play.ts`, `apps/client/src/style.css`)**:
  - **4 marchas espaciais de detalhe:** LOD0 `15,625 m` até `2.600 m`, LOD1 `31,25 m` até `6.200 m`, LOD2 `62,5 m` até `13.500 m` e LOD3 `125 m` até `40.000 m`, com histerese de `+250 m`, limite de `6` downloads simultâneos e `2` reconstruções de malha por frame, normais suaves calculadas na grade cheia `129 × 129` e *skirts* de `28 m` sem rachaduras.
  - **Correção de sobreposição durante movimento:** `ContinentTerrainStreamer` não rebaixa mais `ready` quando um *chunk* já existente apenas troca de LOD, mantendo `continent-base.glb` oculto após a carga inicial (sem *Z-fighting* em `80×`), enquanto **`Chunks LOD (L)`** segue permitindo comparação A/B manual e `terrainY` lê primeiro a interpolação bilinear $O(1)$.
  - **Interface do jogador em tela cheia + GUI flutuante (`/play.html`):** `#world-workspace` e `.viewport` ocupam `100vw × 100dvh`; cabeçalho e barra lateral de jogadores/chat viraram barra GUI superior esquerda + gaveta retrátil **`Social / Chat (G)`**; o quadro de missão (`#adventure-hud`) ficou mais compacto e ganhou botão **`×`** além do alternador **`Missão (H)`** (`KeyH`).
- **Verificações e pendências**: `npm.cmd run content:build` (`36f5b8e235cb` / `a9145cb84f5f` / `f2c04098af4e`), `npm.cmd run typecheck`, `npm.cmd run build` (`1161` módulos Vite) e `npm.cmd test` (**`60/60` aprovados**, `0` falhas/pulados — incluindo [terrain-chunks.test.ts](file:///C:/Users/vaniv/DAN/IseAdv/tests/terrain-chunks.test.ts)). Pendente: inspeção visual ao vivo no navegador após **Reiniciar jogo** no Painel e próximo passo da trilha (atmosfera/céu por setor + materiais/splatting por bioma e inclinação).

---

# STATUS · Locomoção Veloz Continental e Kit de Avaliação em Jogo · 25/11/2026

**Adicionada locomoção continental em 4 marchas autoritativas sincronizadas com predição local e painel retrátil de avaliação ao vivo (`Avaliação (T)`) em `/play.html` e `/index.html?region=continent`, mantendo salas técnicas e de aventura isoladas em `1×`.**

- **Locomoção veloz autoritativa (`packages/shared/src/index.ts`, `packages/shared/src/adventure.ts`, `apps/server/src/TechnicalRoom.ts`, `apps/client/src/input.ts`)**: marchas `CONTINENT_SPEED_TIERS` (`1× Pé = 5 m/s`, `6× Montaria = 30 m/s`, `25× Voo = 125 m/s`, `80× Continental = 400 m/s`) via teclas `1–4` ou botões, além de turbo instantâneo ao segurar `Shift` (`25×` ou `80×`). `movementStep` e `TechnicalRoom` aplicam o multiplicador **apenas** em `echoes-continent`, mantendo `LocalPrediction` sincronizada sem alterações no schema `Visitor`; `movePosition` usa passo único `O(1)` em campo aberto fora da vizinhança de colisores.
- **Viagem rápida e ferramentas visuais (`apps/client/src/continent-tools.ts`, `apps/client/src/scene.ts`, `apps/client/src/play.ts`, `apps/client/src/main.ts`, `apps/client/src/style.css`)**:
  - **Teleporte autoritativo (`eval` / `eval-ack`)**: lista `CONTINENT_WAYPOINTS` cobrindo *Convergenia* e as 7 regiões externas (`Planalto`, `Geleira`, `Mata das Feras`, `Bosques Micóticos`, `Salina`, `Bastilha`, `Cicatriz`) mais campos manuais `X / Z` com *snap* visual imediato (`snapTo`) e *clamp* seguro contra bordas/obstáculos.
  - **Inspeção visual em tempo real**: *hud* superior contínuo com **Setor · X · Altitude Y (m) · Z · Marcha · FPS**, **Câmera Livre (`C`)** com zoom panorâmico até `18 km` e deslocamento `WASD` desacoplado do boneco, alternador **Sem Névoa (`N`)**, **Wireframe (`M`)**, **Balizas 3D das regiões (`B`)** e botão **Curar / Resetar Recargas**.
- **Verificações e pendências**: `npm.cmd run content:build` (`36f5b8e235cb` / `a9145cb84f5f` / `f2c04098af4e`), `npm.cmd run typecheck`, `npm.cmd run build` e `npm.cmd test` (`58/58` aprovados, `0` falhas/pulados — incluindo o novo teste de locomoção/teleporte restritos à sala continental em `tests/adventure.test.ts`). Pendente: inspeção prática do usuário em `/play.html` (clicar **Reiniciar jogo** no Painel) usando as marchas e marcos de viagem rápida antes da definição de *chunks*/LOD.

---

# STATUS · Continente dos Ecos em Escala Real (`28.000 m × 16.000 m`) · 25/11/2026

**Modelo refinado do `Continente dos Ecos` escalado para a proporção real planejada (`28.000 m × 16.000 m`) tanto na `continent.scene` do Babylon.js Editor quanto no cliente Babylon.js, mantendo vilarejo e adereços em escala humana `1:1`.**

- **Escala do terreno e mar (`content/regions/continent.json`, `scripts/world-edit.ts`, `scripts/world-workspace.ts`, `apps/client/src/scene.ts`)**: `bounds` expandido para `28.000 m × 16.000 m` com `continent-base` em `scale: { x: 100, y: 35, z: 100 }` (`~24,17 km × 13,33 km` de massa continental; elevação `Z ∈ [-96,25 m; +524,65 m]` com o mar em `-63,0 m` / `-6300` cm no Editor); `camera.maxZ` ajustado (`45 km` no jogo, `60 km` no Editor), zoom máximo do cliente ampliado para `1.200 m` e `terrainY` atualizado para raio vertical de `2.500 m`.
- **Referências em escala humana `1:1` e setores raciais (`packages/shared/src/index.ts`, `content/regions/continent.json`)**: `continentSectorName` escalado `100×` para reconhecer as 8 regiões nos `28 km × 16 km`; *Convergenia* mantida plana em `(0, 0)` (`Y = +0,03 m`) e acampamentos iniciais realocados com cotas medidas por *raycast* sobre a malha escalada em *Planalto da Alvorada* `(4400; 1600)` (`+150,96 m`), *Mata das Feras* `(-3200; 3150)` (`+155,55 m`) e *Bastilha da Forja* `(5200; -2050)` (`+169,81 m`).
- **Verificações e pendências**: `world:edit -- --region continent --from-source --no-open` (`ddb96a7c`, `57` objetos, `scaling [10000, 3500, 10000]` no nó `isekai:continent-base`), `npm.cmd run content:build` (`36f5b8e235cb` / `a9145cb84f5f` / `f2c04098af4e`), `npm.cmd run typecheck`, `npm.cmd run build`, `npm.cmd test` (`57/57` aprovados, `0` falhas/pulados) e abertura da `continent.scene` no Babylon.js Editor. Pendentes: revisão de proporção em tela no Editor/navegador (`/play.html` após clicar **Reiniciar jogo** no Painel) e fatiamento em *chunks* + *HLOD* para povoamento denso na escala final.

---

# STATUS · Escultura Regional R7 — Cicatriz da Colisão (Ciclo das 7 Regiões Concluído) · 25/11/2026

**Refinamento regional completo da *Cicatriz da Colisão (R7)* aplicado sobre o terreno neutro `Continente_Base`, encerrando a escultura individual das 7 regiões externas ao redor de *Convergenia* em sentido anti-horário sem estruturas 3D e mantendo os 2 materiais neutros.**

- **5 ajustes esculpidos (`scripts/build-continent-base.py`, `content/sources/continent-base.blend`, `apps/client/public/assets/continent/continent-base.glb`)**: malha mestre em `0,65 m` (`58.893` vértices, `116.046` triângulos, `8.645` *sharp edges*, `0` *non-manifold*, `Z ∈ [-2,75; +14,99]`) e exportação GLB leve (`27.851` triângulos, `651.336` bytes, `mat-terreno-escultura` e `mat-base-submersa`):
  1. **Caldeira jogável em 2 níveis:** arena ampla e plana em `(78,0; -44,5) = +1,25 m`, pedestal/epicentro central plano em `(83,0; -44,5) = +2,07 m` e patamar intermediário caminhável (`~+3,80 m`) antes das cristas externas.
  2. **Brecha Oeste-Noroeste (`breach_mask`) + acesso contínuo:** abertura do anel `rim_1`/`rim_2` descendo por `(68,0; -39,5) = +3,69 m` diretamente ao interior da arena.
  3. **2 platôs firmes externos:** *Platô NW* em `(59,5; -36,5) = +4,15 m` (recepção da *Bastilha*) e *Platô NE* (*Vigia das Cinzas*) em `(99,5; -33,0) = +4,80 m`.
  4. **4 fendas radiais tectônicas largas e bordas sem serrilhado:** substituição do `cos ** 10` por 4 fendas largas no anel externo (`d_rifts`) e suavização/recuo costeiro (`coast_safe_c`) eliminando dentes triangulares nas cristas.
  5. **Sutura Norte limpa e rotas (`cicatriz_trails`):** trincheira seca contra a *Bastilha* com crista limpa cruzada pela rota *Platô NW → Brecha → Arena* e arco norte até o *Platô NE*.
- **Verificações e pendências**: `world:edit -- --region continent --from-source --no-open` (`ffd14e96`, `57` objetos), `npm.cmd run content:build` (`36f5b8e235cb` / `a9145cb84f5f` / `32b80d818cd1`), `npm.cmd run typecheck`, `npm.cmd run build` e `npm.cmd test` (`57/57` aprovados, `0` falhas/pulados). Pendentes: inspeção ao vivo no navegador (`/play.html`) após reiniciar o jogo no Painel, revisão eventual do miolo central (*Convergenia*) e decisões sobre coloração/materiais ou fatiamento em *chunks*.

---

# STATUS · Escultura Regional R3 — Bastilha da Forja e Cânions · 24/11/2026

**Refinamento regional completo da *Bastilha da Forja e Cânions (R3)* aplicado sobre o terreno neutro `Continente_Base`, preparando fundações planas em 3 níveis arquitetônicos para verticalização futura sem adicionar estruturas nem alterar os 2 materiais neutros.**

- **5 ajustes esculpidos (`scripts/build-continent-base.py`, `content/sources/continent-base.blend`, `apps/client/public/assets/continent/continent-base.glb`)**: malha mestre em `0,65 m` (`58.893` vértices, `116.046` triângulos, `9.445` *sharp edges*, `0` *non-manifold*, `Z ∈ [-2,75; +17,89]`) e exportação GLB leve (`27.850` triângulos, `672.452` bytes, `mat-terreno-escultura` e `mat-base-submersa`):
  1. **Cânion escalonado em 3 níveis verticais:** borda superior em `+4,85` a `+5,55 m`, terraço intermediário entalhado nas encostas em `~+2,55 m` e cais/piso inferior em `+0,42 m` acima do fiorde (`-1,8 m`), eliminando a serrilha horizontal na cabeceira da baía via máscara curva `fjord_head`.
  2. **4 cabeceiras planas alinhadas para 2 viadutos futuros:** par Norte `(18,0; -28,0)` e `(37,0; -33,0)` ambos em `+5,25 m`; par Sul `(5,5; -42,5)` e `(36,5; -46,0)` ambos em `+4,45 m`, assentados sobre os promontórios O/E com vão central aberto.
  3. **3 grandes platôs planos de fundação:** *Bastião Oeste* `(-9,5; -24,5) = +4,95 m`, *Bastião Central-Norte* `(25,5; -14,5) = +5,55 m` e *Terraço Leste das Forjas* `(52,0; -20,5) = +4,85 m` cobrindo `spawn-21..30`.
  4. **Cabeceira norte em pedreira seca escalonada (`piso_pedreira = +0,66 m`)** desaguando no fiorde sul e sutura sudeste fechada em `fault_cic = 1,15 m`.
  5. **Malha viária (`bastilha_trails` + `passes[5]`):** ligação contínua entre a chegada da *Salina*, Bastião Oeste, cabeceiras O/E, rampa interna descendo os 3 níveis do cânion, *Terraço Leste*, descida do *Planalto* e passagem para a *Cicatriz da Colisão*.
- **Verificações e pendências**: `world:edit -- --region continent --from-source --no-open` (`c63d60b2`, `57` objetos), `npm.cmd run content:build` (`36f5b8e235cb` / `a9145cb84f5f` / `32b80d818cd1`), `npm.cmd run typecheck`, `npm.cmd run build` e `npm.cmd test` (`57/57` aprovados, `0` falhas/pulados). Pendentes: inspeção ao vivo no navegador (`/play.html`) após reiniciar o jogo no Painel e revisão da última região externa (*Cicatriz da Colisão*).

---

# STATUS · Escultura Regional R4 — Salina das Miragens · 24/11/2026

**Refinamento regional completo da *Salina das Miragens (R4)* aplicado sobre o terreno neutro `Continente_Base`, mantendo campo amplo para montaria, zero cristais/estruturas 3D e os 2 materiais neutros de escultura.**

- **5 ajustes esculpidos (`scripts/build-continent-base.py`, `content/sources/continent-base.blend`, `apps/client/public/assets/continent/continent-base.glb`)**: malha mestre em `0,65 m` (`58.825` vértices, `115.870` triângulos, `10.125` *sharp edges*, `0` *non-manifold*, `Z ∈ [-2,75; +17,89]`) e exportação GLB leve (`27.808` triângulos, `680.020` bytes, `mat-terreno-escultura` e `mat-base-submersa`):
  1. **Lagoa espelhada orgânica em 2 níveis:** contorno modulado por harmônicos com fundo liso (`(-60, -18) = -1,18 m`, `(-67; -16,5) = -1,18 m`, sem cristas de Voronoi no interior) e margem rasa (`~-0,82 m`).
  2. **2 bancos elevados de sal (ilhas secas planas):** *Banco SE* `(-39,0; -27,5) = +0,34 m` e *Banco W* `(-86,5; -9,5) = +0,23 m`.
  3. **2 canais sinuosos de salmoura:** drenagem orgânica (`(-55,0; -32,5) = -1,06 m`) substituindo `scar1`/`scar2` rumo ao litoral S/SW.
  4. **Borda costeira S/SW recortada:** dunas baixas alternadas com enseadas rasas antes da falésia sobre o mar (`-1,8 m`).
  5. **Conexões inter-regionais e sutura Leste (`salina_trails` + `fault_salina_e = 1,15 m`):** recepção contínua da passagem dos *Bosques Micóticos* e rampa sudeste (`(-22,0; -22,5) = +1,83 m`) subindo à *Bastilha da Forja*.
- **Verificações e pendências**: `world:edit -- --region continent --from-source --no-open` (`9083dc38`, `57` objetos), `npm.cmd run content:build` (`36f5b8e235cb` / `a9145cb84f5f` / `32b80d818cd1`), `npm.cmd run typecheck`, `npm.cmd run build` e `npm.cmd test` (`57/57` aprovados, `0` falhas/pulados). Pendentes: inspeção ao vivo no navegador (`/play.html`) após reiniciar o jogo no Painel e escultura regional em sentido anti-horário (próxima: *Bastilha da Forja e Cânions*).

---

# STATUS · Escultura Regional R5 — Bosques Micóticos de Umbria · 24/11/2026

**Refinamento regional completo dos *Bosques Micóticos de Umbria (R5)* aplicado sobre o terreno neutro `Continente_Base`, mantendo zero estruturas/cogumelos 3D e os 2 materiais neutros de escultura.**

- **5 ajustes esculpidos (`scripts/build-continent-base.py`, `content/sources/continent-base.blend`, `apps/client/public/assets/continent/continent-base.glb`)**: malha mestre em `0,65 m` (`58.825` vértices, `115.870` triângulos, `10.114` *sharp edges*, `0` *non-manifold*, `Z ∈ [-2,75; +17,89]`) e exportação GLB leve (`27.808` triângulos, `681.392` bytes, `mat-terreno-escultura` e `mat-base-submersa`):
  1. **3 bacias micóticas amplas e planas:** *Bacia Leste* `(-55,5; 16,0) = +3,65 m`, *Bacia Norte* `(-59,5; 31,0) = +4,65 m` e *Bacia Oeste* `(-83,5; 22,5) = +3,21 m`.
  2. **Prateleiras orgânicas suaves com recuo costeiro:** mistura suave (`0,55` orgânico + `0,45 terrace`) com máscara `coast_safe_b = sstep(0.68, 0.92, land_val)`, eliminando recortes/buracos na falésia noroeste.
  3. **2 dolinas de esporos controladas:** depressões limpas em `(-69,5; 13,5) = +2,56 m` e `(-95,5; 25,5)` no lugar do padrão celular aleatório `voronoi_edge`.
  4. **Trilhas interligadas e descida para a Salina (`bosques_trails` + `passes[3]`):** conexão contínua *Convergenia* → *Bacia Leste* → *Bacia Norte* (encontrando `mata_trails[0]` em `(-53,5; 33,0)`) → *Península Oeste*, mais descida sul por `(-63,8; 1,8) = +0,50 m` rumo à *Salina das Miragens*.
  5. **Muralha sul afinada:** `south_ridge` estreitada (`sigma = 1,95 m`) e sutura norte da *Salina* fechada em `fault_salina_n = 1,10 m`.
- **Verificações e pendências**: `world:edit -- --region continent --from-source --no-open` (`e9755b66`, `57` objetos), `npm.cmd run content:build` (`36f5b8e235cb` / `a9145cb84f5f` / `32b80d818cd1`), `npm.cmd run typecheck`, `npm.cmd run build` e `npm.cmd test` (`57/57` aprovados, `0` falhas/pulados). Pendentes: inspeção ao vivo no navegador (`/play.html`) após reiniciar o jogo no Painel e escultura regional em sentido anti-horário (próxima: *Salina das Miragens*).

---

# STATUS · Escultura Regional R2 — Mata das Feras e Espíritos · 24/11/2026

**Refinamento regional completo da *Mata das Feras e Espíritos (R2)* aplicado sobre o terreno neutro `Continente_Base`, mantendo zero estruturas/árvores e os 2 materiais neutros de escultura.**

- **5 ajustes esculpidos (`scripts/build-continent-base.py`, `content/sources/continent-base.blend`, `apps/client/public/assets/continent/continent-base.glb`)**: malha mestre em `0,65 m` (`58.825` vértices, `115.870` triângulos, `10.381` *sharp edges*, `0` *non-manifold*, `Z ∈ [-2,75; +17,89]`) e exportação GLB leve (`27.808` triângulos, `683.456` bytes, `mat-terreno-escultura` e `mat-base-submersa`):
  1. **3 clareiras florestais amplas e jogáveis:** *Clareira Sul* `(-21,5; 22,5)` em `+3,45 m`, *Clareira Central* `(-5,5; 35,5)` em `+4,25 m` e *Clareira Noroeste* `(-32,0; 31,5)` em `+4,42 m` cobrindo exatamente o bloco `spawn-11..20` (`(-34; 29,5) = +4,45 m`).
  2. **Vale fluvial dendrítico em 2 estágios:** margem/terraço aluvial (`~+1,85 m`) + canal interno (`(-16, 35) = +1,03 m`) e foz norte aberta (`river_mouth_open`) com afluentes oeste e leste nítidos.
  3. **Colinas limpas e moldura norte/oeste:** ruído `ridged` suprimido dentro das clareiras (`glade_clear`), concentrando elevações na moldura costeira norte (`y >= 45,5`, recuada do mar por `land_val >= 0,68`) e no espigão divisor oeste (`mata_west_ridge`).
  4. **Trilhas interligadas e vau fluvial (`mata_trails` + `passes[2]`):** chegada suave de *Convergenia* à *Clareira Sul* sem degrau/trincheira artificial, travessia por vau raso em `(-14,2; 29,8) = +1,54 m` rumo à *Clareira Central* e *Passagem Oeste da Geleira* `(-1,5; 40,5)`, e trilha noroeste cruzando `bosques_e_line` em direção aos *Bosques Micóticos*.
  5. **Suturas colididas reforçadas:** falha leste dos *Bosques* fechada para `fault_bosques_e = 1,15 m` e borda sul da *Mata* em `fault_mata_s = 1,25 m`.
- **Verificações e pendências**: `world:edit -- --region continent --from-source --no-open` (`a3c1aa7a`, `57` objetos), `npm.cmd run content:build` (`36f5b8e235cb` / `a9145cb84f5f` / `32b80d818cd1`), `npm.cmd run typecheck`, `npm.cmd run build` e `npm.cmd test` (`57/57` aprovados, `0` falhas/pulados). Pendentes: inspeção ao vivo no navegador (`/play.html`) após reiniciar o jogo no Painel e escultura regional em sentido anti-horário (próxima: *Bosques Micóticos de Umbria*).

---

# STATUS · Escultura Regional R6 — Geleira do Relógio Parado · 24/11/2026

**Refinamento regional completo da *Geleira do Relógio Parado (R6)* aplicado sobre o terreno neutro `Continente_Base`, limpando desníveis caóticos e abrindo áreas amplas de atividade com zero estruturas e os 2 materiais neutros de escultura.**

- **5 ajustes esculpidos (`scripts/build-continent-base.py`, `content/sources/continent-base.blend`, `apps/client/public/assets/continent/continent-base.glb`)**: malha mestre em `0,65 m` (`58.825` vértices, `115.870` triângulos, `10.092` *sharp edges*, `0` *non-manifold*, `Z ∈ [-2,75; +17,89]`) e exportação GLB leve (`27.807` triângulos, `679.584` bytes, `mat-terreno-escultura` e `mat-base-submersa`):
  1. Substituídos `ice_slabs` e inclinação extrema por **2 platôs glaciais amplos e suaves** (`ice_south_plain ~ +6,15 m` e `ice_upper_plain ~ +7,60 m`).
  2. Reconstruídas as **3 arenas concêntricas limpas** em `(24,5; 46,5)` (`= +6,87 m`), `(42,5; 48,0)` (`(40,48) = +6,94 m`) e `(60,5; 44,0)` (`= +6,86 m`) com fundo plano amplo, degrau intermediário e bisel externo baixo, suprimindo `alpine_peaks` em `arena_clear`.
  3. **Picos alpinos emoldurados apenas no Norte (`y >= 52,5`) e maciço Nordeste (`x >= 68`)**, recuados da linha d'água (`land_val >= 0,68`).
  4. **Corredores glaciais largos (`geleira_trails`)** ligando a *Passagem Norte* do *Planalto da Alvorada* à Arena Central, a passagem de *Convergenia* e as 3 arenas entre si, além de **Passagem Oeste** descendo em `(8,5; 39,5) = +5,06 m` rumo à *Mata das Feras*.
  5. **Bordas tectônicas Oeste e Sul limpas (`fault_gel = 1,15 m`)** com cristas contínuas (`west_lip` e `south_overthrust`) no lugar de serrilhado aleatório.
- **Verificações e pendências**: `world:edit -- --region continent --from-source --no-open` (`353d143c`, `57` objetos), `npm.cmd run content:build` (`36f5b8e235cb` / `a9145cb84f5f` / `32b80d818cd1`), `npm.cmd run typecheck` e `npm.cmd run build` aprovados (`exit 0`); suíte paralela `npm.cmd test` obteve `56/57` com variação de `62 ms` em `serverTime` sob carga no teste `tests/m06-network.test.ts:41`, validado isoladamente com `3/3` aprovados (`node --import tsx --test tests/m06-network.test.ts` — `57/57` verificados). Pendentes: inspeção ao vivo no navegador (`/play.html`) após reiniciar o jogo no Painel e escultura regional em sentido anti-horário (próxima: *Mata das Feras e Espíritos*).

---

# STATUS · Escultura Regional R1 — Planalto da Alvorada · 24/11/2026

**Refinamento regional completo do *Planalto da Alvorada (R1)* aplicado sobre o terreno neutro `Continente_Base`, mantendo zero estruturas e os 2 materiais neutros de escultura.**

- **5 ajustes esculpidos (`scripts/build-continent-base.py`, `content/sources/continent-base.blend`, `apps/client/public/assets/continent/continent-base.glb`)**: malha mestre em `0,65 m` (`58.825` vértices, `115.870` triângulos, `11.104` *sharp edges*, `0` *non-manifold*, `Z ∈ [-2,75; +22,20]`) e exportação GLB leve (`27.807` triângulos, `699.428` bytes, `mat-terreno-escultura` e `mat-base-submersa`):
  1. Mesas Oeste `(47; 24,5)` e Leste `(81; 23,5)` recortadas por harmônicos angulares/esporões rochosos mantendo topos planos navegáveis + 2 mesas satélites em `(34; 27)` e `(65; 13)`.
  2. 3 trilhas/rampas esculpidas (`polyline_track_np`): subida Campos Abertos -> Mesa Oeste -> Sela -> Mesa Leste, *Passagem Norte* `(35,24) -> (38,32) -> (40,40)` rumo à *Geleira* (mantendo `(40,48) = +15,19 m`), e *Descida Sul-Leste* `(42,14) -> (47,5) -> (50,-4) -> (49,-15)` rumo à *Bastilha* sobre a crista entre as gargantas.
  3. 3 sub-relevos na base: *Campos Abertos* ondulados (`(52,19) = +6,71 m`), *Terraços Escalonados Leste* (`step = 1,45 m`, `sharpness = 0,86`) e 3 *Gargantas Secas* escavadas no setor S/SE.
  4. *Costa Leste* recortada (`x >= 80..89, y ∈ [-6, 33]`) alternando promontórios altos e enseadas baixas (`+0,6` a `+1,6 m`) antes da queda ao mar (`-1,8 m`).
  5. Fronteiras colididas reforçadas: falha sul `fault_alv_s = 1,1 m` + rebordo sul (`south_rim_lip`) sobre a *Bastilha* e crista de cavalgamento sul (`south_overthrust`) na *Geleira*.
- **Verificações e pendências**: `world:edit -- --region continent --from-source --no-open` (`9037cdaa`, `57` objetos), `npm.cmd run content:build` (`36f5b8e235cb` / `a9145cb84f5f` / `32b80d818cd1`), `npm.cmd run typecheck` e `npm.cmd run build` aprovados (`exit 0`); suíte paralela `npm.cmd test` obteve `56/57` com variação de `65 ms` em `serverTime` sob carga no teste `tests/m06-network.test.ts:41`, validado isoladamente com `3/3` aprovados (`node --import tsx --test tests/m06-network.test.ts` — `57/57` verificados). Pendentes: inspeção interativa ao vivo no navegador (`/play.html`) após reiniciar o jogo no Painel e escultura regional dos demais territórios.

---

# STATUS · Escultura Macro Refinada do Continente dos Ecos · 24/11/2026

**Escultura macro do terreno continental (`Continente_Base`) refinada no Blender 5.2.1 LTS com malha suave de alta densidade, suturas tectônicas abruptas entre os 8 territórios e materiais neutros de escultura.**

- **Malha mestre e exportação leve (`scripts/build-continent-base.py`, `content/sources/continent-base.blend`, `apps/client/public/assets/continent/continent-base.glb`)**: grade elevada para `0,65 m` (`58.825` vértices, `115.870` triângulos, `10.479` *sharp edges* em ângulos `> 33°`, `0` *non-manifold*, `Z ∈ [-2,75; +22,20]`) com suavização tangencial da costa (preservando ilhotas costeiras e abertura do fiorde sul), `Shade Smooth` e apenas 2 materiais neutros (`mat-terreno-escultura`, `mat-base-submersa`); exportação GLB decimada (`27.807` triângulos, `690.548` bytes) para preservar desempenho em Intel UHD 8 GB.
- **Geologia de mundo colidido sem transição gradual**: falhas abruptas (`FAULT_W = 1,6 m` com *domain warp*) entre bacia octogonal de *Convergenia* (`0,0 m`) com anel-anfiteatro e 6 gargantas estreitas, crosta poligonal/lagoa da *Salina das Miragens*, muralha sul/terraços/dolinas dos *Bosques Micóticos de Umbria*, rede fluvial dendrítica na *Mata das Feras*, picos alpinos e 3 anéis da *Geleira do Relógio Parado*, mesas escalonadas do *Planalto da Alvorada*, fiorde/cânion profundo da *Bastilha da Forja* e trincheira/fendas/caldeira da *Cicatriz da Colisão*.
- **Verificações e pendências**: `world:edit -- --region continent --from-source --no-open` (`5ae95eb4`), `npm.cmd run content:build` (`36f5b8e235cb` / `a9145cb84f5f` / `32b80d818cd1`), `npm.cmd run typecheck`, `npm.cmd run build` e `npm.cmd test` (`57/57` aprovados, `0` falhas/pulados). Pendentes: conferência visual interativa no navegador (`/play.html`) e fatiamento futuro em *chunks* (`500 m × 500 m`) + *HLOD* para a escala `28.000 m × 16.000 m`.

---

# STATUS · Modelo Base Bruto do Continente dos Ecos · 24/11/2026

**Modelo 3D bruto de formato base do Continente dos Ecos (`continent-base.glb`) criado no Blender ao vivo, integrado ao cliente Babylon.js (`280m × 160m`) e preparado no projeto do Babylon.js Editor (`continent.scene`).**

- **Referências e escala (`content/reference/continent-bounds-map.jpg`, `content/reference/continent-themed-map.jpg`, `scripts/build-continent-base.py`)**: grade do mapa de limites calibrada em `1 quadrado = 10 m` (`3,78 px/m`, centro `(0, 0)` de *Convergenia* em `(530; 280,5)` px), gerando `content/sources/continent-base.blend` e `apps/client/public/assets/continent/continent-base.glb` (`4.693` vértices, `9.032` triângulos, `0` arestas *non-manifold*, `0` normais invertidas, `9` materiais PBR planos sem texturas externas, `677.776` bytes, sem extensões/câmeras/animações/skins).
- **Silhueta e relevo macro bruto**: contorno fiel às referências (descartando rosa dos ventos, escala gráfica e fumaça vulcânica sobre o mar) com *Convergenia* plana em `0,0 m`, *Salina das Miragens* rebaixada (`-0,45` a `-0,95 m`) + crista divisória, *Bosques Micóticos de Umbria*, *Mata das Feras e Espíritos*, *Geleira do Relógio Parado* com cristas norte até `+12,26 m` e 3 depressões circulares, *Planalto da Alvorada* com duas mesas escalonadas, cânion/enseada sul da *Bastilha da Forja* até `-2,5 m` (abaixo do nível do mar `-1,8 m`) e caldeira da *Cicatriz da Colisão*.
- **Região, cliente e Editor (`content/regions/continent.json`, `packages/shared/src/index.ts`, `apps/client/src/scene.ts`, `apps/client/src/camera.ts`, `scripts/world-edit.ts`, `scripts/world-workspace.ts`, `ops/operator.mjs`, `ops/OperationPanel.cs`)**: `bounds` expandido para `280m × 160m` com mar em `y = -1,8 m` (`#2b5d78`), `continent-base` rotacionado em `Math.PI`, amostragem de altura por `Ray` com cache para personagens/anel/câmera mantendo colisão autoritativa em XZ, `continentSectorName` cobrindo os 8 territórios e `pilots/editor-m13/project/assets/continent.scene` gerada sem alterar `project.bjseditor`, `adventure.scene` ou `technical.scene`.
- **Verificações e pendências**: checados `npm.cmd run content:build` (`36f5b8e235cb` / `a9145cb84f5f` / `32b80d818cd1`), `npm.cmd run typecheck`, `npm.cmd run build` (`dist/index.html` + `dist/play.html`) e `npm.cmd test` (`57/57` aprovados, `0` falhas/pulados). Pendentes: inspeção interativa ao vivo no navegador (`/play.html` após clicar **Reiniciar jogo** no Painel), recompilação de `ISEKAI-Painel.exe` na próxima abertura via `Abrir Painel.cmd` (preservado em execução durante a entrega) e futuras passagens de detalhamento arquitetural/biomas.

---

# STATUS · WB-5 — Planejamento Macro Completo do Primeiro Continente · 17/11/2026

**Todas as 8 áreas do primeiro continente (**Continente dos Ecos**) planejadas e registradas no cânone (`docs/WORLDBUILDING.md`, `CTX/ISEKAI_ADVENTURES_Base_do_Projeto.md`, `docs/DECISIONS.md`).**

- **Cosmogonia e raças:** conceito de *Faróis de Eco* retirado em favor da chegada direta por **Portais de Convergência**; `Draconiano` (Raça Rara) vinculado à **Mata das Feras e Espíritos**, mantendo regiões exclusivas de despertar reservadas para futuras raças **Únicas ou acima**.
- **Mapa macro completo (1 cidade central + 7 regiões):** núcleo contínuo inicial (**Convergenia**, **Planalto da Alvorada**, **Mata das Feras e Espíritos**, **Bastilha da Forja e Cânions**) expandido por **4 grandes regiões externas** extremamente contrastantes (**Salina dos Espelhos e Miragens**, **Bosques Micóticos de Umbria**, **Geleira do Relógio Parado** e **Cicatriz da Colisão**), com grandes distâncias entre centros para eventos, monumentos, segredos, uso incentivado de **montarias** e escalada dos **Ecos Corrompidos**.
- **Escopo preservado:** nenhuma alteração de código/runtime nesta etapa; definição de **profissões e recursos** por região adiada para etapa futura e modelagem 3D das regiões externas permanece como próximo passo.

---

# STATUS · Continente dos Ecos & Convergenia (Mapa Macro Contínuo) · 16/11/2026

**Mapa macro contínuo (`Continente dos Ecos` com cidade central `Convergenia` e spawn por setor racial) implementado e verificado.**

- **Região continental e contratos (`content/regions/continent.json`, `packages/shared/src/index.ts`, `scripts/content-build.ts`, `scripts/world-workspace.ts`, `scripts/world-cli.ts`)**: mapa `echoes-continent` (`140m × 140m`, 30 spawns divididos entre *Planalto da Alvorada* NE, *Mata das Feras e Espíritos* NW e *Bastilha da Forja e Cânions* S/SE convergindo para *Convergenia* em `0, 0`), funções `selectSpawnSlot`/`continentSectorName`/`INITIAL_REGION_BY_RACE` e `CONTINENT_ROOM_NAME`.
- **Servidor e experiência do jogador (`apps/server/src/TechnicalRoom.ts`, `apps/server/src/server.ts`, `apps/server/src/region.ts`, `apps/client/play.html`, `apps/client/src/play.ts`, `apps/client/src/content.ts`, `apps/client/src/adventure-view.ts`, `apps/client/src/scene.ts`, `apps/client/index.html`, `apps/client/src/main.ts`)**: `/play.html` conecta em `ContinentRoom` com spawn automático no setor inicial da raça, neblina proporcional à escala do mapa (`140m`) e setor em tempo real no HUD/posição; `/index.html` preserva `Jardim do Eco` e `Área técnica` adicionando `Continente dos Ecos (Convergenia)` no seletor.
- **Documentação e testes (`docs/WORLDBUILDING.md`, `CTX/ISEKAI_ADVENTURES_Base_do_Projeto.md`, `docs/DECISIONS.md`, `tests/adventure.test.ts`)**: nomes oficiais registrados e suíte cobrindo validação do JSON continental, spawn por setor (`humano`, `bestial`, `ogro`) e conclusão no Farol de *Convergenia*.
- **Verificações e pendências**: checados `npm.cmd run content:build`, `npm.cmd run typecheck`, `npm.cmd run build` e `npm.cmd test`; conferência visual/arquitetural ao vivo em `/play.html` e modelagem detalhada de biomas, NPCs e profissões dentro de *Convergenia* seguem como próximos passos.

---

# STATUS · WB-2 e WB-4 — Raças em 3D/rede, Draconiano e Ressonância da Conta · 16/11/2026

**WB-2 (raças sincronizadas na rede e visíveis em 3D) e WB-4 (Raça Rara `Draconiano` e Ressonância da Conta) implementados e verificados.**

- **Rede e 3D (`packages/shared/src/index.ts`, `apps/server/src/TechnicalRoom.ts`, `apps/client/src/hero.ts`, `apps/client/src/scene.ts`)**: `Visitor.race` sincronizado em tempo real, exibido nas listas de região (`/play.html` e `/index.html`) e aplicado por `heroFactory`/`setRace` com silhuetas/proporções e combinações dos 7 materiais compartilhados para `humano`, `celestino`, `bestial`, `ogro`, `anao` e `draconiano` (pés alinhados ao chão via `0.9 * mesh.scaling.y`).
- **Raça Rara e Ressonância (`packages/shared/src/index.ts`, `apps/server/src/profile-store.ts`, `apps/client/play.html`, `apps/client/src/play.ts`)**: concluir a etapa 4 (`quest >= 4`) grava `rareRaceUnlocked: true` na conta e habilita criação imediata de personagens `draconiano`; `resonanceLevel` contabiliza personagens da conta que concluíram a etapa 4 e aparece em `#account-resonance` (bônus numéricos de combate permanecem para etapa futura).
- **Documentação e testes (`docs/WORLDBUILDING.md`, `CTX/ISEKAI_ADVENTURES_Base_do_Projeto.md`, `docs/DECISIONS.md`, `tests/night-assets.test.ts`, `tests/adventure.test.ts`)**: canon atualizado com WB-2 e WB-4 e testes cobrindo escalas/materiais das 6 raças, bloqueio/liberação de `draconiano`, sincronização de `Visitor.race` e permanência do desbloqueio.
- **Verificações e pendências**: validados `npm.cmd run content:build`, `npm.cmd run typecheck`, `npm.cmd run build` e `npm.cmd test`; conferência visual ao vivo no navegador (login moldurado, silhuetas 3D das raças e desbloqueio em tela) e modelagem 3D das regiões continentais seguem como próximos passos.

---

# STATUS · WB-1 e WB-3 — Cosmogonia, raças iniciais e mapa macro continental · 15/11/2026

**WB-1 (raças iniciais + slot bloqueado de Raça Rara) e WB-3 (documentação macro continental) implementados e verificados.**

- **Raças na criação de personagem e persistência (`packages/shared/src/index.ts`, `apps/server/src/profile-store.ts`, `apps/server/src/server.ts`)**: `PLAYABLE_RACES` (`humano`, `celestino`, `bestial`, `ogro`, `anao`), `RACE_LABELS`, `parseRace` (assumindo `humano` quando ausente para compatibilidade e rejeitando `locked-rare` ou valores inválidos), `CharacterSummary.race` e envio/persistência em `POST /auth/register` e `POST /auth/characters`.
- **Interface de criação em `/play.html` (`apps/client/play.html`, `apps/client/src/play.ts`, `apps/client/src/style.css`)**: seletores `#register-race` e `#character-race` com as 5 raças iniciais e a opção desabilitada `Raça Rara (Desbloqueável no mundo)`, exibindo a raça escolhida no resumo do personagem ativo e na lista `#account-characters`.
- **Documentação WB-1 e WB-3 (`docs/WORLDBUILDING.md`, `CTX/ISEKAI_ADVENTURES_Base_do_Projeto.md`, `docs/DECISIONS.md`)**: cosmogonia *Convergência dos Ecos*, tabela de raças/focos introdutórios e mapa macro continental em Mermaid com as 3 regiões terrestres iniciais (*Planalto / Santuário da Alvorada*, *Mata das Feras e Espíritos* e *Bastilha da Forja e Cânions*) convergindo para a *Cidade Central Continental*, registrando `Jardim do Eco` exclusivamente como região de testes e mantendo as novas regiões apenas em documentação nesta etapa.
- **Verificações e pendências**: checados `npm.cmd run content:build`, `npm.cmd run typecheck`, `npm.cmd run build` e `npm.cmd test`; conferência visual interativa no navegador de `/play.html` (incluindo os seletores `#register-race`/`#character-race` no cartão moldurado) e modelagem 3D das regiões continentais seguem como próximos passos.

---

# STATUS · Página de login visual do jogador (`/play.html`) · 14/11/2026

**Nova interface visual de `/play.html` e login por e-mail ou nome de usuário implementados.**

- **Visual e fluxo da página de login (`apps/client/play.html`, `apps/client/src/style.css`, `apps/client/src/play.ts`, `apps/client/public/assets/login-bg.png`, `apps/client/public/assets/login-card-frame.png`, `apps/client/public/assets/login-btn-gold.png`)**: tela cheia com a arte de fundo em alta resolução (`5013×2823`) e efeito de paralaxe em camadas (fundo e cartão reagindo ao ponteiro com `prefers-reduced-motion`), moldura/logo `ISEKAI ADVENTURES` e botão dourado da referência, abas `Entrar` / `Criar conta`, campo único `"E-mail ou nome de usuário"`, checkbox `"Manter conectado"` (`localStorage` vs `sessionStorage`), link `"Esqueci minha senha"`, botões visuais Google/Discord (aguardando OAuth futuro), entrada rápida `"Continuar como visitante"` e pílula `"Opções de teste"` para `/index.html`. Após entrar, o cartão fecha e dá lugar ao mundo 3D com reabertura via `"Conta / Personagens"`.
- **Contratos e servidor (`packages/shared/src/index.ts`, `apps/server/src/profile-store.ts`)**: `parseLoginIdentifier` aceita e-mail ou apelido; `ProfileStore` garante unicidade de apelido entre contas (`409`) e permite login pelo apelido ativando o personagem correspondente.
- **Verificações e pendências**: builds e suíte executados abaixo; login social (Google/Discord) e envio real de recuperação de senha por e-mail permanecem adiados para etapa futura, e resta conferência visual interativa no navegador em `/play.html`.

---

# STATUS · M5A — Múltiplos personagens por conta · 14/11/2026

**M5A implementado e validado nos builds e testes automatizados (`53/53`).**

- **Contratos e servidor (`packages/shared/src/index.ts`, `apps/server/src/profile-store.ts`, `apps/server/src/server.ts`, `apps/server/src/TechnicalRoom.ts`)**: `MAX_ACCOUNT_CHARACTERS = 4`, `parseCharacterId` e operações `createCharacter`, `selectCharacter` e `deleteCharacter` expostas via `POST /auth/characters`, `POST /auth/characters/select` e `POST /auth/characters/delete` (Bearer token); `TechnicalRoom` vincula cada sessão ao `characterId` específico para isolar `quest`, `returns` e `nickname` por personagem.
- **Interface do jogador (`/play.html`, `apps/client/play.html`, `apps/client/src/play.ts`, `apps/client/src/style.css`)**: lista `#account-characters` com ações `Selecionar`/`Excluir` e formulário `#character-create-form` para criar até 4 personagens na conta, reconectando automaticamente na região ao trocar o personagem ativo durante uma sessão aberta.
- **Verificações**: `npm.cmd run content:build`, `npm.cmd run typecheck`, `npm.cmd run build` (`dist/play.html` e `dist/index.html`) e `npm.cmd test` (`53/53` aprovados, `0` falhas/pulados). Decisão registrada em `docs/DECISIONS.md`; cobertura automatizada em `tests/adventure.test.ts`.
- **Pendências**: teste interativo no navegador em `/play.html` criando, alternando (fora e dentro da sala 3D) e excluindo personagens, além da aplicação posterior do design definitivo.

---

# STATUS · M4D — Contas provisórias (e-mail + senha) e nova interface do jogador (`/play.html`) · 14/11/2026

**M4D implementado e validado nos builds e testes automatizados (`52/52`).**

- **Contratos e servidor (`packages/shared/src/index.ts`, `apps/server/src/profile-store.ts`, `apps/server/src/server.ts`, `apps/server/src/TechnicalRoom.ts`)**: adicionados `parseEmail`, `parsePassword`, `CharacterSummary` e `AuthAccountView`; endpoints `POST /auth/register`, `POST /auth/login` e `GET /auth/me` com `scryptSync`, sal aleatório por conta, `timingSafeEqual`, hash `sha256(token)` e schema `StoredAccount` preparado para múltiplos personagens (`characters`, `activeCharacterId`), preservando retrocompatibilidade com M4B e assumindo o apelido do personagem da conta em `onJoin`/`claim`.
- **Nova página do jogador (`apps/client/play.html`, `apps/client/src/play.ts`, `apps/client/vite.config.ts`, `apps/client/index.html`, `apps/client/src/style.css`)**: entrada multi-página gerando `dist/index.html` e `dist/play.html`; `/play.html` permite jogar como visitante ou autenticado no Jardim do Eco, criar conta ou logar com sessão ativa transferindo automaticamente o progresso atual (`claim`) e listar personagens da conta sem afetar `/index.html`.
- **Verificações**: `npm.cmd run content:build`, `npm.cmd run typecheck`, `npm.cmd run build` (`dist/play.html` e `dist/index.html`) e `npm.cmd test` (`52/52` aprovados, `0` falhas/pulados). Decisão registrada em `docs/DECISIONS.md` e cobertura integrada em `tests/adventure.test.ts`.
- **Pendências**: teste interativo manual no navegador em `/play.html` (visitante -> criar conta ao vivo -> logout -> login após reiniciar servidor) e aplicação do visual definitivo quando o layout estiver pronto.

---

# STATUS · M4B — Persistência local enxuta (Visitante -> Conta local) · 14/11/2026

**M4B implementado e validado nos builds e testes automatizados (`51/51`).**

- **Contrato e loja em disco (`packages/shared/src/index.ts`, `apps/server/src/config.ts`, `apps/server/src/profile-store.ts`)**: `JoinOptions.profileToken`, `Visitor.saved` e `parseProfileToken` (hex de 32–64 caracteres); `ProfileStore` lê sob demanda e grava de forma atômica via arquivo temporário + `renameSync` em `PROFILE_STORE_PATH` (padrão `artifacts/profiles.json`) indexando chaves por `sha256(token)` sem salvar tokens crus em disco, restaurando `quest` (`0|1|3|4`) e `returns` com preservação por `Math.max`.
- **Salas e cliente (`apps/server/src/server.ts`, `apps/server/src/TechnicalRoom.ts`, `apps/client/index.html`, `apps/client/src/style.css`, `apps/client/src/main.ts`, `apps/client/src/adventure-view.ts`)**: visitante temporário segue como padrão (`Visitor.saved === false`, sem escrita em disco para convidados); ao vincular (`#save-profile`) ou desvincular (`#clear-profile`), o cliente gerencia `'isekai:profile'` no `localStorage`, envia `claim` em sessão ativa ou `profileToken` no ingresso, salva progresso em transições e retornos mantendo o estado `adventure` isolado da região `technical`.
- **Verificações**: `npm.cmd run content:build`, `npm.cmd run typecheck`, `npm.cmd run build` (`vite build` `dist/index.html 11.42 kB`) e `npm.cmd test` (`51/51` aprovados, `0` falhas/pulados). Decisão registrada em `docs/DECISIONS.md`; cobertura automatizada em `tests/adventure.test.ts`.
- **Pendências**: teste manual no navegador ao vivo clicando `Vincular conta local (salvar progresso)` / `Desvincular conta local` e recarregando a página após reiniciar o servidor (`docs/STATUS.md` atualizado sem alterar código após o último `npm.cmd test`).

---

# STATUS · M4A — Composição completa pelo Painel/CLI e giro de 90° em colisores AABB · 13/11/2026

**M4A implementado, compilado no painel Windows e validado nos builds e testes automatizados (`50/50`).**

- **Composição no Jardim do Eco (`world-edit.ts`, `world-cli.ts`, `operator.mjs`, `OperationPanel.cs`)**: barra de composição no **`ISEKAI-Painel.exe`** e na CLI (`world:add`, `world:duplicate`, `world:remove` com `--region adventure|technical`) permite adicionar `tree`, `rock`, `banner`, `paving`, `house` (já com colisor `<id>-body`), `arch` (já com colunas `<id>-left`/`<id>-right`), `box` e `marker`, duplicar IDs (com colisores vinculados) ou remover objetos protegendo `hub`, `discovery`, `sentinel` e colisores vinculados isolados.
- **Rotação `90°` com colisores AABB**: `worldPatch` e `generateWorld` aceitam `Rotation Y` em múltiplos exatos de `90°` para caixas AABB e obstáculos compostos (`house`, `arch`), rotacionando offsets no plano `XZ`, trocando `width`/`depth` em `±90°` e mantendo `guia:colisor:*` alinhada; ângulos fora de múltiplos de `90°` seguem recusados.
- **Verificações**: `node ops/build-panel.mjs`, `npm.cmd run content:build`, `npm.cmd run typecheck`, `npm.cmd run build` e `npm.cmd test` (`50/50` aprovados, `0` falhas/pulados).
- **Pendências**: abertura interativa da nova barra de composição no **`ISEKAI-Painel.exe`** no desktop e conferência visual no Editor 5.5.3 após giro `90°` em `house`/`arch`.

---

# STATUS · M4C — Personagem Direção D (`hero.glb`) e restauração da aventura · 13/11/2026

**M4C implementado e verificado nos builds e testes automatizados; edição de teste de 06/11 revertida.**

- **Restauração de 06/11**: `house-1` revertido de `x = 12.13` para `x = -29` em `content/regions/adventure.json`, `pilots/` restaurado e artefatos temporários de 06/11 removidos; `world:status -- --region adventure` confirma `sourceHash: b66d83caf75e5868c704170bbc2871826f907807a954d79822900bb2a00356cb`, `sourceChanged: false`, `sceneChanged: false`.
- **Personagem Direção D (`hero.glb`)**: script reprodutível `scripts/build-hero-glb.py` (Blender 5.2.1 LTS `--background --factory-startup`) gera `content/sources/hero-direction-d.blend` e `apps/client/public/assets/night/hero.glb` (15 nós articulados, 1.668 triângulos, 71.188 bytes, 7 materiais `hero-0`..`hero-6`, sem extensões/câmeras/animações embutidas, `0` normais invertidas); preview Workbench inspecionado visualmente.
- **Cliente (`hero.ts` + `scene.ts`)**: carrega `hero.glb` (leitura síncrona em Node e `fetch` no navegador com fallback imediato, reflexão Z RH→LH), reutiliza os 7 `StandardMaterial`s (com `hero-2` → `hero-6` em jogadores remotos) e anima `idle`, `run`, `dash` e `pulse` sem vazamento de malhas/geometrias.
- **Verificações**: `npm.cmd run content:build`, `npm.cmd run typecheck`, `npm.cmd run build` e `npm.cmd test` (`49/49` aprovados, `0` falhas/pulados).
- **Pendências**: verificação visual em execução real WebGL 2 no navegador para `hero.glb` (animações `dash`/`pulse` e troca de cor remota em sessão viva), teste manual de foco real no Windows e medição final no notebook alvo (i5-1235U / Intel UHD / 8 GB).

---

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
