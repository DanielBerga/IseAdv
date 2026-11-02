# Revisão para a próxima sessão

30/10/2026. Versão funcional entregue com as limitações abaixo. Não há aprovação artística ou balanceamento presumidos. As decisões permanentes e os limites de gasto/publicação/segurança foram preservados.

| Item | Decisão ou teste necessário | Recomendação | Onde verificar | Impacto de adiar |
| --- | --- | --- | --- | --- |
| Painel nativo | Inspeção visual e clique dos botões; controle do aplicativo não foi autorizado pela ferramenta na ausência | Usar Jogar Local.cmd enquanto avalia a janela; supervisor e compilação já verificados | Abrir Painel.cmd | Interface nativa sem validação visual; alternativa funciona |
| Arte e personagem | Comparar protótipo original com referência D fornecida e inspecionada | Tratar como blockout estilizado; decidir proporções/silhueta antes de refinar | Praça, trilha, relicário; ASSETS_NIGHT.md e screenshots | Não bloqueia gameplay; não é arte final |
| Poder, dash e desafio | Sensação de controle e valores temporários | Avaliar recarga, leitura da marca e esquiva espacial antes de ajustar | E/F/Espaço; content/regions/adventure.json → prototype.tuning | Balanceamento permanece experimental |
| Orientação e ritmo | Jogar livremente por 5–10 min | Avaliar se trilha, arco e retorno são claros; A e B concluíram ciclos em ensaios distintos | Jardim do Eco; night-resume-completed-a.png | Duração/diversão ainda não comprovadas por teste humano |
| Foco físico Windows | Segurar W, Alt+Tab, soltar fora e voltar | Personagem deve parar e permanecer parado; clique para retomar | Jogo em primeiro plano do Windows | Eventos/estado do documento não provam esse teste físico |
| Memória | Monitorar RAM total/GPU em futuro conteúdo mais pesado | Heap e contagens analisados; não repetir ensaio amplo sem motivo novo | metrics/night/memory-analysis.json | Escopo atual não cobre RSS/GPU nem ausência definitiva de vazamento |
| Edição da aventura | Definir próximo incremento do adaptador visual | Painel edita região técnica por world:*; aventura ainda por JSON e script de fontes | WORLD_EDIT.md; ASSETS_NIGHT.md | GLBs e interações novos ainda não editáveis pelo fluxo M2 |
| Operação em cópia limpa | Teste humano de duplo clique em outra pasta | ZIP de fontes tem manifesto; npm.cmd ci recompõe dependências | NIGHT_CHECKPOINT.md | Não foi feito npm ci/restauração em uma segunda pasta limpa |

Sem bug bloqueante conhecido na conclusão do ciclo. Vídeo não produzido; evidências são screenshots e estados reais. Permissão nativa indisponível e instabilidade/tempo limite da ferramenta de navegador foram limitações da automação, não foram contornadas. Próximo incremento recomendado: sua avaliação do recorte e da operação; depois, melhorar orientação e ampliar autoria da aventura de modo limitado.
