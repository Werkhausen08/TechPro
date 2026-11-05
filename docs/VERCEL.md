# Testar o AniDesafio no iPhone com a Vercel

O projeto tem duas formas de executar:

| Onde                            | Interface           | API e progresso                                     |
| ------------------------------- | ------------------- | --------------------------------------------------- |
| Seu computador ou este ambiente | React + Vite        | Servidor Node.js 24 com SQLite local                |
| Vercel                          | Arquivos de `dist/` | Funções Node.js 24 e sessão em cookie criptografado |

As regras e o catálogo de desafios são compartilhados. As respostas e as pistas futuras continuam no servidor. A Vercel não precisa de SQLite, chave de IA nem banco contratado para esse modo inicial.

## Antes de começar

**Salvar no GitHub e hospedar são ações diferentes.** Commit e push preservam o código no repositório. Um deployment cria o site e o endereço para acessá-lo. Não existe link de teste até um deployment terminar com sucesso.

Você precisará de acesso ao repositório `Werkhausen08/TechPro` no GitHub e a uma conta da Vercel. O plano Hobby pode atender testes pessoais, sujeito aos termos de uso pessoal/não comercial e aos limites atuais. Confira os termos exibidos pela Vercel; não escolha plano pago nem ative recursos cobrados para seguir este guia. Antes de um lançamento comercial, reavalie se o plano permite esse uso.

A primeira importação de um repositório pela Vercel normalmente cria um **deployment de Production**. O site pode ficar acessível a quem tiver o endereço. A palavra “Preview” também não garante privacidade: a disponibilidade e as opções de proteção dependem da conta e do projeto. Não clique em **Deploy** se ainda não quiser hospedar o site. Confira a seção de proteção de deployment do projeto antes de compartilhar qualquer link.

## 1. Gerar o segredo da sessão

No terminal do seu computador, com Node.js instalado, execute:

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

O comando gera 64 caracteres hexadecimais aleatórios. Copie esse resultado diretamente para a variável da Vercel indicada no próximo passo. Não envie o resultado no chat, não o coloque no GitHub e não altere arquivos do frontend com esse valor. Não use um exemplo fixo ou uma senha de sua conta.

O valor é uma chave do servidor usada para cifrar e autenticar a sessão. Todos os endpoints do mesmo ambiente de deployment precisam receber a mesma chave. Guarde-a em local seguro: trocar a chave faz os navegadores começarem novas sessões.

## 2. Importar o repositório e conferir a configuração

No painel da Vercel:

1. Escolha criar um novo projeto e importar `Werkhausen08/TechPro` do GitHub. Autorize acesso somente aos repositórios necessários.
2. Use a raiz do repositório como **Root Directory**. O projeto não está dentro de uma subpasta chamada `TechPro` no GitHub.
3. Confira os campos abaixo. `vercel.json` já registra o framework, o build e a saída; `package.json` seleciona Node.js 24.x.

| Campo            | Valor           |
| ---------------- | --------------- |
| Framework Preset | Vite            |
| Node.js Version  | 24.x            |
| Install Command  | `npm ci`        |
| Build Command    | `npm run build` |
| Output Directory | `dist`          |

As funções `api/game.ts`, `api/action.ts` e `api/today.ts` são detectadas pela Vercel. Não configure `npm run start` como build, não envie `.data/`, não adicione um arquivo SQLite à hospedagem e não publique o checkout inteiro como pasta de arquivos estáticos.

## 3. Configurar a variável do servidor

Na seção **Environment Variables** do projeto, adicione:

| Nome             | Valor                                   | Ambiente                                                      |
| ---------------- | --------------------------------------- | ------------------------------------------------------------- |
| `SESSION_SECRET` | Resultado secreto do comando do passo 1 | Preview; Production apenas se também for hospedar essa versão |

Não use o nome `VITE_SESSION_SECRET`: o prefixo `VITE_` é destinado a valores públicos da interface.

Se você decidir fazer a primeira importação e aceitar que ela gere uma versão Production, a variável precisa estar habilitada também para **Production**, ou a API desse deployment responderá com erro de configuração. Para manter o teste em Preview, use um branch que não seja o branch de produção do projeto e crie o deployment correspondente; confira no painel o tipo e a proteção desse deployment. Não promova uma prévia para Production sem querer fazê-lo.

Depois de adicionar ou alterar uma variável, faça um novo deployment do ambiente correspondente. Deployments já criados não passam a usar automaticamente o valor novo. Sem uma chave válida com 64 caracteres hexadecimais, a API responde HTTP 503 pedindo a configuração.

## 4. Fazer o deployment quando você decidir hospedar

Confira mais uma vez a proteção de acesso e os termos do plano. Se estiver de acordo em hospedar essa versão de teste, inicie o deployment pelo painel. Aguarde o status de conclusão; se falhar, consulte os logs antes de repetir.

Este guia não executa o deployment e não fornece um domínio de exemplo como se fosse real. O endereço correto só aparece no painel da Vercel após a criação bem-sucedida.

## 5. Abrir o link real no iPhone

1. Abra o deployment concluído no painel e copie o endereço exibido pela Vercel, normalmente associado ao botão **Visit**.
2. Envie esse endereço para você por um meio de sua escolha e abra-o no Safari do iPhone.
3. Se a proteção de deployment exigir autenticação, entre com a conta autorizada. Não desative a proteção só para contornar a tela de acesso sem avaliar quem poderá abrir o site.
4. Toque em **Jogar o desafio diário**. Envie um palpite, revele uma pista e recarregue a página para conferir o progresso.
5. Termine a partida e confira **Compartilhar resultado**. O texto usa o endereço real aberto no navegador e não revela a resposta nem as pistas. Se o compartilhamento nativo não estiver disponível, use a opção de copiar.

O mesmo link pode ser testado em navegadores de Android e computador. A interface tem layout adaptado para celular e botões operáveis por toque. A emulação de celular em testes automatizados não substitui a conferência em Safari e aparelho reais.

`localhost` e a porta 3000 deste ambiente não são endereços públicos para abrir no iPhone. Para usar este guia, copie o endereço HTTPS real que a Vercel gerar.

## Como o progresso funciona na Vercel

A sessão fica no cookie `__Host-ani_game`, com HttpOnly, Secure e SameSite=Strict. O estado é cifrado e autenticado com AES-256-GCM. O cookie não guarda as pistas nem a resposta; o identificador interno do desafio também fica criptografado. A API aplica as mesmas regras e calcula os pontos.

A sessão acompanha o navegador e o endereço da hospedagem. Uma partida salva no ambiente local não migra automaticamente para a Vercel. Outros navegadores e outros endereços de deployment começam sessões separadas. Limpar cookies ou mudar `SESSION_SECRET` pode iniciar uma nova partida.

Este modo não usa histórico central de partidas. Um usuário que reutilize deliberadamente um cookie antigo pode voltar a um estado anterior; abas abertas em paralelo também podem disputar o estado. O bloqueio de envio na interface evita cliques repetidos durante uma requisição, mas não representa uma proteção completa contra trapaça. Para ranking, contas ou competição confiável no futuro, será necessário persistir as sessões em um banco compartilhado com controle de concorrência.

## Se algo não funcionar

- **A página abre, mas o jogo informa que a sessão não foi configurada:** confira `SESSION_SECRET`, seus 64 caracteres hexadecimais e o ambiente selecionado. Depois crie um novo deployment.
- **O build falha:** confira Node.js 24.x, raiz do repositório, `npm ci`, `npm run build` e os logs. Não altere o build para ignorar erros.
- **O progresso reinicia:** use o mesmo navegador e endereço, permita cookies e confira se a chave mudou. Navegação privada, limpeza de dados ou URL diferente podem produzir uma sessão nova.
- **O compartilhamento não abre a folha nativa:** teste no Safari com o endereço HTTPS. Use **Copiar resultado** como alternativa.
- **A prévia pede login:** confira a proteção e quem foi autorizado no painel. Isso é diferente de um erro do jogo.

O conteúdo ainda precisa de revisão editorial e o nome AniDesafio permanece provisório. Preparar a hospedagem não torna o protótipo pronto para lançamento comercial.
