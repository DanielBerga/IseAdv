# WORLDBUILDING · WB-1, WB-2, WB-3, WB-4 e WB-5 (Continente Macro)

Documento canônico de criação de mundo para **ISEKAI ADVENTURES**, alinhado ao [Base do Projeto](../CTX/ISEKAI_ADVENTURES_Base_do_Projeto.md). Define a cosmogonia inicial (**WB-1**), a identidade visual e de rede das raças em 3D (**WB-2**), o mapa macro continental (**WB-3**), o desbloqueio da Raça Rara + Ressonância da Conta (**WB-4**) e o planejamento completo de todas as regiões do primeiro continente (**WB-5**).

---

## WB-1 · Cosmogonia: Convergência dos Ecos

Diferentes mundos colidiram, misturando fragmentos geográficos, culturas e correntes espirituais em um único grande continente comum. Desse choque nasceram ressonâncias dispersas que o mundo reconhece como **Ecos** — e também fissuras instáveis por onde vazam **Ecos Corrompidos**.

Almas reencarnadas atravessam diretamente os **Portais de Convergência** (ou *Portal Celestial*) para chegar ao mundo convergido em novas linhagens físicas, explorando territórios contrastantes, dominando técnicas próprias e reconstruindo laços em torno da cidade central **Convergenia**.

---

## WB-1 e WB-4 · Raças, Raça Rara (`Draconiano`) e Ressonância da Conta

- **Escolha direta:** o jogador escolhe a raça livremente na criação da conta ou ao abrir um novo slot de personagem na mesma conta (nunca sorteada).
- **Múltiplos personagens:** a conta comporta até 4 slots de personagem (`MAX_ACCOUNT_CHARACTERS = 4`), permitindo experimentar combinações raciais e regiões iniciais diferentes.
- **WB-4 · Raça Rara (`Draconiano`):** linhagem ancestral de escamas e chama astral que desperta na **Mata das Feras e Espíritos**. Fica visível e desabilitada nos seletores de criação e recusada no servidor (`parseRace`) até que pelo menos **1 personagem da conta conclua a expedição (`quest >= 4`)**. Uma vez liberada, `rareRaceUnlocked` permanece verdadeiro para toda a conta.
- **Regiões exclusivas futuras:** novas regiões exclusivas de despertar ficam reservadas apenas para raças ainda mais raras (**Únicas ou acima**) em marcos futuros.
- **WB-4 · Ressonância da Conta:** cada personagem da conta que concluir a etapa 4 aumenta o indicador `resonanceLevel` exibido no painel da conta (`#account-resonance`). Nesta etapa o nível funciona apenas como indicador de progresso compartilhado da conta; bônus numéricos de combate/recarga ficam para etapa futura.

| ID | Raça | Região inicial no continente | Foco introdutório | Estado atual |
| :--- | :--- | :--- | :--- | :--- |
| `humano` | **Humano** | Planalto da Alvorada | Dash e Poder Espiritual à distância | Jogável (inicial) |
| `celestino` | **Celestino** | Planalto da Alvorada | Dash e Poder Espiritual à distância | Jogável (inicial) |
| `bestial` | **Bestial** | Mata das Feras e Espíritos | Mobilidade, perseguição e golpes rápidos | Jogável (inicial) |
| `ogro` | **Ogro** | Bastilha da Forja e Cânions | Impacto corpo a corpo, leitura de área/defesa | Jogável (inicial) |
| `anao` | **Anão** | Bastilha da Forja e Cânions | Impacto corpo a corpo, leitura de área/defesa | Jogável (inicial) |
| `draconiano` | **Draconiano** | Mata das Feras e Espíritos | Linhagem ancestral dracônica | Raça Rara (desbloqueada após concluir etapa 4 na conta) |

---

## WB-2 · Identidade Visual e Sincronização das Raças em 3D

- **Sincronização na rede:** `Visitor.race` integra o estado Colyseus com padrão `'humano'`, garantindo compatibilidade com visitantes convidados e exibindo a raça na lista `#visitors` de `/play.html` e `/index.html`.
- **Diferenciação leve em 3D:** `heroFactory` ([apps/client/src/hero.ts](../apps/client/src/hero.ts)) diferencia silhueta (`root.scaling` e proporções de tronco/cabeça/lâminas) e combina os mesmos 7 materiais congelados (`hero-0` a `hero-6`) de `hero.glb`, preservando custo constante de draw/materiais para Intel UHD 8 GB.

| Raça | Proporção / silhueta | Paleta predominante |
| :--- | :--- | :--- |
| `humano` | Padrão (`[1.00, 1.00, 1.00]`) | Túnica azul aço, capa coral (próprio) / verde-musgo (remoto) |
| `celestino` | Esguia e alta (`[0.96, 1.07, 0.96]`), lâminas alongadas | Túnica marfim, capa e colar dourados, cabelos marfim |
| `bestial` | Ágil (`[1.03, 0.98, 1.05]`), cabeça destacada | Túnica verde-musgo, cabelos e capa coral, detalhes bronze |
| `ogro` | Robusta e alta (`[1.22, 1.14, 1.20]`), tronco e lâminas largas | Túnica/cabelos ardósia escuro, colar dourado, lâminas coral |
| `anao` | Compacta e larga (`[1.14, 0.78, 1.14]`), cabeça/tronco largos | Túnica dourada, capa coral, colar ardósia |
| `draconiano` | Imponente (`[1.08, 1.10, 1.08]`), lâminas dracônicas alongadas | Túnica coral, capa ardósia, detalhes e lâminas douradas |

---

## WB-3 e WB-5 · Mapa Macro do Continente dos Ecos

### Princípios Geográficos e de Exploração

1. **Um gigantesco continente terrestre:** o primeiro continente (**Continente dos Ecos**) reúne **8 territórios** (**Convergenia** como cidade central + **7 grandes regiões de exploração**) em terra firme, com biomas e temas extremamente destoantes entre si para instigar a descoberta.
2. **Escala enorme e incentivo a montarias:** as regiões possuem **grandes distâncias entre seus centros**, abrindo espaço para eventos dinâmicos, ações, missões, monumentos colossais, segredos e paisagens ao longo do caminho. O uso de **montarias** deve ser incentivado nas travessias.
3. **Estrutura híbrida em camadas assimétricas:** o núcleo inicial (**Convergenia** + **R1**, **R2** e **R3**) mantém continuidade direta, enquanto passagens e rotas de fronteira conectam às **4 grandes regiões externas** (**R4**, **R5**, **R6** e **R7**).
4. **Ameaça central:** **Ecos Corrompidos** vazam da colisão dos mundos, intensificando-se do anel intermediário até o epicentro na **Cicatriz da Colisão**.
5. **Ilhas flutuantes e oceânicas:** existem no universo mais amplo, mas **não** pertencem ao cenário inicial nem às rotas deste continente.
6. **`Jardim do Eco` é apenas região de testes:** `content/regions/adventure.json` serve exclusivamente como ambiente técnico de validação e **não** fará parte do jogo final.
7. **Profissões e recursos em aberto:** a definição de profissões, coleta e recursos por região permanece adiada para decisão futura.

### Diagrama de Fluxo Continental · Continente dos Ecos

```mermaid
flowchart TD
  Portais["Portais de Convergencia (Chegada de Almas)"] --> R1["R1 · Planalto da Alvorada (NE · Humano, Celestino)"]
  Portais --> R2["R2 · Mata das Feras e Espiritos (NW · Bestial, Draconiano)"]
  Portais --> R3["R3 · Bastilha da Forja e Canions (S/SE · Ogro, Anao)"]

  R1 <-->|"Estrada continua"| Hub["Convergenia (0, 0 · Cidade Central, Guildas & Estabulos)"]
  R2 <-->|"Estrada continua"| Hub
  R3 <-->|"Estrada continua"| Hub

  R1 -->|"Passagem Norte (Montaria)"| R6["R6 · Geleira do Relogio Parado (Extremo NE · Avancada)"]
  R2 -->|"Trilha Profunda (Montaria)"| R5["R5 · Bosques Micoticos de Umbria (Extremo NW · Intermediaria/Avancada)"]
  R2 <-->|"Rota Oeste"| R4["R4 · Salina dos Espelhos e Miragens (Oeste/SW · Intermediaria)"]
  R3 <-->|"Rota Sul"| R4
  R3 -->|"Fenda Leste (Fronteira)"| R7["R7 · Cicatriz da Colisao (Extremo SE · Endgame do Continente)"]
  R6 -.->|"Fenda Congelada"| R7
  R5 -.->|"Corredor de Esporos"| R6

  Test["Jardim do Eco (Somente Testes e Prototipacao - fora do jogo final)"]
```

### Todas as Regiões do Primeiro Continente

#### Núcleo Contínuo Inicial (Implementado em protótipo `content/regions/continent.json`, `echoes-continent`, `140m × 140m`)
- **Cidade Central — Convergenia (`0, 0`):** grande polo murado e praça central no coração do **Continente dos Ecos** para onde as estradas iniciais convergem continuamente, concentrando a Praça do Portal Central (id técnico `hub` no protótipo), encontro entre raças, estábulos de montarias, futuro mercado e futura especialização em profissões.
- **R1 · Planalto da Alvorada (Setor Nordeste · spawns 1–10 · `Humano`, `Celestino`):** platô elevado em terra firme com tons marfim e dourado, marcado por ruínas antigas de ressonância espiritual e campos abertos de visibilidade longa. Introduz controle de **Dash** e ataques/canalizações de **Poder Espiritual à distância**.
- **R2 · Mata das Feras e Espíritos (Setor Noroeste · spawns 11–20 · `Bestial`, `Draconiano`):** floresta densa esmeralda com árvores colossais, trilhas naturais, clareiras e fauna territorialista. Introduz ritmo acelerado focado em **mobilidade**, **perseguição** e **golpes rápidos**.
- **R3 · Bastilha da Forja e Cânions (Setor Sul/Sudeste · spawns 21–30 · `Ogro`, `Anão`):** desfiladeiros terrosos/cobre, pontes metálicas e postos fortificados. Introduz combate pesado com **impacto corpo a corpo** e leitura de **telegrafos/área e defesa**.

#### Grandes Regiões Externas (Planejamento Macro · Próximos Marcos de Conteúdo)
- **R4 · Salina dos Espelhos e Miragens (Oeste / Sudoeste · Intermediária):** deserto plano de sal branco-azulado que reflete o céu como um espelho, cortado por obeliscos inclinados e carcaças gigantescas de embarcações de outro mundo encalhadas no sal. Projetada para galopes longos em **montaria**, tempestades de miragem, segredos sob a crosta e os primeiros bolsões de **Ecos Corrompidos** refratados em cristal.
- **R5 · Bosques Micóticos de Umbria (Extremo Noroeste · Intermediária / Avançada):** floresta coberta por cogumelos gigantes bioluminescentes (violeta, ciano e âmbar) que bloqueiam o sol, com névoa baixa, ravinas ligadas por pontes de micélio e ruínas tomadas por esporos. Foca exploração vertical, eventos de esporos e criaturas espirituais distorcidas por **Ecos Corrompidos**.
- **R6 · Geleira do Relógio Parado (Extremo Norte / Nordeste · Avançada):** tundra de gelo azul-cobalto e rocha obsidiana onde monumentos colossais e torres de mundos colididos ficaram congelados em ângulo no instante do impacto, sob auroras pálidas. Favorece travessias longas entre abrigos térmicos, mistérios temporais e **Ecos Corrompidos** que alteram a cadência dos combates.
- **R7 · Cicatriz da Colisão (Extremo Sul / Sudeste · Endgame do Continente):** o epicentro do choque dos mundos — solo de vidro vulcânico negro, fendas de magma violáceo/carmesim, tempestades de cinza brilhante e megastruturas partidas cravadas no chão. Concentra a maior vazão de **Ecos Corrompidos**, eventos mundiais cooperativos, guardiões e chefes de incursão do continente.
