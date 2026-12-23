<p align="center"><img src="public/icon.svg" width="88" alt=""></p>
<h1 align="center">Life OS</h1>
<p align="center">Dinheiro, corpo, mente e garagem num app só.<br>Para Android. Funciona sem internet, sem conta e sem nuvem.</p>

<p align="center">
  <a href="https://github.com/Felipe-Silva7/life-os/releases/latest"><b>Baixar o APK</b></a> ·
  <a href="https://github.com/Felipe-Silva7/life-os/releases/latest/download/Life-OS-anuncio.mp4">Ver o vídeo (44 s)</a>
</p>

| Escreva do seu jeito | Tudo num lugar | Dinheiro | Treino |
| --- | --- | --- | --- |
| ![Frase digitada virando três registros](docs/escrever.jpg) | ![Tela Hoje](docs/hoje.jpg) | ![Quanto dá para gastar hoje](docs/dinheiro.jpg) | ![Treino com descanso](docs/treino.jpg) |

## O que ele faz

- **Entende o que você escreve.** `gastei 45,90 no mercado, bebi 500ml e li 20 páginas` vira três registros, já com categoria. São regras no próprio aparelho, não IA na nuvem; o que ele não entende, ele avisa em vez de adivinhar.
- **Dinheiro:** quanto ainda dá para gastar hoje, contas fixas, cofrinhos e importação do extrato do banco em OFX ou CSV.
- **Corpo:** hábitos com um toque, fichas de treino com carga sugerida e descanso cronometrado, medidas, pedal e corrida.
- **Mente:** livros, ritmo de leitura, destaques e diário.
- **Garagem:** abastecimentos, consumo e aviso da próxima manutenção.
- **Lembretes** no horário de cada hábito e no fim do descanso, mesmo com o app fechado.

## Instalar

1. No celular (Android 10 ou mais novo), abra a [página da última versão](https://github.com/Felipe-Silva7/life-os/releases/latest) e baixe o arquivo `Life-OS.apk`.
2. Toque no arquivo. Na primeira vez, o Android pede para permitir instalações por esse navegador.
3. O Play Protect pode avisar que não conhece o app, porque ele não vem da Play Store.

Para atualizar, instale a versão nova por cima: os dados continuam.

## Seus dados

Tudo fica no aparelho. Não há servidor, conta, anúncio nem rastreamento. A internet só é usada para as imagens dos exercícios e a busca de livros.

- Todo dia o app grava uma cópia em `Documentos/LifeOS`, com banco e fotos. As 7 mais novas ficam lá mesmo se o app for desinstalado.
- **Ajustes › Enviar cópia** manda esse arquivo para o Drive, e-mail ou outro lugar. É o que protege contra perda do celular.
- **Ajustes › Restaurar de um arquivo** traz tudo de volta em outro aparelho.
- **Ajustes › Trazer dados do Life OS antigo** importa o backup do Supabase (`.gz` ou `.sql`). Fotos guardadas no Supabase não vêm nele.

Se o backup do próprio Android estiver ligado no aparelho, ele inclui o app, como faz com os demais.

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

### Gerar um APK novo

1. Suba a mudança. O GitHub Actions monta o APK e o testa num Android emulado, em modo avião.
2. Rode `npm run apk`. Ele baixa, assina e salva `Life OS.apk` nesta pasta.
3. Instale por cima do atual: os dados continuam.

A chave de assinatura fica em `C:\Users\<você>\LifeOS-chave`. **Guarde uma cópia**: sem ela o Android não aceita atualizar o app instalado.

## Créditos

- Animações dos exercícios: © [Gym visual](https://gymvisual.com/), carregadas do projeto [exercises-dataset](https://github.com/hasaneyldrm/exercises-dataset).
- Busca de livros: [Open Library](https://openlibrary.org).
- Ícones: [Lucide](https://lucide.dev). Fontes: Bricolage Grotesque e Hanken Grotesk.
