# Operação local e preparação M0.5

Nenhuma instalação de proxy/VPN, conta de serviço, publicação, alteração de firewall ou contratação foi realizada. O servidor Node recusa bind fora de loopback. A rota para convidados abaixo é uma proposta preparada em arquivos; ativação externa continua pendente de aprovação e validação.

## Configuração e operação

Padrão: `npm.cmd ci`, `npm.cmd run dev`, abrir `http://127.0.0.1:5173`. O comando raiz inicia ambos e os encerra com Ctrl+C (S no prompt de lote Windows). Para build: `npm.cmd run build`; em dois terminais, `npm.cmd run start:server` e `npm.cmd run preview:client`. Ctrl+C em cada um encerra o build local. Preview Vite é apenas para verificação local.

Variáveis opcionais do servidor, em `apps/server/.env` ou ambiente do processo:

| Variável | Padrão | Regra |
| --- | --- | --- |
| `HOST` | `127.0.0.1` | Somente loopback; proxy externo é uma etapa separada. |
| `PORT` | `2567` | 1–65535. |
| `ALLOWED_ORIGINS` | `http://127.0.0.1:5173,http://localhost:5173` | Lista exata de origens, sem caminho/barra final. CORS do matchmaking e bloqueio antes do upgrade WebSocket. CORS não é autenticação. |
| `RECONNECT_SECONDS` | `8` | 1–30 segundos de reserva após queda detectada; mesma sessão/posição quando recuperada. |
| `INPUT_TIMEOUT_MS` | `300` | 100–1000 ms; intenção vencida para. Queda detectada para imediatamente. |
| `RESTRICTED_MODE` | `false` | `true` exige origens HTTPS e chave de pelo menos 32 caracteres. |
| `ACCESS_KEY` | vazio | Chave temporária de convite; validada no servidor, fora do schema público. Nunca em `VITE_*`, URLs, Git ou logs. |

Cliente: `apps/client/.env`, variáveis públicas incorporadas no build:

| Variável | Padrão | Regra |
| --- | --- | --- |
| `VITE_SERVER_URL` | `http://127.0.0.1:2567` | URL do SDK. `same-origin` usa a origem HTTPS da página no proxy único. |
| `VITE_CLIENT_PORT` | `5173` | Porta de dev/preview local, com falha explícita se ocupada. |
| `CLIENT_DIST` | vazio | Quando definido no servidor, serve os arquivos compilados do cliente na mesma porta (`same-origin`). |
| `CLIENT_DEFAULT_PAGE` | `index.html` | Página servida em `/` quando `CLIENT_DIST` está ativo (`index.html` ou `play.html`). |

## Modo túnel em porta única (`npm.cmd run tunnel` / `Abrir Tunel.cmd`)

Para testar com amigos via túnel (`cloudflared`, `ngrok` ou `tailscale serve`) sem precisar configurar Caddy manualmente:

```powershell
npm.cmd run tunnel
```

O comando compila o cliente com `VITE_SERVER_URL=same-origin` em `artifacts/tunnel/client` e sobe tudo na porta **`127.0.0.1:2567`** (interface `/play.html` com painel de avaliação, rotas `/auth/*`, matchmaking e WebSocket). Se `cloudflared` estiver instalado, o script abre o Quick Tunnel e libera a origem automaticamente; caso contrário, cole no terminal a URL `https://...` gerada pelo seu túnel e pressione **Enter** para liberar `ALLOWED_ORIGINS` e obter o link compartilhável. Encerre com **Q + Enter** ou **Ctrl+C**.

Reiniciar após mudanças. Refazer build para mudar endpoint do cliente. Os exemplos `.env.example` e `.env.restricted.example` não incluem segredos reais. O exemplo restrito fica deliberadamente incompleto e falha até receber chave real. A chave digitada na UI permanece apenas na memória da página; visitantes não são contas e não há progresso salvo. Recarregar/fechar a página é saída consentida, não recuperação persistente.

Limites implementados: 30 vagas por sala; 4 mensagens de chat por 5 s, até 240 caracteres; 40 intenções aceitas/s; 120 mensagens totais/s por conexão; payload WebSocket de 4 KiB; até 60 upgrades/s por IP; reserva inicial de vaga de 5 s. Limites não equivalem a proteção DDoS nem a segurança de um RPG público.

Saúde: `http://127.0.0.1:2567/__healthcheck` responde `OK`. Logs mostram criação/entrada/saída/encerramento e IDs temporários; não registram texto de chat ou chaves. Ao parar servidor, sessões encerram; reiniciar processo não restaura memória. Se a porta estiver ocupada, a nova instância termina com código 1; não encerra a instância anterior.

## Pacote local

```powershell
npm.cmd run package:local
```

Gera `artifacts/isekai-technical-local.zip` com fontes, bundles, lockfile, contexto, instruções, testes, evidências e `SHA256SUMS.txt`. Usa Node e ZIP do .NET/PowerShell já presentes no Windows; não altera ExecutionPolicy. Exclui dependências instaladas e arquivos de ambiente de execução. Extrair numa pasta nova, executar `npm.cmd ci`, tipos/testes/build e os comandos de operação. Não sobrepor uma pasta de trabalho existente. Dependências são reproduzidas pelo lockfile; timestamps do ZIP podem variar.

## Rota proposta para poucos convidados, ainda não ativada

Proposta: **rede privada Tailscale + Serve HTTPS/WSS → Caddy só no loopback → arquivos compilados e Colyseus no loopback**. Participantes precisam entrar na rede privada e ter permissão explícita; a aplicação também exige credenciais no proxy e chave de convite. O endereço sozinho não dá acesso.

Preço consultado em 27/10/2026: Tailscale Personal informa **US$ 0 para até 6 usuários**, condicionado à elegibilidade de uso pessoal. Se o projeto não for elegível, não assumir o plano gratuito: a tabela Standard informa US$ 8/usuário/mês e requer nova decisão antes de contratar. Caddy é software aberto, sem mensalidade de licença; usa o computador/conexão existentes. Não foi escolhida uma assinatura nem assumido custo de infraestrutura pública. Fontes: [preços oficiais](https://tailscale.com/pricing), [planos gratuitos](https://tailscale.com/docs/reference/free-plans-discounts).

Preparação para uma futura ativação aprovada:

1. Confirmar elegibilidade/custo e selecionar nominalmente o usuário e convidados. Instalar Tailscale/Caddy apenas após a autorização de ativação externa. Não usar Funnel (publicação pública).
2. Na política da rede, remover permissões amplas de demonstração e conceder apenas ao grupo de testadores acesso TCP 443 ao dispositivo do jogo. Negar acesso a 2567/8080 e a outros dispositivos. Conferir os testes da política, incluindo um membro não autorizado. Não copiar sobre política existente sem revisá-la.
3. Definir `GUEST_USER`, hash de senha criado interativamente por `caddy hash-password` e `CLIENT_DIST` com caminho absoluto de `apps/client/dist`. `ops/Caddyfile.private.example` escuta **127.0.0.1:8080**, exige Basic Auth em todos os caminhos e encaminha matchmaking/WebSocket ao Node. Node continua em 127.0.0.1:2567. Não abrir portas do roteador ou firewall por conveniência.
4. Preparar `apps/server/.env` a partir de `.env.restricted.example`; substituir origem pelo nome HTTPS real do Serve e gerar `ACCESS_KEY` localmente (por exemplo, `node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"`). Não compartilhar a chave por logs/URLs nem incluí-la no pacote.
5. Compilar cliente com `VITE_SERVER_URL=same-origin`, iniciar servidor e validar a configuração do proxy com `caddy validate --config ops/Caddyfile.private.example --adapter caddyfile`. Então iniciar proxy em primeiro plano com `caddy run --config ops/Caddyfile.private.example --adapter caddyfile`.
6. Somente após aprovação: `tailscale serve --bg http://127.0.0.1:8080`. Conferir o endereço HTTPS retornado, não inventá-lo. Serve é restrito à tailnet; TLS/WSS externo termina nele. Basic Auth passa em HTTP apenas no loopback local do host.
7. Validar com convidado autorizado e pessoa sem acesso: página, assets, matchmaking e upgrade devem ficar protegidos; chave errada deve impedir entrada mesmo após login no proxy. Confirmar chat, reconexão e RTT real em outra rede. Nenhuma dessas verificações externas foi declarada como realizada.
8. Encerrar Serve com `tailscale serve reset`, parar Caddy e Node com Ctrl+C, revogar grupo/credenciais temporárias e confirmar ausência de acesso. Não deixar um túnel ativo após teste.

Documentação oficial: [Tailscale Serve](https://tailscale.com/docs/features/tailscale-serve), [controle por grants](https://tailscale.com/docs/features/access-control/grants), [Caddy Basic Auth](https://caddyserver.com/docs/caddyfile/directives/basic_auth), [proxy WebSocket](https://caddyserver.com/docs/caddyfile/directives/reverse_proxy).

O template Caddy não foi validado com binário real, porque instalar/ativar esse caminho não é necessário à preparação local solicitada. Antes de exposição, confirmar sintaxe, política real, TLS, autenticação dos quatro caminhos e revogação. Esse é um limite concreto da preparação, não uma publicação concluída.
