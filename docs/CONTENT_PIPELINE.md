# M2 — autoria visual aprovada

Fluxo atual: [WORLD_EDIT.md](WORLD_EDIT.md). `world:edit` gera/reabre a cena técnica a partir da fonte atual; `world:apply` valida, aplica e gera dados em uma operação. Sessões M1.3 abaixo são históricas. Composição mínima usa comandos estreitos, não duplicação visual integrada. JSON/servidor continuam autoritativos.

---

# Conteúdo M1 — área técnica

28/10/2026. Implementação estreita sobre Babylon.js/Colyseus existentes. Sem editor próprio, streaming, terreno, rampas, personagens finais ou arte nova. Cubos GLB são geometria de teste, sem validade artística.

## Fonte, derivado e autoridade

| Arquivo | Papel |
| --- | --- |
| `content/regions/technical.json` | **Única fonte editável da região** para usuário/agentes. Formato 1, IDs estáveis, limites/entradas/colisores e apresentação separados. |
| `apps/client/public/assets/*.glb` / `*.gltf` | Assets locais referenciados por ID/caminho. Vite copia para o build. Alterar arquivo/caminho não exige reescrever rede/movimento. |
| `content/generated/technical.json` | Derivado validado, ignorado pelo Git; contém conteúdo normalizado e SHA-256 das regras canônicas. Não editar. |
| `scripts/content-build.ts` | Valida fonte/arquivos e produz o derivado, usado **pelos dois runtimes**. |
| `packages/shared/src/content.ts` | Contrato/validação e projeção pura para `RegionDefinition`, preservando a função de movimento/colisão. |
| `apps/client/src/assets.ts` | Carga/instância/propriedade/descarte de assets da área, sem regras de jogo. |

O servidor deriva apenas `id/width/depth/spawns/obstacles`, verifica o hash do artefato e publica `regionRevision`. Não recebe mapa/edição como autoridade por mensagens ou opções do visitante. O cliente usa as mesmas regras para previsão e recusa sessão com revisão canônica diferente, com mensagem visível. O hash detecta mistura de builds; não é autenticação/assinatura de segurança. Dados vêm do projeto confiável, não do cliente conectado.

Luzes, cores e decoração ficam em `presentation`; não definem colisão. Um objeto `kind: collider` referencia o ID do colisor e **não aceita transformação independente**. Sua caixa visível usa exatamente x/z/dimensões canônicos e centro Y=altura/2. Assim, mover/alargar bloco no JSON altera colisão e desenho juntos. Objetos `kind: asset` são decoração sem colisão nesta etapa.

## Convenções

- Unidade: metro; Babylon em sistema canhoto, Y para cima, X para a direita e +Z como direção inicial para frente. Física somente no plano XZ, piso em Y=0.
- Colisores: caixas AABB com x/z no centro horizontal, `width/depth/height` positivos. Base no chão. Sem yaw, pitch, roll, parent ou escala separada. `rotationY` ou campo não suportado em colisor causa erro, em vez de colisão divergente.
- Asset: pivô no centro da base, posição XYZ, `rotationY` em radianos, escala XYZ estritamente positiva. Sem pitch/roll/parent configuráveis. Um `TransformNode` externo recebe esses dados; nós do importador glTF ficam abaixo dele, preservando a conversão do glTF destro para Babylon canhoto.
- Os cubos gerados têm 1×1×1 m ou 1×0,5×1 m, base Y=0. Teste transforma um ponto por escala/yaw/translação e verifica o resultado no Babylon real, além do ciclo de instâncias.
- IDs globais únicos na fonte: minúsculas, números/hífens, começando por letra (até 64 caracteres). IDs de entrada permanecem estáveis; ordem das 30 entradas continua controlando slots temporários.
- Versão reconhecida: `formatVersion: 1`. Esta área mantém 30 entradas para preservar o limite já testado. Regras novas exigem mudança explícita de formato/implementação; não inferir física genérica.

Exemplo de colisor da fonte atual:

```json
{ "id": "block-east", "x": 7.5, "z": 5.5, "width": 3, "depth": 2, "height": 3 }
```

Seu visual é `{ "id": "visual-east", "kind": "collider", "colliderId": "block-east" }`. Alterar esse visual não oferece uma segunda posição para a mesma colisão.

## Validação

`npm.cmd run content:build` recusa versão desconhecida, valor não finito, dimensões/escala não positivas, IDs duplicados, referências inexistentes, entradas fora da área/dentro de colisores, colisores fora da área ou sem representação e campos/transformações não suportados. Erros indicam arquivo, índice/ID do objeto quando disponível e campo.

Caminhos devem ser relativos a `apps/client/public`, no formato `assets/nome.glb` ou `.gltf`, sem URL, traversal ou espaços. O arquivo precisa existir. O compilador verifica cabeçalho GLB 2/JSON glTF 2 e recursos auxiliares locais (ou data URI), recusando referências remotas. Este recorte aceita geometria/material sem extensões glTF, câmeras, animação ou skin; assim não depende de decoders externos por CDN. Não presume que qualquer GLB exportado de qualquer ferramenta já serve.

O runtime também recusa câmeras/luzes/animação/ações do container em vez de adotá-las como configuração do jogo. Não carrega `.babylon` integral, script de editor ou cena arbitrária. Arquivo removido/corrompido após build apresenta erro e botão de tentar novamente; a sala continua ativa.

## Editar, reconstruir e testar

Na raiz, Windows/PowerShell:

```powershell
Set-Location C:\Users\vaniv\DAN\IseAdv
# Editar content/regions/technical.json e/ou um asset local
npm.cmd run content:build
npm.cmd run typecheck
npm.cmd test
npm.cmd run build
```

`dev`, `typecheck`, `test`, `build` e `test:load` já executam a compilação/validação de conteúdo nos scripts raiz. Para desenvolvimento separado, executar `content:build` antes de iniciar os dois workspaces. Um clone limpo não precisa de artefato gerado versionado.

```powershell
npm.cmd run dev
```

Abrir `http://127.0.0.1:5173` em duas sessões. Encerrar com Ctrl+C no terminal raiz (S se perguntar). Após editar regras, **reiniciar o processo raiz e recarregar ambas as páginas**. Não é live editing multiplayer: o servidor lê o derivado na inicialização; o cliente empacota/importa esse derivado. Um dev antigo pode continuar com regras antigas e será recusado pelo cliente novo até reiniciar. Não matar outros processos indiscriminadamente.

Build compilado: servidor `npm.cmd run start:server`, cliente `npm.cmd run preview:client`, em terminais separados. Ctrl+C em ambos. Para portas isoladas usadas na validação:

```powershell
# Build
$env:VITE_SERVER_URL='http://127.0.0.1:2581'
npm.cmd run build
Remove-Item Env:VITE_SERVER_URL
# Terminal servidor
$env:PORT='2581'
$env:ALLOWED_ORIGINS='http://127.0.0.1:5181'
node apps/server/dist/index.js
# Terminal cliente
npm.cmd exec --workspace @isekai/client -- vite preview --host 127.0.0.1 --port 5181 --strictPort
```

Não iniciar segunda instância numa porta ocupada. Variáveis valem só no terminal correspondente; os exemplos não contêm segredos e não publicam externamente.

## Demonstração executada

1. Formato novo com dimensões/posições originais e cubo dourado importado duas vezes. Duas sessões reais, uma carga de container por caminho.
2. Alterou-se **somente dados**: bloco direito de `(8,6), largura 2` para `(7,5;5,5), largura 3`; asset `test-marker` passou de `assets/test-marker.glb` para `assets/test-marker-flat.glb` (cubo baixo ciano, também trivial).
3. Reconstrução/reinício e duas sessões: nova revisão, novo desenho e colisão. Personagem observado em x=7,50 / z=4,00 ao pressionar o bloco novo. Teste SDK compara todos os snapshots e a borda derivada; opções de mapa enviadas no join são ignoradas.
4. Cliente antigo recusado por revisão diferente; recarregar recuperou acesso.
5. GLB do **build de teste** temporariamente indisponível: mensagem de erro, sala conectada; restaurar e tentar novamente recuperou duas instâncias. O arquivo original da fonte não foi removido.

Reproduzir substituição: colocar outro asset geométrico compatível em `public/assets`, mudar apenas `assets[].path`, reconstruir/recarregar. O ID usado pelos objetos pode permanecer igual. Não alterar o carregador para cada objeto.

## Origem dos assets mínimos

Gerados localmente por `scripts/create-test-glb.mjs`: 24 vértices, 12 triângulos, material PBR simples, sem textura, animação, download ou arte de terceiros. Variante `--flat` muda altura/cor para demonstrar substituição. Não representam direção D, personagem ou ambiente final.

```powershell
npm.cmd run asset:test # cria o cubo padrão somente se o arquivo não existe
node scripts/create-test-glb.mjs --flat
```

Não rodam automaticamente em cada build, para não sobrescrever um asset substituído pelo usuário. `--force` é a opção explícita para regenerar/substituir os arquivos de teste.

## Propriedade, cache e descarte

- `RegionAssets` mantém uma promessa/container por **caminho**, compartilhada inclusive por requisições simultâneas. Duas instâncias usam o mesmo material (`cloneMaterials=false`) e geometria quando suportado.
- Cada instância possui raízes/clones e seu wrapper de transformação. Remover uma chama `InstantiatedEntries.dispose` e descarta seu wrapper; não força descarte de material compartilhado ainda usado pela outra.
- Última referência: descarta o container e seus recursos exclusivos, remove a entrada/promessa do cache. Não há cache residente de containers com zero usos. Nova carga posterior faz nova chamada ao loader; bytes ainda podem vir do cache HTTP do navegador. `loadRequests` conta chamadas ao loader, não transferências de rede efetivas.
- Uma textura BRDF padrão de PBR é criada preguiçosamente e pertence à **cena**, não exclusivamente ao GLB. Ela e seu observador permanecem estáveis entre ciclos e são liberados ao descartar a cena. Não destruir esse recurso global ao remover um objeto.
- Remoção de observadores do Babylon é agendada; medições aguardam o ciclo seguinte/frames antes de comparar contagens. Contagem imediata de itens marcados para remoção não significa callback ativo vazando.
- Falhas liberam reservas/promessas; tentar novamente não reutiliza promessa rejeitada. Descarte durante carga é coberto por teste e não cria instância tardia. Encerrar a cena descarta leases e pool.

Diagnóstico → Conteúdo de teste: carregar, remover primeiro, liberar, dez ciclos. Esses botões verificam lifecycle; **não editam mapa**. Medem meshes/materiais/texturas/geometrias/TransformNodes e observables explícitos, não todos os listeners do navegador. A sala/cápsulas/câmera continuam ativas. Os ciclos restauram os objetos ao terminar.

Contagens de referência na cena com dois visitantes, após liberar assets: **6 meshes, 12 materiais, 1 textura BRDF, 6 geometrias, 0 TransformNodes**. Com duas instâncias: **10 meshes, 13 materiais, 1 textura, 7 geometrias, 2 TransformNodes**. Pool passa 1 container/2 usos → 1/1 ao remover uma → 0/0 no último. Dez ciclos voltaram à referência, incluindo observables. JSONs em `docs/metrics/m1/`; heap é só aproximação JS, não RSS/GPU, e sua oscilação por GC não prova vazamento. Não se exigiu queda imediata de RSS.

## Piloto prático M1.3 — situação atual

**Ida/volta real concluída:** Editor 5.5.2, projeto Vanilla/npm separado; bloco/GLB editados, salvos e reabertos. Usuário realizou abertura/arrastar não disponíveis à automação. Saída real inspecionada antes do adaptador. Nomes atribuídos explicitamente mapeiam só block-east e marker-a; unidades do piloto/100, yaw de quaternion/radianos, conversão glTF preservada. Sem carregar cena, materiais/scripts ou mudar o runtime.

JSON continua fonte única. Comandos editor:preview/editor:apply propõem e aplicam somente o recorte com validação/hash; repetição é no-op. editor:prepare cria sessão explícita da fonte atual, sem sobrescrever anteriores; reimportação/manual exige reproduzir o JSON primeiro. editor:revert-preview/editor:revert protegem a reversão por hash. Nova sessão avaliacao-01 já preparada; dados originais/snapshots/diff preservados. Roteiro e limites em [EDITOR_PILOT.md](EDITOR_PILOT.md).

Bloco direito agora centro (7;5), largura 3,5; decoração (-3;0;-3), yaw π/6. Duas sessões reais confirmaram desenho/colisão/presença; cliente antigo recusado. Tipos/build e 26 testes passaram. Proposta: adaptar Editor ao fluxo estreito; adoção definitiva aguarda conforto humano. Medições pontuais de memória/save não validam mapas maiores nem substituem acompanhamento. Avaliação documental a seguir é histórica.


## Histórico — avaliação do Babylon.js Editor

**Não houve ida/volta prática no Editor.** Não foi localizada instalação utilizável nos diretórios/processos/registros comuns consultados; essa busca não é inventário exaustivo. Não foi instalado o aplicativo Electron, CLI ou template extra. Não se abriu editor junto do jogo para inferir o requisito do notebook.

Documentação oficial consultada em 28/10 confirma gizmos e importação GLB/glTF. O projeto editável usa `.bjseditor` e assets `.scene`; o empacotamento gera cenas `.babylon`, assets e scripts em `public/scene`. Esse fluxo não produz automaticamente nosso JSON e pode incluir configurações/scripts que o runtime não deve adotar. Fontes: [composição](https://editor.babylonjs.com/documentation/basics/composing-scene), [projeto](https://editor.babylonjs.com/documentation/basics/creating-project), [CLI/exportação](https://editor.babylonjs.com/documentation/deploying/babylonjs-editor-cli), [estrutura oficial do projeto](https://github.com/BabylonJS/Editor/blob/master/CLAUDE.md).

**Decisão atual: não importar uma cena inteira do Editor nem substituir esta aplicação pelo template dele.** O JSON validado permanece a fonte editável de região; GLB é fonte de modelo. Não há duas versões concorrentes do mapa e nada será perdido por um export não integrado. O modelo de objetos do Editor é viável em princípio, mas o salvamento/mapeamento concreto e o custo no notebook ainda precisam de uma amostra real antes de produzir adaptador. Não foi entregue um adaptador especulativo sem arquivo de saída confirmado.

Recomendação para escolha humana: manter o fluxo JSON/agentes já validado e, se desejada a edição visual de mapas, autorizar um **piloto isolado** do Babylon.js Editor (instalação desktop + dependências próprias em pasta separada). Operação única: importar o cubo, mover um objeto, salvar, obter `.scene`/saída real, mapear por ID estável. Então avaliar um adaptador de **transformações selecionadas**, com whitelist: posição/yaw/escala da decoração; posição/dimensões AABB sem rotação dos colisores. Ignorar/rejeitar câmeras, luzes extras e scripts, nunca substituir rede/simulação. Antes de adotá-lo, decidir uma direção única: arquivo de autoria visual como fonte e JSON derivado, ou JSON como fonte e export apenas visual. Alterações manuais/agentes devem ocorrer na mesma fonte escolhida, com diff antes de exportar.

Alternativa estreita já utilizável: JSON validado para posicionamento e substituição de GLB produzido por ferramenta externa escolhida posteriormente. Ela prepara conteúdo e mantém edição manual/por agentes, mas **ainda não oferece composição visual de mapas**. Não foi construído um editor próprio para preencher essa lacuna.

## Verificações e pendências preservadas

Tipos/build e regressões de movimento, previsão/reconciliação, colisão, chat e reconexão executados. GLB real carregado em NullEngine e no browser compilado; duas sessões, transformação, compartilhamento, sobrevivência da segunda instância, dez ciclos, descarte da cena/BRDF, falha/retry e cancelamento em carga cobertos. Não foi repetido benchmark de 15 min/30 SDKs por rotina.

Teste humano pendente oferecido: manter W, retirar foco real com Alt+Tab sem soltar, soltar fora e voltar; precisa parar e não retomar sozinho. Sem resposta/execução humana verificável, manter não comprovado. Os resultados de M0.6 e a pendência de acompanhar RSS continuam históricos, sem prometer estabilidade definitiva, internet validada ou desempenho com assets finais.

Referência de ownership/API: [AssetContainer](https://doc.babylonjs.com/features/featuresDeepDive/importers/assetContainers). Assinaturas conferidas também nos tipos/código instalados de Babylon.js **9.32.0**, com `@babylonjs/loaders` fixado na mesma versão e lockfile atualizado.
