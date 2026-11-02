# Jardim do Eco — pronto para experimentar

30/10/2026. Há uma pequena aventura multiplayer local: explorar a praça e a trilha, descobrir o Eco, enfrentar uma sentinela e retornar ao farol. Arte, personagem e valores são protótipos originais experimentais. A área técnica e sua edição anterior foram preservadas.

## Abrir e encerrar

1. Nesta pasta, dê duplo clique em **Jogar Local.cmd**. Aguarde “Jogo pronto”.
2. Abra **http://127.0.0.1:5190** no Edge/Chrome. Também pode digitar **A** e Enter na janela do launcher para abrir no navegador padrão.
3. Escolha **Protótipo de aventura**, um apelido e **Entrar na região**. Clique na cena.
4. Para encerrar tudo, digite **Q** e Enter na janela do launcher. **P** para parar; **I** para iniciar; **R** para reiniciar. Reiniciar perde o progresso provisório.

Alternativa por botões: **Abrir Painel.cmd** → **Iniciar jogo** → **Abrir jogo**. **Parar jogo** encerra o jogo próprio; fechar o painel pede encerramento normal. A janela foi compilada e o supervisor testado; a inspeção visual da janela nativa continua pendente. Se houver porta ocupada, a instância existente é preservada: encerre-a na janela que a iniciou antes de abrir outra.

Em uma cópia nova, primeiro instale Node 24 e execute **npm.cmd ci** na raiz. Não é necessário instalar Editor para jogar. Endereço apenas local; mudança de Wi-Fi não exige trocar esse endereço.

## Experimentar

- **WASD** anda conforme a câmera; arrastar gira e a roda ajusta distância. A câmera acompanha o personagem.
- Siga a trilha até o **relicário turquesa**, ao nordeste. Perto dele, pressione **E**.
- Procure a **sentinela à esquerda**. Mire na direção dela com a câmera e use **F**. O Eco tem alcance e recarga; o servidor decide acerto e dano.
- A marca laranja anuncia onde o ataque cairá. Use **Espaço + direção** para sair e fique fora até o impacto. Dash não concede invulnerabilidade.
- Depois da vitória, volte ao **farol do átrio**, ao sudoeste, e pressione **E** perto dele. Contorne as colunas do arco ou atravesse seu vão; elas bloqueiam de verdade.
- Vida zerada retorna ao átrio sem perda permanente; o Eco fica desbloqueado, mas o desafio reinicia. Recarregar/sair/encerrar servidor não salva personagem. Reconexão curta da mesma sessão preserva o estado.

Para duas sessões: abra outra janela/aba no mesmo endereço, entre com outro apelido e confira mesma **Sala** e IDs diferentes. Se necessário, copie o ID para **Sala específica** antes de entrar. Cada visitante descobre e completa sua própria aventura. O chat não deve disparar E/F/Espaço; clique na cena para retomar controles. A opção **Área técnica preservada** abre a região de autoria anterior, sem o desafio.

## O que já foi comprovado

Tipos/build e **45 testes passaram**; supervisor testado incluindo porta ocupada, concorrência, reinício e fechamento. Duas sessões reais, progresso independente, ciclo completo em B e depois A, dano/retorno, chat e reconexão foram observados. Medição de dez minutos: **59,51 FPS**, p95 **18 ms**, buffer fixo **1280×720**, Intel UHD, dois visitantes. Isso descreve este recorte, sem garantir desempenho com arte final.

Experimente por 5–10 minutos e avalie orientação, câmera/dash, aparência e combate. Duração/diversão humanas ainda não foram aprovadas. [Revisão pendente](REVISAO_MANHA.md) · [Relatório e evidências](NIGHT_REPORT.md) · [Checkpoint e recuperação](NIGHT_CHECKPOINT.md).
