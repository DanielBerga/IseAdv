# Decisões temporárias da missão

30/10/2026. Nenhuma decisão de balanceamento/lore/arte é permanente.

- Região experimental Jardim do Eco: praça de encontro, trilha e relicário, sentinela e retorno. Não define origens raciais/lore. Fonte adventure.json separada da técnica.
- Poder Pulso do Eco, dano/recarga/alcance centralizados no JSON v2. Desbloqueio, combate e conclusão individuais por sessão; sem conta/moeda/PvP. Reconexão preserva; encerramento da sessão perde progresso.
- Dash curto varrido por subpassos existentes, com recarga e sequência de movimento; previsão pura/reconciliação. Sem invulnerabilidade; escapar da área evita dano.
- Arte original paramétrica de protótipo: pedra creme, telhado terracota, estandarte azul/verde, árvores em massas, marco de aqueduto; referência D vista, sem prometer fidelidade final. Fontes de geometria editáveis no script; sem imagem plana fingindo ambiente.
- Painel WinForms compilado pelo csc já instalado; supervisor Node cuida apenas dos próprios processos, com saúde e encerramento IPC. Nenhuma mudança de ExecutionPolicy ou instalação global.
- Ferramentas/serviços indisponíveis não bloqueiam gameplay; revisão humana vai a REVISAO_MANHA.

- Testes reais revelaram winding invertido ao converter MeshBuilder LH para GLB RH. A reflexão Z já converte a orientação: remover inversão extra dos índices; teste de normais/triângulos e loader real cobre 9 assets. Sem alteração da fonte técnica.
- Esquiva exige reagir à marca e permanecer fora até o impacto, não voltar imediatamente para ela. Contagem regressiva no HUD foi acrescentada. B completou descoberta→seis golpes→retorno com vida100, com dash reativo. A sofreu retorno seguro e reteve o desbloqueio.
- Medição longa usa opção explícita buffer fixo1280x720 e janela de600s (corrigido o limite original30s do coletor), nunca FPS obtido por reduzir silenciosamente a resolução. Override de viewport não redimensionou A inicialmente; buffer foi conferido pelo atributo do canvas e diagnóstico.
- Controle nativo do painel aguardou aprovação de aplicativo e expirou; inspeção visual permanece revisão, sem repetir solicitações ao usuário ausente. Supervisor testado via mesmo protocolo stdio. O intervalo de espera não é declarado desenvolvimento contínuo.

- 30/10/2026: pausa explícita do usuário para troca de rede. Encerrar apenas serviços próprios e guardar checkpoint; não continuar desenvolvimento até CONTINUAR. Sessões são provisórias e encerramento do servidor as perde. A conclusão de B e chefia de A são evidência parcial; retorno/E final de A não foi comprovado e o arquivo de screenshot foi renomeado para não alegar conclusão falsa.
- 30/10/2026: CONTINUAR recebido. Arquivos do checkpoint inalterados na retomada. Reutilizar medição longa; concluir verificações sem repeti-la. Fornecer Jogar Local.cmd como alternativa à janela nativa não inspecionada, com as mesmas ações fixas do supervisor.
