# ISEKAI ADVENTURES — M0.6: rede e estabilidade local

27/10/2026. Plano de continuação; testes abaixo ainda não executados.

## Diagnóstico

O relatório recebido sustenta avanço do protótipo local. M0.5 continua preparado, sem validação externa. Uma inspeção limitada confirmou movimento enviado via room.send, passo de 50 ms no servidor e suavização da posição recebida em scene.ts. Não houve auditoria completa ou repetição de toda a suíte pelo assistente de planejamento.

As amostras próximas de 60 FPS são favoráveis ao cenário provisório medido. Não comprovam personagens finais, rede externa ou estabilidade prolongada. Memória de heap JavaScript não representa RAM total do jogo ou consumo da GPU.

## Objetivo

Verificar resposta dos controles sob latência e estabilidade prolongada antes de ativar acesso externo. Preservar servidor autoritativo e geometria provisória. Implementação por Codex, sem necessidade de repasse de cada subetapa ao assistente de planejamento.

## Tarefas

1. Ler AGENTS.md, CTX e STATUS no repositório existente. Preservar alterações e instâncias de servidores do usuário. Não instalar Tailscale/Caddy, publicar, contratar ou alterar firewall/configuração global da rede.
2. Criar instrumento local de atraso bidirecional, isolado e desativado por padrão, que exercite entradas, patches/estado e ping/pong. Pode ser relay WebSocket em loopback ou ferramenta de teste equivalente. Atrasar só ping ou só movimento não representa atraso completo de rede.
3. Comparar baseline e alvos de RTT total de 50, 100, 150 e 250 ms, medindo RTT observado. Diferenciar atraso por sentido do RTT total e do atraso existente. Rotular sempre como simulação local, não internet.
4. Acrescentar variação temporal controlada e semente reproduzível. Preservar ordenação TCP/WebSocket. Não chamar descarte arbitrário de mensagens da aplicação de simulação fiel de perda de pacotes TCP. Explicar limites do mecanismo de simulação.
5. Exercitar início/parada, diagonal, mudanças de direção, colisões e pressão contra obstáculos, giro de câmera em movimento, foco no chat, perda de foco com tecla pressionada e reconexão. Conferir posição canônica, parada e ausência de duplicação.
6. Medir resposta visual à entrada e comportamento ao parar, desvios entre posição apresentada e canônica e convergência após parar. Documentar método e amostras. Divergência transitória com previsão não é automaticamente um erro; investigar divergência persistente.
7. Se houver atraso perceptível inadequado ou instabilidade, aplicar a menor correção apropriada. Previsão local/reconciliação podem ser necessárias, mas não implementá-las apenas por checklist. Quando adotadas, usar lógica compartilhada de movimento/colisão, passo delimitado, confirmação dos comandos e replay correto; preservar autoridade e limites do servidor. Repetir comparação antes/depois e testes de sequência, entradas inválidas, timeout, colisão e reconexão.
8. Oferecer ao usuário um teste curto de câmera corrigida e controles sob 100–150 ms de RTT. Não presumir aprovação subjetiva. Não bloquear tarefas independentes nem exigir relatórios intermediários ao assistente de planejamento.
9. Fazer teste gráfico com movimento por 15–20 minutos no notebook de referência, coletando janelas no início, meio e fim. Registrar resolução real, renderer, foco da aba, alimentação e processos concorrentes. Não executar build ou carga de bots durante a coleta gráfica. Não alterar plano de energia ou inventar temperatura sem medição.
10. Fazer ensaio separado de 30 SDKs em movimento por pelo menos 5 minutos, observando RTT, desconexões e convergência. Medir servidor separadamente do harness quando possível. Bots não comprovam FPS de 30 personagens renderizados.
11. Registrar memória disponível com escopo correto. Heap JavaScript, RSS do servidor e consumo do harness são métricas diferentes. Investigar crescimento persistente/degradação; variação de snapshots por GC não comprova vazamento. Não bloquear trabalho por métrica indisponível; registrar a pendência.
12. Rodar tipos, build e testes relevantes; validar duas sessões reais no navegador quando disponível. Guardar evidências e JSONs, comandos de reprodução e decisões em docs/STATUS.md e docs/DECISIONS.md.

## Critérios de conclusão

- Simulação alcança tráfego real nos dois sentidos e parâmetros/limitações são explícitos.
- Movimento, colisão, foco e reconexão permanecem corretos; nenhuma aceleração indevida, sessão duplicada ou movimento preso.
- Resposta visual sob atraso avaliada, com comparação antes/depois se houver mudança.
- Teste prolongado e carga de protocolo registrados com resultados reais ou bloqueios honestos.
- Não declarar rede externa validada nem estabelecer metas de jogabilidade silenciosamente. Manter a meta experimental de 60 FPS sem tratá-la como garantia.
- Corrigir falhas rotineiras autonomamente e entregar um único relatório consolidado. Parar para decisão apenas diante de bloqueio real, mudança de escopo, gasto ou publicação.

## Prompt de continuação

Continue no repositório existente e execute este plano M0.6. Preserve o trabalho atual e siga AGENTS.md/CTX/STATUS. Primeiro avalie movimentação e reconexão com atraso bidirecional do tráfego real do jogo; adicione previsão/reconciliação apenas se os resultados justificarem. Execute teste gráfico prolongado no notebook e carga de protocolo separadamente. Ofereça teste curto dos controles ao usuário sem bloquear tarefas independentes. Não publique, contrate, altere firewall ou inicie combate, arte final, contas permanentes e outros sistemas do RPG. Entregue relatório consolidado com métricas, testes, limitações e reprodução.
