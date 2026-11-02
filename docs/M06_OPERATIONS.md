# M0.6 — reprodução local

Usar Node 24 e o lockfile existente. Tudo em `C:\Users\vaniv\DAN\IseAdv`, sem serviços externos. Conferir primeiro se há servidor do usuário nas portas; não encerrar outros processos Node para liberar portas. Os exemplos não contêm segredos.

## Uso normal

```powershell
Set-Location C:\Users\vaniv\DAN\IseAdv
npm.cmd ci # somente para instalar/restaurar dependências do lockfile
npm.cmd run dev
```

Abrir `http://127.0.0.1:5173` em duas janelas, entrar com apelidos diferentes e conferir sala igual/IDs distintos. Clique na cena, WASD, arraste para girar, scroll para zoom; a câmera acompanha preservando a órbita. Observar a outra cápsula e testar chat/saída/reconexão. Para encerrar ambos, Ctrl+C no terminal raiz e S se o lote perguntar. Para produção local: `npm.cmd run build`, depois `npm.cmd run start:server` e `npm.cmd run preview:client` em terminais separados; Ctrl+C em cada um.

## Laboratório de rede (opcional)

```powershell
# Build, fora da coleta de FPS
$env:VITE_NETWORK_TESTS='true'
npm.cmd run build
Remove-Item Env:VITE_NETWORK_TESTS

# Terminal 1, na raiz
npm.cmd run lab:m06

# Terminal 2, na raiz
npm.cmd exec --workspace @isekai/client -- vite preview --host 127.0.0.1 --port 5180 --strictPort
```

Abrir duas sessões em `http://127.0.0.1:5180`. Diagnóstico → Perfil para próxima entrada. O perfil só vale ao entrar; sair antes de trocá-lo. As duas sessões podem usar perfis distintos e ainda entrar na mesma sala. Campo Sala específica permite escolher a cópia do amigo.

| Porta do relay | RTT adicional configurado | Atraso base por sentido | Jitter por sentido |
| --- | --- | --- | --- |
| 3580 | 0 ms | 0 ms | 0 |
| 3581 | 50 ms | 25 ms | 0 |
| 3582 | 100 ms | 50 ms | 0 |
| 3583 | 150 ms | 75 ms | 0 |
| 3584 | 250 ms | 125 ms | 0 |
| 3585 | 150 ms | 75 ms | uniforme ±15 ms, seed 6006 |

Servidor compilado em 3588, coletor de relatórios em 3589. HTTP/handshake, comandos, estado, chat e ping/pong atravessam o relay; não se atrasa apenas o ping. Filas de bytes preservam ordem TCP e usam backpressure. Jitter é semeado, mas chunks e temporizadores do SO variam; os tempos observados não serão idênticos. **RTT adicional não é o RTT observado**: registrar overhead local. Sem perda/retransmissão/congestionamento TCP modelados. Não chamar essa simulação de teste de internet.

O botão Comparar resposta percorre seis perfis por cerca de 8 s cada e envia movimento real. Detecta primeira resposta a 0,02 unidade, mede trajetória visual, desvio do snapshot recebido e convergência após parar. Snapshot recebido é atrasado: previsão à frente dele durante movimento é esperada. Uma sequência por perfil não constitui distribuição estatística de resposta de entrada.

`Capturar controles M0.6` salva trace limitado, flags reais de foco/visibilidade, posições/câmera e conexão. Fazer teste de chat durante tecla mantida, giro/scroll durante movimento, reconexão e parada; comparar antes/depois e observador. Para perder foco da janela, manter W e alternar para outra janela real do sistema. O navegador integrado de automação pode manter foco em todas as abas: trocar apenas essas abas não comprova blur do Windows. Registrar essa limitação se a troca real não puder ser medida. Não substituir por eventos sintéticos e chamá-los de ação real.

## Gráficos prolongados

Usar build compilado, uma sessão observadora e outra em posição inicial, sem figuras locais extras. Escolher perfil antes de entrar. Registrar resolução real, renderer, alimentação, foco e processos concorrentes; não alterar plano de energia. O buffer é limitado a 1280×720, mas o aspecto pode resultar em tamanho menor.

Clique `Ensaio gráfico com movimento · 15 min`. Envia intenções reais em trajetória curva e orbita câmera acompanhando o jogador. Mantém snapshots por segundo e janelas de 30 s no início, meio e fim (0–30, 435–465 e 870–900 s). O coletor salva `graphics-soak.json` a cada 30 s e ao terminar. Esperar conclusão real; não encurtar o relógio para produzir relatório. O botão Parar preserva duração real e marca interrupção.

Não rodar build, suíte ou bots durante essa fase. Intervalos aceitos exigem documento visível/com foco; flags do navegador integrado não comprovam foco físico exclusivo do Windows. CPU render é o trecho da aplicação em torno de `scene.render`, não tempo de GPU. Heap é aproximação de JavaScript, não RSS/RAM total/GPU. Não inventar temperatura nem extrapolar resultado provisório para personagens finais.

## Protocolo separado: 30 SDKs por cinco minutos

Depois de terminar a fase gráfica, sair/fechar as duas sessões gráficas antes da carga. Manter laboratório ativo. O servidor está em processo distinto dos bots, mas ambos no mesmo notebook.

```powershell
$env:LOAD_SERVER_URL='http://127.0.0.1:3583'
$env:LOAD_DURATION_MS='300000'
$env:LOAD_COUNTS='30'
$env:LOAD_LABEL='protocol-30-five-minutes'
npm.cmd run test:load
Remove-Item Env:LOAD_SERVER_URL,Env:LOAD_DURATION_MS,Env:LOAD_COUNTS,Env:LOAD_LABEL
```

Movimento a cada 50 ms, ping/pong em múltiplas amostras, snapshots finais iguais, tentativa de 31º acesso rejeitada. JSON de progresso a cada 10 s e relatório final ao passar. Progresso sozinho não significa teste concluído. `server-process.json` vem do processo compilado via IPC e contém timestamps; filtrar a janela desta fase. RSS/heap do harness são dos SDKs; não somar nem rotular como memória isolada do servidor. Bots não medem FPS. Crescimento de snapshots com GC não prova vazamento por si só.

## Encerrar e voltar ao build normal

Saia das sessões; Ctrl+C no terminal da prévia e no laboratório. Alternativa do laboratório: `Invoke-WebRequest -Method Post http://127.0.0.1:3589/stop`. Isso não encerra a prévia 5180. Conferir portas próprias, sem matar todos os processos Node. Falha de bind no laboratório encerra os recursos que ele criou, preservando a porta já ocupada.

```powershell
# No terminal do build, sem VITE_NETWORK_TESTS=true persistente
npm.cmd run typecheck
npm.cmd test
npm.cmd run build
npm.cmd run package:local # opcional, ZIP local com hashes
```

Nenhuma etapa instala proxy, VPN, servidor pago ou publica. Rede externa/HTTPS/WSS e acesso restrito de convidados continuam exigindo uma validação posterior dentro do escopo autorizado.
