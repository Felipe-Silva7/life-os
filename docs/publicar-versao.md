# Publicar uma versão

Para quem mantém o projeto. O APK não entra no Git: ele vai anexado a um release, e é de lá que as pessoas baixam.

Precisa do [GitHub CLI](https://cli.github.com) conectado (`gh auth login`), de um JDK e da chave de assinatura.

1. **Leve a mudança para a `main`** e espere a execução **Android** ficar verde em [Actions](https://github.com/Felipe-Silva7/life-os/actions).
2. **Baixe e assine:**

   ```sh
   npm run apk
   ```

   Ele usa a última montagem aprovada da `main` e salva `Life OS.apk` nesta pasta. Montagens de pull request não são usadas, porque podem ter código ainda não revisado.
3. **Teste no seu celular**, instalando por cima da versão atual.
4. **Copie o arquivo com o nome `Life-OS.apk`.** O nome precisa ser sempre esse: o link de download do README depende dele.
5. **Crie o release** em [Releases › Draft a new release](https://github.com/Felipe-Silva7/life-os/releases/new):
   - **Tag:** `v` e a versão. A versão é `2.0.` mais o número da execução do Actions somado a 1; a execução #7 gera a 2.0.8. Aponte a tag para o commit daquela execução.
   - **Descrição:** o que mudou, em linguagem de quem usa.
   - **Arquivos:** `Life-OS.apk` e `Life-OS-anuncio.mp4`. O vídeo também precisa ir em cada versão, porque o README aponta para a mais recente.
6. **Confira** os dois links do topo do README numa janela anônima.

## A chave de assinatura

Fica em `LifeOS-chave`, na pasta do seu usuário, e nunca vai para o GitHub. O Android só aceita atualizar um app assinado com a mesma chave.

- **Guarde uma cópia fora do computador.** Sem ela, quem já instalou teria de desinstalar para receber versões novas.
- **Não mostre a ninguém.** Com ela, outra pessoa poderia publicar um APK que se passa por atualização do Life OS.
