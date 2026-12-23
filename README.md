# Life OS

Dinheiro, corpo, mente e garagem num app só, que roda no seu computador. Não usa nuvem nem conta.

## Abrir

Dê dois cliques em **Life OS.cmd**. Ele abre o app numa janela do Chrome e deixa uma janela preta minimizada: ela é o servidor, e fechá-la desliga o app. Requer Node.js 24 ou mais novo.

## Onde ficam os dados

Em `C:\Users\<você>\LifeOS`, fora desta pasta:

- `lifeos.db`: o banco (SQLite)
- `backups`: uma cópia por dia, com restauração em Ajustes
- `arquivos`: fotos e notas fiscais. As cópias diárias não incluem esta pasta; a opção "Cópia em outra pasta" inclui.

Defina `LIFEOS_DATA_DIR` para usar outro lugar.

## Dados do Life OS antigo

Baixe o backup do projeto no painel do Supabase (`.gz` ou `.sql`) e envie em **Ajustes › Trazer dados do Life OS antigo**. Enviar o mesmo arquivo duas vezes não duplica nada. Fotos guardadas no Supabase não vêm no backup.

## Celular

Em **Ajustes › Acesso pelo celular**, ligue e leia o código QR. Funciona na mesma rede Wi-Fi, com o computador ligado. A conexão não é criptografada, então use só em redes de confiança.

## Desenvolvimento

| Comando | O que faz |
| --- | --- |
| `npm run dev` | servidor e interface com recarga automática |
| `npm run demo` | app com dados fictícios numa pasta temporária, em `localhost:4850` |
| `npm test` | testes |
| `npm run build` | confere os tipos e monta a interface em `dist` (necessário após mudar `src`) |

- `shared/`: regras puras (datas, dinheiro, treino, leitura, veículos, interpretação de frases). `entities.ts` define as tabelas uma vez e gera SQL, validação e tipos.
- `server/`: HTTP e SQLite, sem dependências externas.
- `src/`: interface em React.

Dinheiro é sempre inteiro em centavos, e datas são texto `AAAA-MM-DD` no fuso local.
