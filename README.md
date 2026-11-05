# AniDesafio

Protótipo de um jogo diário de adivinhação de anime. O nome é provisório e **não houve verificação de disponibilidade para registro**. Projeto desenvolvido exclusivamente no TechPro.

## Executar

Requer **Node.js 24.x** (inclui SQLite) e npm. Validado originalmente com Node 24.22.1 e npm 11.9.0. A execução local não precisa de conta, chave de API, banco externo ou serviço pago. Para hospedar na Vercel, o código já tem uma alternativa ao SQLite: uma sessão criptografada no cookie, configurada com um segredo que fica somente no servidor.

**Para obter um link e testar no iPhone:** siga o [guia de configuração da Vercel](docs/VERCEL.md). Salvar o código no GitHub não cria nem publica um site.

Na pasta do projeto:

```bash
cd /workspace/TechPro
npm ci
npm run dev
```

O único servidor usa a porta 3000 por padrão e reúne interface Vite e API. Abra o endereço que sua ferramenta de desenvolvimento disponibilizar. Não é necessário iniciar um segundo servidor de frontend. Para outra porta:

```bash
PORT=3001 npm run dev
```

Para validar a versão de produção localmente:

```bash
npm run build
npm run start
```

O build gera o frontend em `dist/`. A API continua necessária: **não hospede somente `dist/` como site estático**. Na execução local, `npm run start` inicia o servidor TypeScript com SQLite e depende de `tsx`; instale também as dependências de desenvolvimento. Na Vercel, as funções em `api/` executam a API e não usam SQLite nem `npm run start`. A configuração de build e de publicação está em `vercel.json`.

## Testar

```bash
npm run build
npm test
npm run test:e2e
```

- `build`: verificação de tipos e geração do frontend.
- `test`: regras, conteúdo, datas, API HTTP real, SQLite, sessão criptografada, validação de requisições e inspeção do build para detectar conteúdo privado. Execute o build primeiro para que a inspeção examine os arquivos atuais.
- `test:e2e`: Chromium, desktop de 1440 × 1000 e celular de 390 × 844. Exercita erros de conexão e recuperação, resposta vazia, avanço, recarga, derrota, compartilhamento sem spoilers, teclado, movimento reduzido e acesso a arquivos privados. Inicia servidores nas portas 3100 e 3101 automaticamente. Deixe essas portas livres.

O Chromium do ambiente está em `/usr/bin/chromium`. Em outra máquina, instale um Chromium compatível e informe seu caminho:

```bash
CHROMIUM_PATH=/caminho/para/chromium npm run test:e2e
```

As capturas de tela ficam em `test-results/` e não entram no Git. A cópia automática é simulada no teste de navegador para verificar o texto. Compartilhamento nativo depende de suporte do dispositivo, permissão e contexto seguro (HTTPS); exige conferência em um aparelho real. Se copiar automaticamente falhar, a tela apresenta o texto selecionável.

## Como está organizado

```text
src/                  Interface React e tipos públicos
  config.ts           Nome provisório usado na interface e compartilhamento
  styles.css          Tema, componentes e adaptações para celular
server/
  content.ts          Dez desafios e variações aceitas (privados)
  game.ts             Regras, data, seleção diária e dados públicos
  http-api.ts         API comum: validação, regras e respostas públicas
  app.ts              Servidor local e persistência SQLite
  cookie-session.ts   Sessão criptografada para funções sem disco persistente
  vercel-handler.ts   Adaptação da API para a Vercel
  index.ts            Inicialização local, Vite e dist
api/                  Funções da Vercel: game, action e today
docs/VERCEL.md        Configuração e teste no iPhone
tests/                Testes de regras, API, build e navegador
```

A interface pede ao servidor apenas o estado público da partida. Respostas, nomes alternativos, explicação e pistas futuras **não são importados pelo frontend**. A resposta e a explicação só entram na API quando a partida acaba. O Vite bloqueia os arquivos privados no desenvolvimento. No modo local de produção, o servidor só publica `dist/`; na Vercel, `dist/` é público e `api/` executa no servidor. O catálogo privado é usado pela API, sem entrar no pacote público da interface.

### Regras implementadas

A primeira pista é grátis. Responder errado ou revelar voluntariamente avança uma pista e reduz a pontuação possível em 20 pontos. Com cinco pistas abertas, o jogador tem uma resposta final: acertar vale 20, errar encerra com zero. Revelar outra pista fica desabilitado nesse momento. O acerto com 1 a 5 pistas rende 100, 80, 60, 40 e 20 pontos. Vazio não conta, e uma partida encerrada não aceita novas tentativas.

O servidor ignora caixa, acentos e espaços extras, mas compara nomes exatos previamente cadastrados. Não há correspondência aproximada. O navegador não determina os pontos.

Cada alteração envia a data e a versão que o navegador conhecia. O botão e o envio são bloqueados durante uma requisição. No modo SQLite local, a leitura, a checagem de versão e a atualização ocorrem de forma síncrona: duas requisições simultâneas não consomem duas oportunidades; a versão antiga recebe HTTP 409. Na Vercel, a mesma regra de versão compara o pedido com a sessão recebida no cookie, mas não existe estado central compartilhado: restaurar um cookie antigo ou jogar em várias abas pode permitir voltar a estados anteriores. Isso é uma limitação do protótipo, detalhada abaixo. Após erro de conexão, “Tentar novamente” consulta o estado, sem reenviar o palpite que pode já ter sido processado.

### Desafio diário e progresso

A data é calculada no servidor com `America/Sao_Paulo`. O número do desafio conta os dias desde 1º de janeiro de 2026 (#1). O catálogo de dez exemplos se repete em ciclo. Usuários que começam no mesmo dia recebem o mesmo desafio.

A sessão salva data, número, identificador do conteúdo, pistas abertas, versão e resultado. A virada de meia-noite não troca uma partida em andamento. Ao consultar novamente após a virada, aparece a opção explícita de ir para o desafio de hoje. Essa opção substitui a partida anterior; este protótipo não tem histórico de partidas. A tela não consulta automaticamente o relógio enquanto fica ociosa: a nova data aparece na próxima requisição.

**Na execução local**, o progresso está no SQLite, identificado por um cookie aleatório HttpOnly, SameSite=Strict e com validade de um ano. Só o hash desse identificador é salvo no banco. O cookie não contém a resposta nem os pontos. Recarregar a página e reiniciar o servidor com o mesmo banco preservam o progresso. Outros navegadores não compartilham a sessão. Limpar cookies permite recomeçar. **Não há promessa de proteção completa contra trapaça.**

O banco padrão é `.data/anidesafio.sqlite`, ignorado pelo Git. Não apague a pasta para atualizar dependências. Para outro local:

```bash
DATA_PATH=/caminho/persistente/anidesafio.sqlite npm run start
```

Dados de teste usam bancos separados; eles não alteram o banco normal. SQLite e a sessão local funcionam para uma única instância pequena. Para hospedar esse modo em um servidor tradicional, use disco persistente, HTTPS, `COOKIE_SECURE=1`, backup e controle de acesso ao banco.

**Na Vercel**, funções não contam com um arquivo SQLite persistente. A API usa o cookie `__Host-ani_game`, com HttpOnly, Secure, SameSite=Strict e prazo de um ano. O estado é criptografado e autenticado com AES-256-GCM: o identificador interno do anime também fica cifrado, e respostas, variações de nome e pistas não são guardadas no cookie. Pontuação e respostas continuam sendo calculadas no servidor. Não é necessário contratar um banco para esse modo de teste.

Configure `SESSION_SECRET` com 64 caracteres hexadecimais aleatórios, conforme o [guia da Vercel](docs/VERCEL.md). Sem um valor válido, a API retorna HTTP 503 com uma orientação de configuração. A chave deve permanecer estável entre requisições e funções; trocá-la invalida as sessões existentes. Não publique o segredo no GitHub, no chat, no frontend ou em variáveis com prefixo `VITE_`.

A sessão criptografada evita ler ou adulterar o estado, mas não impede reutilizar um cookie antigo. Há limitações de concorrência entre abas e não existe histórico central de partidas. Nenhum dos modos promete proteção completa contra trapaça. O progresso local não é transferido para a Vercel, para outro navegador ou para outro endereço de deployment. Limpar cookies permite recomeçar.

Nos dois modos, o POST exige que a origem da página corresponda ao Host recebido. Preserve esse cabeçalho se configurar um proxy. Nunca coloque segredos em `dist/`.

## Adicionar desafios

Edite **somente `server/content.ts`** para o conteúdo. Cada objeto segue o tipo `Challenge`:

```ts
{
  id: 'identificador-estavel',
  answer: 'Nome principal',
  aliases: ['Outra grafia exata aceita'],
  clues: [
    'Pista original mais difícil.',
    'Outra característica sem entregar o nome.',
    'Um detalhe mais reconhecível.',
    'Uma pista bastante específica.',
    'A pista mais direta.'
  ],
  explanation: 'Por que essas pistas levam a esse anime.'
}
```

Use um `id` único e mantenha identificadores existentes. Não remova conteúdo utilizado em partidas salvas. Respostas alternativas devem ser adicionadas explicitamente em `aliases`; acentos, caixa e espaços já são normalizados. Não copie sinopses ou material oficial.

**Todo o catálogo é conteúdo inicial e precisa de revisão editorial antes do lançamento público.** Revise clareza, dificuldade, nomes aceitos e precisão. Existem exemplos que aceitam títulos da mesma franquia quando as pistas se aplicam à franquia; ajuste isso editorialmente se quiser distinguir séries específicas.

Adicionar ou reordenar exemplos muda a rotação para novas partidas. Partidas existentes mantêm seu identificador de conteúdo. Para lançamento, substitua o ciclo por um calendário editorial de datas e IDs antes de distribuir desafios públicos estáveis. Não edite a resposta ou as pistas de um desafio publicado sem planejar como tratar partidas existentes.

## Alterar nome e visual

- Nome visível e texto compartilhado: `SITE_NAME` em `src/config.ts`.
- Título, descrição e cor do navegador: `index.html`.
- Cores: variáveis `--bg`, `--panel`, `--text`, `--muted`, `--violet`, `--cyan` no começo de `src/styles.css`. Gradientes decorativos também estão nesse arquivo.
- Tipografia: pilhas de fontes em `src/styles.css`. A interface funciona com fontes do sistema, sem download externo.
- Layout: `src/main.tsx`. Conteúdo do jogo fica separado em `server/content.ts`.

O tema é escuro, com arte geométrica original feita em CSS e SVG. Não utiliza imagens, músicas, vídeos, logotipos ou fontes oficiais de anime. Há foco visível, link de salto, rótulos de formulário, avisos acessíveis, botões para toque e respeito a movimento reduzido. As verificações automatizadas não substituem uma avaliação completa com leitor de tela.

## Limitações e próximas prioridades

1. Revisar editorialmente os dez desafios e montar um calendário maior, evitando a repetição a cada dez dias.
2. Validar com pessoas reais, leitor de tela e aparelhos reais (especialmente compartilhamento nativo); ajustar pistas, variações aceitas e experiência.
3. Antes de lançamento público: revisar política de privacidade, limites de requisição e monitoramento. Na Vercel, configurar o segredo da sessão; no modo SQLite hospedado, também preparar HTTPS, disco persistente e backups. A API valida corpo e origem, mas ainda não tem rate limit nem proteção forte contra abuso.
4. Se forem necessários histórico central, competição confiável ou sincronização entre instâncias, usar banco compartilhado com atualizações atômicas. A sessão por cookie da Vercel é uma solução para teste inicial, com as limitações de replay e múltiplas abas explicadas acima.
5. Evoluções futuras, fora desta entrega: outras modalidades, contas, competições entre amigos, assinatura, ranking, multiplayer, comunidade e painel editorial. Nenhum serviço pago, login ou integração de IA foi adicionado.

Este projeto foi preparado para desenvolvimento e validação inicial. Nenhum deployment da Vercel é criado pelos comandos locais nem por `vercel.json`. Fazer commit e push salva o código no GitHub; hospedar o site é uma etapa separada, descrita no guia. Esta preparação não contratou serviços nem executou um deployment.
