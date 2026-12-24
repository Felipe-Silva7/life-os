# Como o código funciona

O Life OS é uma interface em React sobre um banco SQLite local. O mesmo código roda em dois lugares, e só muda quem abre o banco:

| | Celular | Computador |
| --- | --- | --- |
| Interface | dentro do APK, numa WebView | no navegador |
| Regras e gravação | `core/`, na própria interface | `core/`, no servidor Node |
| Banco | SQLite do Android, por `Bridge.java` | `node:sqlite` |
| Arquivos e avisos | `android/` | `server/` |

As duas versões não sincronizam entre si.

## Pastas

| Pasta | O que tem |
| --- | --- |
| `shared/` | Regras puras: datas, dinheiro, treino, leitura, veículos, extratos e interpretação de frases. Não conhecem tela nem banco. |
| `core/` | Banco e operações, iguais nas duas versões. |
| `src/` | A interface. Uma tela por arquivo em `src/pages/`. |
| `android/` | O app nativo em Java, sem dependências. |
| `server/` | A versão do computador: HTTP, banco e cópias. |
| `tests/` | Testes das regras, do servidor e da ponte com o celular. |
| `scripts/` | Desenvolvimento, demonstração, teste no Android e assinatura do APK. |

## O caminho de um registro

1. A pessoa escreve "gastei 45,90 no mercado".
2. `understand`, em `shared/capture.ts`, separa a frase e devolve intenções. O que ela não entende volta em `ignored`, e a tela avisa.
3. A interface manda o pedido por `src/store.ts`. No celular ele vai para `src/phone.ts`; no computador, por HTTP para `server/app.ts`.
4. Os dois chegam a `core/api.ts`, que grava tudo ou nada e devolve só as linhas que mudaram, com o necessário para desfazer.

A interpretação das frases são regras escritas à mão, não IA. A categoria de um gasto vem primeiro do histórico da pessoa e depois de palavras conhecidas (`classifier`, em `shared/finance.ts`).

## Arquivos que vale conhecer

- **`shared/entities.ts`** define cada tabela uma vez. Dali saem o SQL, a validação e os tipos. Uma coluna nova só precisa ser declarada: ela é criada na próxima abertura do app.
- **`core/ops.ts`** reúne as operações que mexem em mais de uma tabela, como o abastecimento que também vira gasto.
- **`src/phone.ts`** e **`Bridge.java`** são os dois lados da ponte com o Android. Um método novo precisa existir nos dois.
- **`Db.java`** executa o SQL no celular e cuida das cópias e da restauração.
- **`Alarms.java`** agenda os lembretes e o aviso do fim do descanso.

## Convenções dos dados

- Dinheiro é inteiro em centavos; os campos terminam em `_cents`.
- Datas são texto `AAAA-MM-DD` no fuso local. Use `shared/dates.ts`, e não `new Date('2026-01-31')`, que é lido em UTC e pode cair no dia anterior.
- Quem está usando o app já tem dados gravados. Não renomeie nem mude o tipo de uma coluna existente: a atualização automática só cria tabelas e colunas novas.

## Segurança

- A interface só carrega código do próprio app (Content-Security-Policy em `MainActivity.java` e `server/app.ts`). De fora, aceita imagens por HTTPS e a busca do Open Library.
- No computador, o servidor atende só a própria máquina. O acesso pela rede local vem desligado e exige pareamento.
- O APK de teste permite inspecionar a WebView; o APK publicado, não.

## Testes

| Comando | O que confere |
| --- | --- |
| `npm test` | regras, servidor e ponte com o celular |
| `npm run build` | tipos, e monta a interface em `dist` |

O GitHub Actions repete os dois, monta o APK e roda `scripts/android-teste.mjs`: ele usa o app num Android emulado sem internet, com toques, formulários, lembretes e cópias. As telas capturadas ficam na página da execução, em **Artifacts › telas**.

## Montar o APK na sua máquina

Não é obrigatório: o pull request já faz isso. Se quiser, instale JDK 17, Gradle 8.14.3 e o Android SDK 36, com `ANDROID_HOME` apontando para ele:

```sh
npm run build
cd android
gradle assembleDebug
```

O arquivo sai em `android/app/build/outputs/apk/debug/`. Ele tem outra assinatura, então o Android não o instala por cima do Life OS publicado. Use um emulador ou outro aparelho para não ter que desinstalar o seu.
