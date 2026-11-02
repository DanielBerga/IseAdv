# Checkpoints e recuperação — 30/10/2026

Pacote de entrega: **artifacts/checkpoints/night-2026-10-30-final.zip**. Recibo com SHA256/contagem em .zip.json; resultado de conferência integral em .zip.verified.json. O manifesto SHA256SUMS.txt fica dentro do ZIP. Checkpoints anteriores preservados: night-2026-10-30-before.zip (630arquivos) e night-2026-10-30-paused-1300z.zip (685arquivos). A pausa foi encerrada por CONTINUAR; não restaurar o estado antigo por engano.

O pacote final contém fontes/dados/GLBs/fontes paramétricas/lock/docs/evidências e os launchers **Jogar Local.cmd** e **Abrir Painel.cmd**. Exclui .env de execução, dependências, builds, caches, .git e artifacts. Não substitui backups pessoais de arquivos ignorados. Logs essenciais foram copiados para docs/metrics/night como evidência textual.

Preferência: continuar nesta pasta, preservando alterações novas. Para recuperar, extraia o ZIP numa **pasta vazia**, nunca sobre projeto editado. Com Node24/npm instalados, abra terminal na raiz e rode **npm.cmd ci**. Depois dê duplo clique em **Jogar Local.cmd** e aguarde pronto; abra **http://127.0.0.1:5190**. **Q+Enter** encerra; servidor em2577, cliente5190, ambos somente loopback. Não exige Internet durante o jogo local após dependências instaladas.

**Abrir Painel.cmd** compila janela com csc do .NET Framework já instalado no Windows. GUI ainda sem inspeção; se não abrir, Jogar Local.cmd é alternativa já iniciada/encerrada em teste. Para autoria técnica, usar o Editor existente e WORLD_EDIT.md, sem sobrescrever edições não aplicadas. A aventura não tem adaptador visual M2.

Para conferir ZIP local: **node scripts/verify-checkpoint.mjs artifacts/checkpoints/night-2026-10-30-final.zip**. O verificador compara hash do ZIP e cada arquivo do manifesto sem extrair. Nova cópia limpa/npmci não foi testada nesta entrega; verificação de hashes não equivale a esse teste.

Estado das sessões é temporário e foi perdido no encerramento. Evidências e métricas permanecem nos documentos. Sem commit/push com identidade inventada. [Relatório](NIGHT_REPORT.md) · [Revisão](REVISAO_MANHA.md).
