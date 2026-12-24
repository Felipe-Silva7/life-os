# Como colaborar

Obrigado por querer ajudar. Dá para colaborar sem programar: avisar de um erro ou mandar uma frase que o app não entendeu já ajuda.

## Avisar de um erro ou sugerir

[Abra uma issue](https://github.com/Felipe-Silva7/life-os/issues/new/choose) e escolha o modelo. Antes, veja se alguém já não abriu a mesma.

As issues são públicas. **Não envie seus dados reais**: nada de cópia do banco, extrato ou captura de tela com informações suas.

Se for uma falha de segurança, não descreva os detalhes na issue. Abra uma dizendo só que encontrou uma falha e peça um contato reservado.

## Mandar código

Para mudanças grandes, abra uma issue antes e combine a ideia. Para correções pequenas, pode ir direto ao pull request.

### 1. Faça o fork e baixe

Toque em **Fork**, no alto da [página do projeto](https://github.com/Felipe-Silva7/life-os). Isso cria uma cópia na sua conta. Depois, no computador, com [Git](https://git-scm.com) e [Node.js 24](https://nodejs.org):

```sh
git clone https://github.com/SEU-USUARIO/life-os.git
cd life-os
git remote add upstream https://github.com/Felipe-Silva7/life-os.git
npm install
```

`upstream` é o projeto original; `origin` é o seu fork.

### 2. Crie uma branch

Uma branch por assunto, sempre a partir da `main` atualizada:

```sh
git fetch upstream
git switch -c corrige-data-do-extrato --no-track upstream/main
```

### 3. Faça a mudança

```sh
npm run build
npm run demo
```

`npm run demo` abre o app com dados fictícios em `http://localhost:4850`, numa pasta temporária. Ele mostra a última montagem: rode `npm run build` de novo para ver o que mudou.

Para recarregar a cada alteração, use `npm run dev` e abra `http://localhost:5173`. Ele usa a pasta de dados `LifeOS` do seu usuário. Se você usa o Life OS no computador, feche-o e aponte para outra pasta antes, para não mexer nos seus dados:

```sh
# Windows (PowerShell)
$env:LIFEOS_DATA_DIR = "$env:TEMP\lifeos-dev"; npm run dev
# Linux e macOS
LIFEOS_DATA_DIR=/tmp/lifeos-dev npm run dev
```

[Como o código funciona](docs/arquitetura.md) diz onde fica cada coisa.

### 4. Confira

```sh
npm test
npm run build
```

Os dois precisam passar. Se a mudança for numa regra (datas, dinheiro, treino, frases), inclua um teste em `tests/`.

### 5. Envie e abra o pull request

```sh
git add -A
git commit -m "Corrige a data de extratos com fuso horário"
git push -u origin corrige-data-do-extrato
```

O GitHub mostra no seu fork o botão **Compare & pull request**. O destino é a branch `main` de `Felipe-Silva7/life-os`. Conte o que mudou, por que mudou e como você testou; se mexeu em alguma tela, junte uma captura feita com o `npm run demo`.

### 6. Revisão

- Se o código mudou, o GitHub Actions roda os testes, monta o APK e o usa num Android emulado, em modo avião. Leva uns 10 minutos. Na sua primeira colaboração, essa verificação pode esperar uma liberação do mantenedor.
- Se pedirem ajustes, faça novos commits na mesma branch e dê `git push`: o pull request se atualiza sozinho.
- Se a `main` andou e houver conflito, traga as novidades para a sua branch:

  ```sh
  git fetch upstream
  git merge upstream/main
  ```

- Aceita a mudança, ela entra na `main` e sai no próximo APK.

## O que o projeto segue

- **Os dados não saem do aparelho.** Sem conta, servidor, rastreamento ou anúncio. Qualquer novo acesso à internet precisa ser discutido antes.
- **Poucas dependências.** Antes de incluir uma, veja se algumas linhas resolvem. O lado Android não usa nenhuma.
- **Não adivinhar.** Se o app não entende uma frase ou um arquivo, ele avisa.
- **Dinheiro é inteiro em centavos** e **datas são texto `AAAA-MM-DD`** no fuso local.
- **Regras em `shared/`**, sem tela nem banco, para valerem igual no celular e no computador.
- **Português do Brasil** nos textos do app, comentários e commits. A mensagem do commit diz o que ele faz: "Corrige…", "Adiciona…", "Ajusta…".
- **Um assunto por pull request.** Não misture correção com reformatação.
- **Nada de segredo ou dado pessoal** no código, nos testes ou nas imagens.

Trate todo mundo com respeito. Comentários ofensivos são removidos.

## Autoria

Envie só o que você escreveu ou tem direito de usar. Ao abrir um pull request, você concorda que sua contribuição seja distribuída com o Life OS sob a mesma [licença MIT](LICENSE).
