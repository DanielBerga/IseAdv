# ISEKAI ADVENTURES — M2: edição de regiões no fluxo de trabalho

29/10/2026. Plano para implementação pelo Codex; funcionalidades abaixo ainda não implementadas. Usuário aprovou o conforto do Babylon.js Editor: considerou completo, intuitivo e familiar por sua experiência com Roblox Studio. Editor escolhido para a autoria visual; integração ainda precisa passar do recorte de dois objetos para um fluxo repetível.

## Resultado desejado

Abrir uma região baseada no JSON atual, editar no Babylon.js Editor, salvar e aplicar as mudanças validadas ao jogo com poucos comandos. O usuário não deve sincronizar posições manualmente antes de cada ciclo, calcular unidades, criar nomes de sessão ou manipular hashes. Proteções de conflito continuam internas e erros relevantes são apresentados claramente.

## Base e limites

Ler AGENTS.md, CTX, STATUS, CONTENT_PIPELINE e EDITOR_PILOT existentes. Atualizar regras locais para refletir aprovação do Editor e escopo deste plano, preservando demais restrições. Reutilizar o adaptador e os testes M1.3 quando úteis, sem descartar evidências.

JSON permanece fonte única de conteúdo. Projeto do Editor é uma área de trabalho derivada e pode conter edições não aplicadas; não sobrescrevê-las automaticamente. Runtime continua separado do template e não carrega cena inteira, scripts, câmeras ou materiais arbitrários do Editor. Nenhum servidor aceita edição do mapa por mensagem do cliente.

Usar apenas a área técnica, objetos simples e GLB já existente. Não criar mapa artístico, personagens finais, combate, contas, novos sistemas de física ou editor próprio. Não publicar, contratar ou alterar configurações de segurança. Preservar processos do usuário. Manter o alvo de notebook com 8 GB; não avaliar requisitos de jogo pela execução simultânea de todas as ferramentas.

## M2.1 — Abrir para edição a partir da fonte atual

Introduzir um ponto de entrada de comando para preparar/abrir a região atual. Nomes sugeridos como world:edit são exemplos, não comandos já existentes. O agente deve escolher e documentar os comandos reais.

- Ler e validar a fonte e gerar/atualizar o recorte editável no projeto real do Editor, com base no formato já observado. Automatizar conversões e mapa de IDs. Não executar scripts de cena serializados.
- Generalizar além dos nomes hardcoded block-east/marker-a para os objetos suportados da região. Manter separação entre colisor e representação visual, wrappers do GLB e conversão do importador.
- Reutilizar instalação e projeto adequados sem migrar o jogo. Não criar novo template e baixar dependências a cada abertura.
- Preparar baseline e identificador de transação internamente. Se houver trabalho visual não aplicado, não substituir a cena nem escolher silenciosamente qual edição vence. Explicar o conflito e oferecer resolução explícita preservando cópias.
- Se o aplicativo tiver o projeto aberto, respeitar seu estado de salvamento; não alterar arquivos por trás da UI e depois presumir que a cena em memória foi atualizada. Documentar/reabrir a cena quando necessário, verificando o conteúdo mostrado.

Conclusão: alterar manualmente um campo suportado no JSON com o Editor fechado e depois iniciar edição deve mostrar o valor correto sem o usuário copiá-lo para o Editor.

## M2.2 — Salvar e aplicar com uma operação de rotina

Criar uma operação que leia a cena salva, produza diff legível, valide, confira conflitos, aplique patch e gere os dados necessários. Preservar dry-run separado para inspeção e uma reversão de cada transação por hash, sem apagar alterações posteriores.

- Não exigir nome manual de sessão, conversão de escala nem uma sequência completa de tipos/build/testes em toda edição. Esses controles ficam no pipeline e nos checks de desenvolvimento apropriados. Erro de validação não deve escrever parcialmente a fonte.
- Mostrar resumo do que mudou e passo necessário para ver o resultado no dev. Reiniciar apenas instâncias gerenciadas por essa ferramenta, com encerramento normal; instâncias preexistentes do usuário exigem instrução de reinício no terminal correspondente, sem matar PIDs indiscriminadamente.
- Se reiniciar automaticamente não for simples, manter reinício manual explícito como limite temporário. Não implementar live editing multiplayer nesta etapa.
- Uma exportação sem mudanças deve ser no-op. Um segundo ciclo deve funcionar sem copiar posições manualmente e sem resetar a cena do usuário. Ordem de objetos não define identidade.

Conclusão: três ciclos consecutivos editar/salvar/aplicar/reabrir funcionam; o conteúdo observado em duas sessões corresponde à fonte.

## M2.3 — Composição mínima utilizável

Permitir, no recorte suportado, mover/redimensionar caixas de colisão e mover/girar/escalar decorações do GLB de teste. Demonstrar cerca de 5–10 objetos simples, sem importar arte nova.

Incluir adição/duplicação e remoção explícitas desses objetos se viável com o formato e adaptador existentes, com IDs estáveis novos e pares de colisor/visual consistentes. Não permitir duas instâncias com mesmo ID. Não interpretar arquivo ausente/erro de leitura como intenção de apagar objetos. Diff deve deixar remoções evidentes e limitar seu alcance aos objetos administrados pelo fluxo.

Se adicionar/remover pelo Editor exigir plugin extenso ou reescrita, entregar o fluxo repetível de objetos existentes e registrar a lacuna concreta, sem construir outra ferramenta. Pode preparar novos objetos por comando estreito de autoria que atualize a fonte e regenere a cena; não fingir que isso equivale a duplicação visual já implementada.

Continuam fora do suporte: rotações arbitrárias de AABB, pais não contemplados, terreno/rampas, animação/skins, alterações de geometria e scripts do Editor. Recusar transformação não suportada; não mudar schema silenciosamente para aceitar tudo.

## Verificações e entrega

- Testes relevantes de geração a partir da fonte, preservação de IDs/campos, conversões, conflitos nos dois lados, patch atômico, no-op, repetição de ciclos e reversão.
- Se suportada composição nova, testar adição/duplicação/remoção e colisão após apply. Não excluir conteúdo fora do recorte.
- Reexecutar tipos/build e regressões afetadas. Validar duas sessões reais após a mudança. Não repetir benchmarks amplos por rotina.
- Acompanhar contagens/memória nos ciclos normais com escopo de métrica correto. Pendência de foco real do Windows permanece quando não houver teste específico; aprovação do Editor não resolve essa pendência por inferência.
- Documentar comandos reais de uso em uma folha curta. Separar instruções para o usuário e detalhes internos de transações/dados para agentes. Atualizar STATUS, DECISIONS e CONTENT_PIPELINE.
- Entregar relatório consolidado, limites reais e demonstração que o usuário consiga repetir. O agente executa correções rotineiras autonomamente; não pede aprovação a cada incremento.

## Encerramento e próxima revisão

Encerrar quando for possível editar a região repetidamente com o fluxo descrito e avaliar se a rotina ficou prática. Não ampliar para engine genérica ou sistema universal de sincronização. A produção artística e a introdução de personagem animado serão planejadas depois, usando a direção D aprovada; nenhuma dessas produções começa implicitamente aqui.

## Prompt de continuação

Continue no repositório existente e execute este plano M2. O usuário aprovou a usabilidade do Babylon.js Editor; adote-o como ferramenta de autoria visual e simplifique a integração existente. Preserve JSON como fonte única e proteções de conflito. Automatize preparação/reabertura e aplicação em ciclos, elimine sincronização manual de posições/unidades/sessões e generalize o recorte de objetos sem reescrever o jogo. Use somente a área técnica e assets mínimos. Não crie editor próprio, publique, contrate ou comece arte final/combate/contas. Atualize AGENTS/CTX para o escopo atual, rode verificações pertinentes e entregue um relatório consolidado com comandos reais e limitações.
