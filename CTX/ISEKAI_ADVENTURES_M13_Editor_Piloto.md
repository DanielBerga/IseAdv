# ISEKAI ADVENTURES — M1.3: piloto prático do Babylon.js Editor

28/10/2026. Plano para o agente implementador Codex. Download e instalação autorizados pelo usuário nesta conversa, em resposta ao pedido específico de piloto separado. A autorização não significa que o Editor já foi instalado ou aprovado como ferramenta definitiva.

## Autorização e limites

- É permitido baixar e instalar o Babylon.js Editor oficial para Windows e criar um projeto de teste separado do jogo. Essa é uma exceção específica à restrição anterior de instalar ferramenta pesada em AGENTS.md/CTX; atualizar a regra local preservando as demais.
- Não solicitar novamente a mesma autorização. Se houver ação interativa indispensável do Windows que o agente não consiga realizar, informar apenas o passo concreto necessário; não contornar proteções ou desativar segurança.
- Fonte oficial: https://editor.babylonjs.com/download. Conferir o release e o destino do download no momento da execução; não usar executável de terceiros. Registrar versão, origem, caminho e método de instalação. Preferir instalação por usuário quando oferecida.
- Sem compras, assinatura, publicação, alteração de firewall ou migração do runtime. Não substituir Vite pelo template Next.js do Editor, não importar scripts de cena para o servidor e não construir editor próprio.
- O projeto do Editor é um piloto isolado e derivado de dados conhecidos, não uma segunda fonte autoritativa. JSON permanece a fonte única do jogo. A avaliação visual do usuário decidirá a adoção posterior.

## Contexto do projeto

Repositório existente: C:/Users/vaniv/DAN/IseAdv. Ler AGENTS.md, CTX, docs/STATUS.md e docs/CONTENT_PIPELINE.md. Preservar alterações e servidores em execução; não reiniciar ou encerrar processos do usuário sem necessidade operacional identificada.

M1.1/M1.2 relatados e documentados como concluídos: região formato 1, validador, derivado compartilhado, hash de regras, duas instâncias GLB, materiais compartilhados, lifecycle/erro/retry, 22 testes e tipos/build. Não refazer essas partes.

Fonte: content/regions/technical.json. Derivado: content/generated/technical.json. A física usa plano XZ e AABBs sem rotação. O cliente tem objetos de decoração com posição XYZ, rotationY em radianos e escala positiva. Aparência do colisor deriva exclusivamente do colisor referenciado. GLB atual é mínimo e propositalmente restrito. Não ampliar o formato ou desativar validação para aceitar uma cena arbitrária do Editor.

Hardware: i5-1235U, Intel UHD, 8 GB de RAM compartilhados, Windows 11. O piloto avalia edição, não renderização de arte final.

## Demonstração mínima

1. Reutilizar a instalação do Editor se já existir. Caso contrário, baixar/instalar a distribuição oficial autorizada. Criar pasta de piloto separada, identificada e documentada; não mover o jogo para o projeto gerado pelo Editor. Instalar apenas dependências necessárias ao piloto, sem atualizar versões do jogo por conveniência.
2. Preservar uma cópia/hash da fonte JSON antes do piloto. Reproduzir apenas piso de referência, um bloco com colisão e uma instância do GLB já existente. Não criar cidade, personagem, textura ou conteúdo novo.
3. Mapear objetos por IDs estáveis explícitos (metadata ou associação documentada). Não usar posição na lista, nome temporário gerado pelo editor ou estrutura interna __root__ como identidade autoritativa.
4. No Editor real, mover o bloco no plano XZ e alterar uma dimensão horizontal. Manter altura/base conforme contrato e yaw/pitch/roll zero no colisor. Mover uma decoração e, se útil, alterar seu rotationY/escala suportados. Salvar e reabrir para confirmar persistência real da edição.
5. Inspecionar o arquivo salvo/exportado real antes de criar adaptador. Não implementar conversor especulativo com base apenas em documentação. Se câmera/gizmos/UI não puderem ser operados pelo agente disponível, pedir ao usuário somente as ações de interface necessárias e registrar o que não foi executado.
6. Extrair apenas as alterações desses IDs para uma proposta de patch do JSON, com dry-run/diff legível. Não converter nem carregar toda a cena. Para o bloco, derivar centro/dimensões canônicos compatíveis com base Y=0; seu visual continuará derivado do colisor. Para o GLB, editar o wrapper de transformação, preservando conversão de eixos do importador. Recusar parent, rotação ou escala incompatível em vez de aproximar silenciosamente.
7. Aplicar patch somente após validar a fonte completa e conferir que seu hash não mudou desde a preparação. Não sobrescrever edição concorrente de usuário/agentes. Preservar entradas, IDs, assets, limites e campos fora do recorte. No piloto não há criação/exclusão de objetos do jogo.
8. Reconstruir conteúdo e build, iniciar instâncias próprias se preciso e validar duas sessões: desenho e colisão do bloco alterados de forma consistente; decoração no lugar esperado; revisões antigas recusadas conforme comportamento existente. Nenhum mapa enviado pelo cliente vira autoridade.
9. Demonstrar nova exportação sem mudanças como operação idempotente e que uma alteração manual posterior no JSON é detectada como conflito por uma exportação baseada em fonte antiga. Não implementar sincronização bidirecional contínua; ao recomeçar edição visual, preparar novamente o piloto a partir da fonte atual ou instruir explicitamente o fluxo de reimportação.
10. Guardar antes/depois, diff, arquivo do piloto e evidências. Deixar claro qual conteúdo permanece no jogo ao concluir e como reverter apenas o patch de demonstração, sem apagar arquivos ou edições alheias.

## Se a integração não for simples

Parar a integração quando exigir reescrever o projeto, carregar cena/scripts arbitrários ou construir uma extensão grande apenas para mover um bloco. Entregar o experimento real e o impedimento concreto. Não persistir em tentativas indefinidas nem declarar conclusão se só abriu o aplicativo. A decisão de não adotar o Editor também é um resultado válido, desde que fundamentado.

## Testes e avaliação humana

- Rodar tipos/build e regressões pertinentes às alterações, incluindo compartilhamento de mapa/colisão, previsão/reconciliação e GLB.
- Para o adaptador, verificar conversão de transformações, mapeamento por ID, preservação de campos, rejeição de transformação não suportada, conflito de hash e exportação sem mudança.
- Usar o Editor com uma cena mínima no notebook: registrar tempo aproximado de abrir/salvar e usabilidade observada. Medir memória disponível quando possível com escopo e processo identificados; não prometer capacidade para mapas grandes.
- Não exigir simultaneamente Editor, navegador em duas sessões e demais ferramentas para decidir se o jogo cumpre seu alvo de hardware. Alternar ferramentas quando necessário.
- Oferecer ao usuário um roteiro curto: selecionar objeto, mover, salvar e observar a mudança no jogo. O agente comprova integração; o usuário decide se a ferramenta é confortável. Não presumir aprovação de UX.
- Manter foco real do Windows e acompanhamento de memória como pendências quando não resolvidos; não repetir ensaios amplos M0.6 por rotina.

## Entrega consolidada

Atualizar STATUS/DECISIONS/CONTENT_PIPELINE e produzir docs/EDITOR_PILOT.md com versão instalada, arquivos fonte/derivados, comandos de ida/volta, passos de UI, limitações, verificações executadas e proposta de adotar, adaptar ou rejeitar o Editor. Manter aplicação do jogo reproduzível sem exigir o Editor no computador dos jogadores.

Não pedir autorização entre passos rotineiros do escopo já aceito. Solicitar intervenção só para bloqueio real, passo de UI indispensável ou decisão material fora do piloto. Sem publicação, gasto ou produção artística.

## Prompt de continuação

Continue no repositório existente e execute este plano M1.3 prático. O usuário autorizou expressamente download/instalação do Babylon.js Editor oficial e o piloto separado; atualize a restrição anterior de AGENTS.md somente para esta exceção. Não recrie o projeto nem migre seu runtime para o template do Editor. Preserve JSON como fonte única: use IDs estáveis, uma proposta de patch validada com proteção de conflito e uma demonstração real de mover/salvar/reconstruir/verificar em duas sessões. Faça as verificações pertinentes e entregue um relatório consolidado e roteiro curto para minha avaliação da ferramenta. Se houver incompatibilidade que exija grande reescrita, documente-a e pare a integração. Não avance para arte final, combate, contas ou publicação.
