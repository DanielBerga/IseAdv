# Revisão Humana e Pendências — Marco M3 (Autoria Visual da Aventura)

Data: `02/11/2026`  
Guia prático de 5 minutos para o seu teste: [`docs/EDITAR_AVENTURA.md`](EDITAR_AVENTURA.md)  
Relatório técnico completo do marco: [`docs/M3_REPORT.md`](M3_REPORT.md)

---

## 1. Testes Humanos Recomendados (No Seu Desktop Windows)

As verificações técnicas automatizadas (49/49 testes da suíte + ciclo real fim a fim com `ISEKAI-Painel.exe`, `BabylonJS Editor.exe` 5.5.3 e duas sessões WebGL 2 no Microsoft Edge) já foram executadas e revertidas para entregar o mapa limpo. Como os testes do agente ocorrem em sessão/desktop isolado (`WinSta0\exebox-*`), os pontos abaixo dependem da sua experimentação direta na tela principal:

1. **Conforto prático de autoria do Jardim do Eco pelo painel + Editor (~5 min):**
   - Seguir o roteiro de [`docs/EDITAR_AVENTURA.md`](EDITAR_AVENTURA.md) usando `Abrir Painel.cmd` (ou `artifacts\operator\ISEKAI-Painel.exe`):
     - Selecionar **Região: Jardim do Eco** → clicar em **Abrir no Editor**;
     - Mover uma decoração (`isekai:flag-0`), um obstáculo com colisor vinculado (`isekai:house-0` ou `isekai:trail-arch`) e um ponto lógico da aventura (`isekai:discovery`, `isekai:sentinel` ou `isekai:hub`), observando os filhos `guia:*`;
     - Salvar com `Ctrl+S`, usar **Conferir alterações** → **Aplicar alterações** → **Reiniciar jogo** → **Abrir jogo** e validar a sensação no navegador;
     - Usar **Reverter última aplicação** para confirmar se o fluxo de retorno pelo painel está confortável sem usar PowerShell nem editar JSON.
2. **Teste físico de perda de foco no Windows (`Alt+Tab` real — pendência histórica desde M0.6):**
   - Com o jogo aberto e o personagem andando com `W` pressionado, pressionar `Alt+Tab` físico para outra janela do Windows, soltar `W` fora do navegador e voltar à janela do jogo, confirmando que o personagem para imediatamente e não retoma movimento involuntário. *(O foco sintético DOM/CDP e a guarda de foco do chat já passam nos testes automatizados, mas não substituem o `Alt+Tab` físico do gerenciador de janelas do Windows.)*

---

## 2. Verificações Técnicas Ainda Não Comprovadas de Forma Definitiva

Estes itens **não** impedem o uso local de M3, mas permanecem registrados com transparência para não serem confundidos com garantias absolutas:

- **Memória total do sistema (RAM física + GPU compartilhada `Intel UHD`) em uso prolongado:** as medições existentes cobrem janelas de 10–15 min de FPS/heap JS/RSS e ciclos de carga/descarte de GLBs sem crescimento persistente observado, mas não medem compromisso total de VRAM/RAM compartilhada em horas contínuas de jogo nem com Editor + navegador abertos simultaneamente (o uso simultâneo de Editor + jogo serve apenas para autoria, não como requisito de 8 GB do jogo).
- **Restauração limpa (`npm.cmd ci`) em outra pasta/máquina Windows do zero:** o pacote local (`artifacts/isekai-adventures-m05-local.zip`) e os lockfiles estão íntegros e verificados por SHA-256, mas não foi executada uma reinstalação completa via rede em pasta limpa durante M3 para preservar a árvore ativa.

---

## 3. Funcionalidades Fora do Escopo de M3 (Não Implementadas por Regra — Exigem Decisão Futura)

Os itens abaixo **não são falhas nem testes pendentes de M3**; foram deliberadamente mantidos fora deste marco conforme `CTX/ISEKAI_ADVENTURES_M3_Autoria_da_Aventura.md` e dependem de sua escolha explícita para um próximo marco:

1. **Adicionar, duplicar ou excluir objetos diretamente pela UI do Babylon.js Editor (`Add / Duplicate / Delete` visual):**
   - Em M3, a estrutura de objetos continua protegida contra exclusão/duplicação acidental no Graph (que o adaptador recusa sem perder dados). Na região técnica, a composição mínima segue disponível via `world:add`, `world:duplicate` e `world:remove`.
2. **Colisores orientados (OBB / malha) para girar ou escalar obstáculos com colisão:**
   - Como o servidor autoritativo usa colisores AABB alinhados aos eixos no plano `XZ`, casas (`isekai:house-0..3`) e a arcada (`isekai:trail-arch`) aceitam **translação `X/Z`** no Editor (carregando seus colisores vinculados), mas recusam rotação/escala ou `Y != 0` para não descolar o bloqueio físico da aparência visual.
3. **Edição visual de parâmetros numéricos de gameplay no Inspector (raios, tempos de recarga, vida e dano):**
   - Mover `isekai:discovery`, `isekai:sentinel` e `isekai:hub` já atualiza suas coordenadas lógicas e o ponto seguro de retorno `(hub.x, hub.z - 3)` no servidor, e exibe os cilindros `guia:*` com os raios reais. Os valores de raio (`2.6 m`, `3.2 m`, `11 m`), cooldowns e HP permanecem definidos no contrato/JSON, sem exigir inspector customizado nesta etapa.
4. **Expansão de jogo, arte final e operação externa:**
   - Modelagem/arte final definitiva da Direção D (personagens animados, texturas finais), novos mapas/biomas, combate expandido, inventário/economia, persistência de progresso/contas e ativação da rota externa M0.5 (HTTPS/WSS para convidados fora da máquina local).
