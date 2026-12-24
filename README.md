<p align="center"><img src="public/icon.svg" width="88" alt=""></p>
<h1 align="center">Life OS</h1>
<p align="center">Dinheiro, corpo, mente e garagem num app só.<br>Para Android. Funciona sem internet, sem conta e sem nuvem.</p>

<p align="center">
  <a href="https://github.com/Felipe-Silva7/life-os/releases/latest/download/Life-OS.apk"><b>Baixar o APK</b></a> ·
  <a href="https://github.com/Felipe-Silva7/life-os/releases/latest/download/Life-OS-anuncio.mp4">Ver o vídeo (44 s)</a> ·
  <a href="#instalar">Como instalar</a> ·
  <a href="CONTRIBUTING.md">Como colaborar</a>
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

Precisa de um celular com **Android 10 ou mais novo**. Não há versão para iPhone.

1. No celular, toque em **[Baixar o APK](https://github.com/Felipe-Silva7/life-os/releases/latest/download/Life-OS.apk)**. Se o navegador avisar que o arquivo pode ser perigoso, é o aviso padrão para qualquer APK; confirme o download.
2. Abra o arquivo `Life-OS.apk` pela notificação ou pela pasta Downloads.
3. Na primeira vez, o Android pede permissão para instalar apps por esse navegador. Toque em **Configurações**, ative **Permitir desta fonte** e volte.
4. Toque em **Instalar**. O Play Protect pode avisar que não conhece o app, porque ele não vem da Play Store.
5. Abra o Life OS e, se quiser os lembretes, aceite as notificações.

Os nomes dos botões mudam um pouco de um aparelho para outro.

**Atualizar:** baixe a versão nova pelo mesmo link e instale por cima, sem desinstalar. Os dados continuam. O app não se atualiza sozinho.

**Baixe só por aqui.** Todas as versões, com o que mudou em cada uma, ficam em [Releases](https://github.com/Felipe-Silva7/life-os/releases).

| Se aparecer | Faça |
| --- | --- |
| "App não instalado" ao atualizar | O app instalado veio de outro lugar, com outra assinatura. Em **Ajustes › Enviar cópia**, guarde seus dados; depois desinstale, instale o APK daqui e restaure a cópia. |
| "Problema ao analisar o pacote" | O download veio incompleto ou o Android é anterior ao 10. Baixe de novo. |
| Os lembretes não chegam | Permita as notificações e tire o Life OS da economia de bateria, nas configurações do Android. |

## Seus dados

Tudo fica no aparelho. Não há servidor, conta, anúncio nem rastreamento. A internet só é usada para as imagens dos exercícios e a busca de livros.

- Todo dia o app grava uma cópia em `Documentos/LifeOS`, com banco e fotos. As 7 mais novas ficam lá mesmo se o app for desinstalado.
- **Ajustes › Enviar cópia** manda esse arquivo para o Drive, e-mail ou outro lugar. É o que protege contra perda do celular.
- **Ajustes › Restaurar de um arquivo** traz tudo de volta em outro aparelho.
- **Ajustes › Trazer dados do Life OS antigo** importa o backup do Supabase (`.gz` ou `.sql`). Fotos guardadas no Supabase não vêm nele.

Se o backup do próprio Android estiver ligado no aparelho, ele inclui o app, como faz com os demais.

## No computador (opcional)

Dê dois cliques em **Life OS.cmd** (requer Node.js 24). É uma versão separada, com dados próprios em `C:\Users\<você>\LifeOS`; ela não sincroniza com o app do celular.

## Colaborar

Achou um erro ou tem uma ideia? [Abra uma issue](https://github.com/Felipe-Silva7/life-os/issues/new/choose). Para mandar código, o caminho é fork, branch e pull request; o [guia de colaboração](CONTRIBUTING.md) mostra cada passo.

Para rodar no computador (Node.js 24 e Git):

```sh
git clone https://github.com/Felipe-Silva7/life-os.git
cd life-os
npm install
npm run build
npm run demo
```

O app abre com dados fictícios em `http://localhost:4850`.

| Documento | Para quem |
| --- | --- |
| [Guia de colaboração](CONTRIBUTING.md) | quem quer avisar de um erro, sugerir ou mandar código |
| [Como o código funciona](docs/arquitetura.md) | quem vai mexer no código |
| [Publicar uma versão](docs/publicar-versao.md) | quem mantém o projeto |

## Créditos

- Animações dos exercícios: © [Gym visual](https://gymvisual.com/), carregadas do projeto [exercises-dataset](https://github.com/hasaneyldrm/exercises-dataset).
- Busca de livros: [Open Library](https://openlibrary.org).
- Ícones: [Lucide](https://lucide.dev). Fontes: Bricolage Grotesque e Hanken Grotesk.

## Licença

O código é aberto, sob a [licença MIT](LICENSE): você pode usar, modificar e distribuir, desde que mantenha o aviso de autoria. Ela não cobre as animações dos exercícios, que são da Gym visual, nem os outros itens dos créditos, que seguem as próprias licenças.
