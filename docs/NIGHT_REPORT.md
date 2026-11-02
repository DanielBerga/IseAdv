# Missão noturna — relatório consolidado

30/10/2026. Versão funcional local entregue após a retomada por CONTINUAR. A implementação N0–N4 está integrada; N5 foi executado com cortes de validação explicitados abaixo. Não é aprovação artística, balanceamento final ou duração/diversão comprovada por uma pessoa.

## Resultado por fase

| Fase | Resultado real | Limites |
| --- | --- | --- |
| N0 | Baseline 37/37; checkpoint anterior e pausa verificados; retomada comparou todos os arquivos sem divergências | Git sem identidade/commit; snapshots em vez de identidade inventada |
| N1 | Painel WinForms compilado, launcher, supervisor de ações fixas, saúde/erros/log, start/restart/open/stop/quit; alternativa Jogar Local.cmd iniciou e encerrou com código 0 | GUI nativa não inspecionada: controle do app expirou na ausência; abertura do navegador padrão pelo launcher não clicada na automação |
| N2 | Jardim do Eco separado; 57 objetos, 9 GLBs originais <150 KB; personagem paramétrico articulado; área técnica preservada | Blockout de protótipo, piso plano; autoria visual da aventura ainda não adaptada ao Editor |
| N3 | E desbloqueia Eco individual; F tem alcance/direção/LOS/recarga no servidor; HUD e reconexão | Estado em memória, sem conta/persistência após saída/reload/restart |
| N4 | Dash pela sequência/previsão/ACK e colisão varrida; sentinela individual com marca, dano e retorno seguro; sem PvP/invulnerabilidade | Um desafio imóvel, números experimentais centralizados |
| N5 | Tipos/build, 45 testes, TCP150ms, duas sessões reais, ciclos completos em B e depois A, teste de operação e memória analisada; evidências e pacote de fontes | Teste físico Windows, GUI nativa, vídeo, restauração/npm ci em segunda pasta e experiência humana de5–10min não executados |

## Verificação reproduzível

Na raiz, **npm.cmd run typecheck**, **npm.cmd run build**, **npm.cmd test**. Todos passaram. Suíte conjunta: **45/45, 13,44s** (tests-delivery.txt). A última alteração de UI corrige título/textos da região técnica; tipos/build repetidos depois dela passaram, e a interface técnica final foi aberta/entrou/renderizou uma cápsula e quatro GLBs. Não foi necessário repetir testes de regras por essa alteração de texto. Build final tem aviso de chunk principal **1697,35 KB (419,08 KB gzip)**; não foi escondido nem tratado como falha.

A primeira tentativa de testes na retomada sob restrição de rede falhou ao iniciar salas e foi interrompida; a execução local permitida passou integralmente. O primeiro início do supervisor nesse ambiente também falhou no fetch de saúde e limpou os próprios serviços. A repetição local permitida funcionou. Isso não foi contado como teste de gameplay bem-sucedido.

**node scripts/test-operator.mjs** passou: abrir offline informa erro, servidor de prova ocupando2577 é preservado, concorrência é rejeitada, início só fica online após saúde, abrir emite URL fixa, reinício funciona, stop libera2577/5190 e quit sai0. Registro detalhado: metrics/night/operator-smoke.json. **node ops/build-panel.mjs** confirmou compilação. Launcher alternativo testado por **node ops/play-local.mjs**, início→Q/Enter→exit0. Portas próprias de operação2577/5190; o launcher não aceita comandos arbitrários.

Testes novos significativos: versão explícita de conteúdo e referências; ações com ID/distância/desbloqueio/direção/LOS/recarga/seq; progresso independente; ataque anunciado, esquiva, dano/retorno e queda; dash em parede fina e replay/ACK; salas reais com mapa do join ignorado; relay TCP150ms com convergência; winding/loader GLB e descarte de personagens. Preservadas as verificações anteriores de chat, reconexão, conteúdo e transações Editor.

## Gameplay real e evidências

Antes da pausa, sala6IB_e4LPY: B/sYFEBpZTv completou relicário→seis golpes→farol/E, vida100; chat E/F/Espaço não disparou habilidade e reconexão preservou ID/conclusão. A sofreu dano/retorno seguro preservando Eco e venceu a sentinela, mas ainda não tinha concluído retorno/E. O screenshot antigo foi corretamente renomeado **night-a-return-in-progress.png**.

Na retomada, sala9S6M7XLHM: A/jxxrjOZei concluiu descoberta→sentinela→retorno/E, vida100 e um retorno seguro, enquanto B/ZnUlUti4m permaneceu com poder desconhecido. A contornou as colunas pelo lado livre; não foram removidas colisões nem reduzida dificuldade. **night-resume-completed-a.png**, resume-completed-a.txt e resume-independent-b.txt documentam a conclusão e independência. Assim os dois visitantes tiveram ciclos completos observados em execuções distintas, não simultaneamente do começo ao fim.

O controle de navegador teve tempos limites e reinício da sessão de automação; uma sequência de três golpes foi interrompida. Conferência posterior mostrou sentinela30/180; só após novo golpe observado e retorno/E foi declarada conclusão. Também houve reconexão durante a interrupção, mesmo ID restaurado. A espera longa por permissão nativa anterior e esses intervalos não são desenvolvimento contínuo.

Área técnica final: seletor→?region=technical, sala eZ14mJSeu, sessão gLLpa0D9c; quatro GLBs, uma cápsula e instruções próprias. Evidência: night-technical-final.png e technical-final.txt. O servidor resolve tipos de sala permitidos e recusa revisão incompatível; não recebe mapa autoritativo do cliente.

## Métrica no notebook

Fonte: metrics/night/graphics-10min.json. Produção, Chromium/WebGL2/ANGLE Intel UHD0x4628, **600042ms de parede**,599982,9ms ativos conforme APIs do documento,35703intervalos,2 visitantes,sem bots/figuras locais extras. Buffer conferido e fixado em **1280×720**, nunca reduzido silenciosamente para melhorar FPS. A opção de coletor600s foi corrigida para usar a duração escolhida, em vez do limite antigo30s.

| Métrica | Nova cena |
| --- | ---: |
| FPS pela média dos intervalos | 59,5067 |
| Intervalo médio / p95 / p99 | 16,805 /18 /23,3ms |
| Intervalos >50ms | 6 |
| CPU em torno do render média / p95 / p99 | 4,752 /8,4 /11,2ms |
| Recursos finais | 228 meshes;49 materiais;1 textura;80 geometrias;51 TransformNodes |

Contexto histórico M0.4:30s,1265×718,2 visitantes,59,97FPS,p9517ms. Resolução, duração e conteúdo são diferentes; não é comparação controlada de mesmo custo. O recorte atual se aproximou de60FPS, sem garantia de manter com arte/personagens finais. CPU render não mede tempo da GPU. Foco é document.hasFocus/hidden, sem comprovar Alt+Tab físico. Texto adicional da contagem regressiva no HUD foi incorporado durante a janela; regras, assets e renderer foram os mesmos. Textos finais da região técnica também são posteriores. Não houve motivo material para repetir dez minutos.

Memória: **60 amostras a cada~10s**, heapJS **28,07–53,27MiB**, média39,35MiB; primeira50,94MiB e última31,36MiB. Médias por minuto variaram sem crescimento persistente observado.59/60 amostras tinham228meshes/80geometrias; uma tinha206/59 durante ciclo de sessão, seguida de retorno. Materiais/texturas/TransformNodes/observadores constantes. Não há crescimento persistente demonstrado nesta janela; não é prova de ausência de vazamento. Não foram medidos RSS total, memória nativa/GPU ou RAM total do sistema. Análise: metrics/night/memory-analysis.json.

## Correções e cortes

Winding dos GLBs foi corrigido: refletir Z já converte orientação; a inversão extra de índices tornava faces internas visíveis. Testes de normais/loader cobrem os assets. NodeNext exigiu extensões .js nos módulos usados pelo teste; corrigido. HUD ganhou contagem regressiva do ataque. Medição longa ganhou janela real de600s e buffer explícito. Textos técnicos foram separados dos controles da aventura.

Sem animação esquelética/arte final, mundo conectado, contas, economia, PvP, pathfinding, streaming ou sistema genérico. Não foi produzido vídeo. O painel edita somente a fonte técnica com o fluxo world:* existente; não fingir suporte visual da aventura. Qualidade da referência D e sensação/ritmo dependem da avaliação do usuário. [REVISAO_MANHA.md](REVISAO_MANHA.md) distingue esses itens.

## Entrega, recuperação e próximos passos

[Guia para jogar](BOM_DIA.md), [assets/fontes](ASSETS_NIGHT.md), [estado corrente](NIGHT_STATUS.md) e [recuperação](NIGHT_CHECKPOINT.md). Pacote final: artifacts/checkpoints/night-2026-10-30-final.zip; SHA e contagem no recibo .zip.json; conferência em .zip.verified.json. Inclui fontes, dados, assets, lock, docs/evidências e launchers; exclui dependências, caches, segredos e builds. Não foi restaurado numa segunda pasta; o verificador confere todos os hashes sem extrair sobre trabalho atual.

Serviços próprios encerrados normalmente por Q/quit e IPC, abas de teste fechadas. Não houve push/publicação, gastos, alterações de segurança, atualização global comandada ou identidade Git inventada. Próximo incremento recomendado: revisão humana do recorte e operação; depois orientação/autoria limitada da aventura. Não expandir conteúdo antes desse retorno.
