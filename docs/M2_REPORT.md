# M2 — relatório consolidado

29/10/2026. M2.1, M2.2 e M2.3 entregues no recorte técnico. Encerrar aqui para avaliar a praticidade da rotina. A aprovação humana do Babylon.js Editor foi incorporada ao AGENTS/CTX; não autoriza iniciar arte final, personagem animado ou novos sistemas do RPG.

O fluxo atual é **abrir → editar e salvar → aplicar**. O comando prepara a região do JSON atual, mapeia os IDs e converte unidades automaticamente. A aplicação valida o documento completo e os assets, mostra o diff, protege conflitos, escreve a fonte e gera os dados. A cena aceita vira a próxima baseline, sem resetar o trabalho ou exigir nomes de sessão. Dry-run, histórico e reversão continuam disponíveis. O runtime não importa a cena inteira nem scripts do Editor; servidor e cliente mantêm a autoridade e revisão compartilhadas.

## Usar e encerrar

Na raiz do projeto, com todas as janelas do Editor fechadas (inclusive Dashboard):

```powershell
Set-Location C:\Users\vaniv\DAN\IseAdv
npm.cmd run world:edit
```

Editar o pai `isekai:ID`, salvar com Ctrl+S e esperar terminar. Então:

```powershell
npm.cmd run world:apply
```

Para ver no jogo, no terminal do dev existente: **Ctrl+C**, depois:

```powershell
npm.cmd run dev
```

Abrir `http://127.0.0.1:5173` em duas janelas. Entrar na primeira e copiar o ID da sala para “Sala específica” da segunda; usar apelidos diferentes. Conferir dois personagens, mover contra uma caixa e sair da segunda para observar a saída na primeira. Ctrl+C no terminal raiz encerra cliente e servidor desse terminal. Não iniciar outra instância nas mesmas portas ocupadas.

Pode manter o Editor aberto para editar/salvar/aplicar várias vezes. Fechar é necessário apenas para preparar/regenerar/reabrir ou compor objetos por comando. `world:preview` inspeciona sem aplicar; `world:status` mostra divergências; `world:undo -- --dry-run` e `world:undo` revertem a última transação por hash. O [guia curto](WORLD_EDIT.md) contém composição, resolução de conflitos e caminho opcional do executável. Uma cópia nova precisa de `npm.cmd ci` uma vez; a autoria importa os fontes do contrato e dispensa build prévio de `dist`.

## Demonstração executada

O Editor foi fechado, um campo da fonte alterado manualmente (bloco X=6,75) e a preparação mostrou **Position X=675** na interface, sem cópia manual. Adição, duplicação e remoção foram executadas pelos comandos de autoria, incluindo dry-run da remoção. A área ficou com **8 objetos: 4 caixas e 4 decorações do GLB já existente**, além do piso de referência. IDs novos estáveis: `box-2921410f`, `copy-a490a544`, `marker-2b5ddd16`, `copy-a210e6a9`. O objeto temporário removido não permanece na fonte.

| Ciclo real | Edição na interface | Resultado no JSON e depois de reabrir | Trecho interno de apply |
| --- | --- | --- | --- |
| 1 | Bloco Position X: 675 → 650 | x: 6,75 → 6,5 | 408,85 ms |
| 2 | Bloco Scale Y: 3 → 3,25 | height: 3 → 3,25; base Y=0 | 490,77 ms |
| 3 | marker-b X: 150 → 175; Yaw: 45° → 60°; Scale X: 70 → 80 | x=1,75; yaw≈1,04719755; scale.x=0,8 | 366,93 ms |

Cada aplicação foi repetida como no-op. Os três resultados foram conferidos após fechar/reabrir, incluindo preservação de escala, posição e rotação. [Cena reaberta](evidence/m2-reopened-final.png). A validação padrão continua recusando alterações dos filhos, parent, geometria, material ou scripts; o primeiro salvamento revelou campos canônicos adicionais e o gerador foi corrigido, com regressão real congelada.

`marker-a` da avaliação humana anterior continua em **(40,30127;0;-28)**, fora do piso, como já aplicado antes do M2. Não foi movido silenciosamente para facilitar a demonstração. A cena original `example.scene` é idêntica ao snapshot confirmado M1.3, com hash de árvore **014415f54609e31d525df2884c789c1c23ea398cea8e0546191b27c45d96fc40**. A fonte de entrada do M2 também foi preservada em `pilots/world-edit/evidence/source-before-m2.json`.

Fonte final SHA-256 **4ab52b03a4c06d215ed2800debb49d00bbca71baaa30b36286c9a698daa0ad55**. Revisão de regras **e60303c793b85da8089d8d1d61690ee0f33cb173cd7472762396718dbc5ab6c4**. Recibos/diffs e snapshots estão em `pilots/world-edit/transactions/`; cópias antes de regenerar em `archives/`. A reversão real e conflitos após edição posterior foram comprovados em cópias temporárias; a reversão da última transação em uso foi conferida por dry-run e o resultado foi mantido.

## Verificações

- Typecheck completo e dos scripts aprovado; build de produção aprovado. Lockfile e versões do runtime preservados, sem novas dependências do jogo. Aviso de chunk principal permanece: aproximadamente 1.588,53 kB / 386,69 kB gzip; não foi ocultado.
- **37/37 testes finais aprovados, 15,36 s**, incluindo geração por fonte, todos os IDs, independência da ordem, conversões, campos preservados, início sem dist, conflitos nos dois lados e durante validação, escrita protegida, no-op, três ciclos em arquivos, reversão, adição/duplicação/remoção de pares, colisão e rejeição de arquivos/GLBs ausentes ou alterados. Regressões de rede, movimento, previsão, chat, reconexão e lifecycle também passaram. Contagem/duração finais em [report.json](metrics/m2/report.json); logs em `artifacts/m2/`.
- Duas sessões **compiladas** em 2583/5183: sala **H4378McK0**, sessões **sntLtHFh3** e **J0RoeKf8b**. Dois personagens reais, quatro GLBs carregados em cada cliente e mesma revisão. O hash do bundle servido corresponde exatamente ao arquivo do build, incluindo IDs novos. [Cliente A](evidence/m2-two-sessions-a.png), [cliente B](evidence/m2-two-sessions-b.png), [conferência do build](metrics/m2/served-build.json).
- WASD contra a caixa nova de 1×1 em (-10;-8): servidor parou em **(-10;-7)** e manteve a posição sob mais **700 ms** de pressão. Borda derivada ao norte: -7,12, com discretização de passos. [Colisão observada](evidence/m2-new-box-collision.png). Saída de B observada em A, sem personagem duplicado.
- Dez ciclos de carga/descarte com quatro GLBs retornaram às contagens de referência, sem falhas. Detalhes em [browser-lifecycle.json](metrics/m2/browser-lifecycle.json). Não foi executado outro benchmark amplo de FPS ou ensaio prolongado.

## Medições e escopo

Os tempos da tabela medem o trecho interno do comando, incluindo validação/arquivamento/aplicação. **Excluem bootstrap/imports do Node, abertura do Editor, salvamento humano e build do jogo.** RSS do processo curto de apply ficou aproximadamente 86–87 MiB; não representa o Editor ou orçamento total do jogo.

| Amostra durante autoria | Processos do Editor | Working sets somados | Private bytes somados |
| --- | --- | --- | --- |
| Ciclo 1 | 5 | 1323,97 MiB | 1487,31 MiB |
| Ciclo 2 | 6 | 1314,98 MiB | 1392,17 MiB |
| Ciclo 3 | 5 | 1292,25 MiB | 1299,20 MiB |

Working sets podem compartilhar páginas. Private bytes não são RAM residente nem memória GPU. Amostras de processos diferentes/reaberturas não constituem curva de retenção ou prova de ausência de vazamento. O Editor foi encerrado antes de testar o jogo; essas amostras não medem o requisito de jogar com todas as ferramentas abertas em 8 GB.

Browser, com dois visitantes: **1 container / 4 instâncias / 4 referências**, zero falhas. Recursos carregados: **16 meshes, 13 materiais, 1 textura, 9 geometrias, 4 TransformNodes**. Após liberar: **8/12/1/8/0**, com observadores estáveis nos dez ciclos. Heap JS observado nos ciclos: **18.689.151–34.580.181 bytes**, sujeito a GC; não é RSS/GPU ou limite de RAM. Não se promete 60 FPS com base nesse ensaio curto.

## Limites e pendências

Composição nova usa comandos estreitos; **Add/Duplicate/Delete visual do Editor ainda não está integrado**. Exclusão por arquivo ausente é recusada. Só caixas AABB no chão e GLB ciano conhecido, com posição/escala e yaw da decoração; sem pitch/roll, parents novos, geometria, terreno, scripts ou assets novos. Piso/luz/materiais do Editor servem de referência e não são controles importados. O fluxo preserva o runtime existente.

O dev requer reinício manual explícito. A ferramenta não encerra processos preexistentes nem oferece edição multiplayer ao vivo. Ensaio próprio 2583/5183 foi encerrado normalmente (IPC do filho), suas abas foram fechadas e o Editor ficou fechado. As portas preexistentes 2567/5173 continuaram ativas; o filho do dev mudou de PID durante as verificações, sem comando de encerramento dirigido a ele. Registro em [runtime-final.json](metrics/m2/runtime-final.json).

O atualizador próprio do Editor passou de **5.5.2 para 5.5.3** durante as reaberturas; interface e salvamentos foram testados nas versões observadas e a assinatura Cesharpe foi conferida como válida. O site público ainda indicava 5.5.2 na consulta. Uma abertura encontrou o executável temporariamente indisponível; repetir após encerramento completo funcionou, com cena preservada. Não houve instalação comandada de novo template/dependências pelo fluxo de autoria.

Continuam pendentes o teste específico de foco real do Windows (W → Alt+Tab → soltar fora → voltar) e acompanhamento prolongado de memória. O ZIP M1.3 permanece histórico, sem atualização implícita para M2. A próxima revisão é a avaliação humana desta rotina; arte final e personagem animado precisam de planejamento próprio.

Documentação oficial consultada: [composição e importação](https://editor.babylonjs.com/documentation/basics/composing-scene), [projeto e abertura](https://editor.babylonjs.com/documentation/basics/creating-project), [download](https://editor.babylonjs.com/download). O formato efetivo foi confrontado com arquivos reais, código instalado e salvamentos observados; a documentação não foi tomada como prova de um formato não testado.
