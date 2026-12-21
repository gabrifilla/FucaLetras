# FucaLetras 2.0

Player de música com **letras sincronizadas**, com visual inspirado nos players de streaming modernos.
É a reescrita completa do TCC FucaLetras (WinForms + SQL Server), agora como aplicação web que roda em qualquer sistema.

![Tela do álbum](docs/album.png)

## O que ele faz

- **Biblioteca automática**: lê a pasta de músicas (mp3, flac, m4a, ogg, opus, wav), incluindo subpastas, e extrai título, artista, álbum, gênero, ano e capa das tags. Se o arquivo não tiver tags, usa o nome (`Artista - Música.mp3`).
- **Letras sincronizadas**: a letra rola junto com a música e você pode clicar em um verso para pular até ele. A letra vem, nessa ordem, do banco local, da tag do arquivo ou da [LRCLIB](https://lrclib.net) (base aberta e gratuita, que substitui o antigo banco `FucaLetrasWeb`).
- **Editar letra**: escreva ou cole em texto simples ou em formato LRC (`[00:12.30] verso`).
- **Editar informações da música** sem mexer no arquivo original.
- **Player completo**: tocar/pausar, próxima/anterior, aleatório, repetir (todas/uma), barra de progresso, volume, fila editável e "tocar em seguida".
- **Músicas Curtidas, playlists, páginas de álbum e artista, busca** e um painel "Tocando agora".
- Atalhos: `Espaço` toca/pausa, `Alt + ←/→` troca de música, `Shift + ↑/↓` ajusta o volume. Também responde às teclas de mídia do teclado e do sistema.
- A fila, o volume e a posição da música ficam salvos quando você fecha o navegador.

| Início | Letra |
| --- | --- |
| ![Início](docs/inicio.png) | ![Letra](docs/letra.png) |

## Como rodar

Requer **Node.js 22** ou mais novo.

```bash
npm install
npm run dev
```

Abra http://localhost:5173. As músicas de exemplo da pasta `music/` já aparecem na biblioteca.

Para usar a sua própria pasta de músicas, copie `.env.example` para `.env` e ajuste `MUSIC_DIR`:

```env
MUSIC_DIR=C:/Users/voce/Music
```

Depois de adicionar músicas novas, clique em **Atualizar biblioteca** no fim da tela inicial (ou reinicie o servidor).

### Versão de produção

```bash
npm run build
npm start          # http://localhost:4321
```

Ou com Docker:

```bash
docker build -t fucaletras .
docker run -p 4321:4321 -v /caminho/das/musicas:/music -v fucaletras-data:/data fucaletras
```

## Tecnologias

| Parte | Antes (2014) | Agora |
| --- | --- | --- |
| Interface | Windows Forms (.NET Framework) | React 19, Vite, Tailwind CSS 4, TanStack Query, Zustand |
| Áudio | NAudio / DirectSound | `<audio>` do navegador com streaming por Range e Media Session API |
| Tags | TagLib# | music-metadata |
| Banco | SQL Server + stored procedures | SQLite (better-sqlite3) com Drizzle ORM |
| Letras | Banco "FucaLetrasWeb" preenchido à mão | LRCLIB (letras sincronizadas), tags do arquivo ou edição manual |
| Servidor | — | Node.js + Hono |

## Estrutura

```
server/   API (Hono): biblioteca, streaming, letras, playlists. Testes com Vitest.
web/      Interface (React + Vite + Tailwind).
music/    Músicas de exemplo (a pasta padrão da biblioteca).
legacy/   Código original do TCC em C#/WinForms, guardado para referência.
```

## Scripts

| Comando | O que faz |
| --- | --- |
| `npm run dev` | API e interface em modo desenvolvimento |
| `npm test` | Testes da API |
| `npm run typecheck` | Checagem de tipos do servidor e da interface |
| `npm run build` | Gera a versão de produção |
| `npm start` | Sobe a versão de produção (API + interface na porta 4321) |
