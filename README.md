# Life OS

Dinheiro, corpo, mente e garagem num app só. Funciona sozinho no celular Android, sem internet, nuvem ou conta.

## No celular

Instale o **Life OS.apk** (Android 10 ou mais novo). Os dados ficam no aparelho.

- Todo dia o app grava uma cópia em `Documentos/LifeOS`, com banco e fotos. As 7 mais novas ficam lá mesmo se o app for desinstalado.
- **Ajustes › Enviar cópia** manda esse arquivo para o Drive, e-mail ou outro lugar. É o que protege contra perda do celular.
- **Ajustes › Restaurar de um arquivo** traz tudo de volta em outro aparelho.
- **Ajustes › Trazer dados do Life OS antigo** importa o backup do Supabase (`.gz` ou `.sql`). Fotos guardadas no Supabase não vêm nele.

A internet só é usada para as imagens dos exercícios e a busca de livros. Se o backup do próprio Android estiver ligado no aparelho, ele inclui o app, como faz com os demais.

### Gerar um APK novo

1. Suba a mudança. O GitHub Actions monta o APK e o testa num Android emulado, em modo avião.
2. Rode `npm run apk`. Ele baixa, assina e salva `Life OS.apk` nesta pasta.
3. Instale por cima do atual: os dados continuam.

A chave de assinatura fica em `C:\Users\<você>\LifeOS-chave`. **Guarde uma cópia**: sem ela o Android não aceita atualizar o app instalado.

## No computador (opcional)

Dê dois cliques em **Life OS.cmd** (requer Node.js 24). É uma versão separada, com dados próprios em `C:\Users\<você>\LifeOS`; ela não sincroniza com o app do celular.

## Desenvolvimento

| Comando | O que faz |
| --- | --- |
| `npm run dev` | servidor e interface com recarga automática |
| `npm run demo` | app com dados fictícios numa pasta temporária, em `localhost:4850` |
| `npm test` | testes |
| `npm run build` | confere os tipos e monta a interface em `dist` |
| `npm run apk` | baixa e assina o último APK aprovado nos testes |

- `shared/`: regras puras (datas, dinheiro, treino, leitura, veículos, interpretação de frases). `entities.ts` define as tabelas uma vez e gera SQL, validação e tipos.
- `core/`: banco, operações e importação, iguais no celular e no computador.
- `src/`: interface em React. `phone.ts` liga a interface ao Android.
- `android/`: o app nativo, sem dependências. `Db.java` executa SQL e cuida das cópias; `Bridge.java` é o que a interface pode chamar.
- `server/`: a versão do computador, HTTP e SQLite.

Dinheiro é sempre inteiro em centavos, e datas são texto `AAAA-MM-DD` no fuso local.
