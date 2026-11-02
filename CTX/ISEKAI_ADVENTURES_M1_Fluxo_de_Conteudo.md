# ISEKAI ADVENTURES — M1: fluxo de conteúdo da engine

28/10/2026. Plano de execução proposto após o relatório M0.6; não é implementação concluída. Implementação pelo Codex, preservando o repositório existente.

## Resultado esperado

Alterar os dados de uma região e substituir um objeto visual sem reescrever movimento, rede ou simulação. Preparar o caminho para edição visual pelo usuário e conteúdo pelos agentes. Usar exclusivamente a área técnica e assets mínimos de teste: nenhuma cidade, personagem final, armadura, animação elaborada ou bioma deve ser produzido nesta etapa.

## Estado de entrada

M0.6 relatado como entregue: 17 testes, tipos/build, ensaio gráfico de 15min05s com aproximadamente 60 FPS nas três janelas medidas e carga de 30 SDKs por cinco minutos sem timeouts/desconexões. Previsão/reconciliação local foi introduzida e a confirmação de comandos descartados por fila cheia foi corrigida. O STATUS registra aprovação do usuário para controle sob atraso. Esses resultados não validam rede externa nem desempenho com assets finais.

Pendências: perda real de foco no Windows mantendo tecla pressionada; RSS cresceu na carga e estabilizou no idle observado. Acompanhar memória em verificações normais e em ciclos de conteúdo; não declarar vazamento nem estabilidade definitiva sem evidências. M0.5 externo continua pendente. Não abrir outro ciclo amplo de benchmark sem falha nova ou mudança relevante.

## Limites

- Ler AGENTS.md, CTX, STATUS e decisões atuais antes de modificar o projeto. Preservar alterações e instâncias de execução do usuário.
- TypeScript, Babylon.js/WebGL 2, Node.js e Colyseus permanecem. Não reescrever a base por preferência arquitetural.
- Manter servidor autoritativo, previsão/reconciliação e seus testes. Não aumentar o escopo de física: plano horizontal e obstáculos simples bastam; rampas/terreno/voo ficam para depois.
- Notebook: i5-1235U, Intel UHD, 8 GB compartilhados. Evitar carregar editor, servidor, ferramentas e cliente simultaneamente para inferir requisito de jogo.
- Sem publicação, contratação ou alteração de firewall/rede. Não instalar ferramenta pesada apenas para preencher checklist. Não construir editor próprio nem engine genérica.
- Imagem D é direção artística futura. Não produzir arte nova para demonstrar importação. Se houver um asset de teste adequado já disponível no repositório, reutilizar; caso contrário, gerar um GLB geométrico mínimo com os recursos existentes e documentar sua origem.

## M1.1 — Região e conteúdo como dados

Reaproveitar a definição existente em content/regions e seus contratos. Definir apenas o necessário: versão de formato, IDs estáveis de região/objeto/asset, caminho local de asset, transformação, limites, pontos de entrada e colisores simples. Separar apresentação (luzes, cores, objetos decorativos) de regras canônicas do servidor.

Adotar uma convenção explícita de unidades/eixos/pivôs e testar transformações. Validar arquivo antes de usar: valores finitos, limites positivos, IDs únicos, asset existente, transformação suportada e versão reconhecida. Mensagens de erro devem indicar arquivo/objeto/campo.

Cliente e servidor devem derivar colisores da mesma fonte canônica confiável ou do mesmo artefato compilado. O cliente não pode enviar geometria ou edição de mapa como autoridade durante a sessão. Transformações não suportadas (como rotação arbitrária de um colisor AABB) devem ser recusadas claramente em vez de produzir divergência invisível.

Critério: mudar posição/dimensão de um obstáculo no dado da região, reiniciar/recarregar conforme o fluxo documentado e observar apresentação e colisão corretas em duas sessões. Não exigir live editing multiplayer.

## M1.2 — Carregar, reutilizar e liberar assets

Introduzir carregamento GLB/glTF mínimo compatível com a versão instalada de Babylon.js. Considerar AssetContainer ou mecanismo equivalente documentado. Evitar múltiplos downloads desnecessários do mesmo recurso; compartilhar materiais quando apropriado; estabelecer propriedade e descarte explícitos de instâncias e recursos compartilhados.

Demonstrar com um objeto mínimo importado e duas instâncias dele na região técnica. Não mudar a representação dos jogadores nesta etapa. Erro de carregamento deve ser visível e recuperável, sem travar a sala. Caminhos precisam funcionar no build de produção e não somente no servidor de desenvolvimento.

Critério: mesmo asset pode ser instanciado duas vezes; remover uma instância não destrói a outra; liberar o último uso limpa recursos exclusivos e referências. Documentar o que é mantido em cache e quando é liberado. Remover da cena não equivale automaticamente a liberar memória.

## M1.3 — Decisão do fluxo de edição visual

Avaliar Babylon.js Editor para o fluxo concreto de mover um objeto, salvar e levar o resultado ao runtime atual. A documentação oficial informa gizmos e importação GLB/glTF, mas não garante integração automática com o schema do jogo.

Limitar a avaliação a essa operação com a área/asset mínimos. Se o editor já estiver disponível, testar o caminho real. Se não estiver e exigir instalação pesada, investigar documentação/formato de saída e apresentar a dependência ou alternativa antes de instalar; não declarar teste prático realizado. Não bloquear M1.1/M1.2 por essa disponibilidade.

Se houver integração viável, produzir um adaptador pequeno e documentar qual arquivo é fonte editável e qual é derivado; nunca manter duas versões autoritativas concorrentes do mapa. Garantir que editor não introduz câmeras/luzes/scripts incompatíveis silenciosamente no jogo. Caso o fluxo não seja adequado, entregar decisão fundamentada e alternativa estreita para escolha do usuário, sem construir um editor completo por iniciativa própria.

Critério: demonstrar ida/volta real se possível ou entregar decisão com lacuna de acesso declarada, formato, limitações e próximo passo concreto. O resultado deve preservar edição manual e por agentes sem alterações perdidas no próximo export.

## M1.4 — Verificação e entrega

- Reexecutar regressões relevantes de movimento, previsão/reconciliação, colisão, chat e reconexão, além de tipos e build.
- Testar dados inválidos e lifecycle de recursos. Repetir cerca de dez ciclos de carregar/instanciar/liberar na área técnica, observando contagens de meshes/materiais/texturas/listeners e memória disponível com escopo identificado. Não exigir queda imediata de RSS para declarar descarte correto.
- Validar duas sessões após mudança de região e build compilado. Não implementar transferência entre regiões ou streaming de mundo nesta etapa.
- Oferecer ao usuário o teste manual pendente: manter W, retirar foco real da janela sem soltar, soltar fora, voltar e conferir ausência de movimento preso. Se não houver execução humana ou acesso à janela nativa, preservar como não comprovado. Não substituir por dispatch de evento sintético e declarar equivalência.
- Não atribuir a cápsulas ou GLB de teste validade artística. Não repetir os ensaios de 15 minutos/30 SDKs por rotina; repeti-los apenas se regressão ou mudança de comportamento justificar.
- Documentar estrutura, convenções, fontes/derivados, reprodução de edição/importação e limitações em docs/CONTENT_PIPELINE.md, com resumo em STATUS/DECISIONS.

## Continuação e ponto de revisão

Avançar autonomamente entre M1.1, M1.2 e verificações. Escalar apenas bloqueio real ou decisão material, gastos, instalação pesada não contemplada ou exposição externa. Entregar um relatório consolidado. O ponto importante de revisão humana é a escolha da ferramenta/fluxo de edição visual, não cada arquivo ou teste.

## Prompt para o Codex

Continue o projeto existente e execute este plano M1. Leia primeiro AGENTS.md, CTX, STATUS e decisões; atualize instruções locais de escopo se ainda restringirem o trabalho a M0.6, preservando as demais regras. Priorize conteúdo por dados, importação/lifecycle de um GLB mínimo e avaliação limitada do fluxo de edição visual. Não refaça a rede, crie editor próprio, produza cidade/arte final ou inicie combate e contas. Preserve as pendências explícitas de foco e memória. Não publique ou contrate. Execute verificações pertinentes e entregue relatório consolidado com demonstração reproduzível e decisão sobre edição visual.

## Referências técnicas oficiais

- https://editor.babylonjs.com/documentation/basics/composing-scene
- https://doc.babylonjs.com/features/featuresDeepDive/importers/assetContainers

Verificar APIs e formatos da versão instalada antes de implementar.
