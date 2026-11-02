# Conteúdo original da missão

30/10/2026. Referência D fornecida pelo usuário em content/reference/direction-d.png, inspecionada em pixels. Referência de cores, volumes suaves, pedra creme, telhados terracota, estandartes azuis, vegetação em massas e aqueduto monumental. Não é asset do ambiente, não foi usada como plano de fundo fingindo espaço 3D e não implica aprovação da reprodução/fidelidade.

- Fonte editável dos nove módulos: scripts/create-night-content.mjs. Geração paramétrica original com MeshBuilder/NullEngine, agrupada por material, sem download de personagens ou extração de outros jogos.
- Saídas: apps/client/public/assets/night/{house,arch,tree,rock,relic,beacon,sentinel,banner,paving}.glb. Triângulos, materiais e bytes em metrics/night/generated-assets.json; total menor que 150 KB. Sem texturas externas, scripts, animações embutidas ou câmeras. Validação do loader continua ativa.
- Personagem provisório original: apps/client/src/hero.ts; malhas geométricas articuladas por código, paleta compartilhada, movimento simples de pernas/capa. Não é rig/skin/animação final.
- Instâncias, limites, colisão e parâmetros: content/regions/adventure.json. Formato v2 explícito para interações experimentais; técnica continua v1. Arte distante é visual; piso e física continuam planos.
- Correção realizada: reflexão do eixo Z converte LH→RH; não inverter os índices uma segunda vez. Dois testes novos verificam winding/normais, loader real dos nove GLBs e descarte repetido dos personagens.

Para regenerar apenas os GLBs: **node scripts/create-night-content.mjs --assets-only**. Para a fonte da aventura, o gerador recusa sobrescrita por padrão; não usar --force sobre edições humanas. Depois: **npm.cmd run content:build** e reiniciar/recarregar cliente e servidor. Não editar content/generated. O Editor técnico não importa esses novos módulos automaticamente.

Tudo é protótipo local reversível. Não foi contratado serviço, usado API paga adicional ou publicado conteúdo.
