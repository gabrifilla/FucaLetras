import { Link } from "react-router";
import { FolderSync, Heart, Play } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { api } from "../lib/api";
import { useDominantColor } from "../lib/color";
import { greeting } from "../lib/format";
import { refreshLibrary, useAlbums, useArtists, useLibrary, useLiked, usePlaylists, useTracks } from "../lib/queries";
import { usePlayer } from "../store/player";
import { useUi } from "../store/ui";
import { Cover, Mosaic } from "../components/Cover";
import { CardGrid, MediaCard, Section } from "../components/MediaCard";
import { Page } from "../components/Page";

function Shortcut({ to, title, image, onPlay }: { to: string; title: string; image: React.ReactNode; onPlay: () => void }) {
  return (
    <Link to={to} className="group flex items-center gap-3 rounded bg-white/[0.07] hover:bg-white/[0.15] transition-colors overflow-hidden h-14 pr-2">
      <div className="w-14 h-14 shrink-0 shadow-lg">{image}</div>
      <span className="font-bold text-sm truncate flex-1">{title}</span>
      <button
        type="button"
        aria-label={`Tocar ${title}`}
        onClick={(e) => {
          e.preventDefault();
          onPlay();
        }}
        className="w-9 h-9 rounded-full bg-accent text-black items-center justify-center shadow-lg hidden group-hover:flex"
      >
        <Play className="w-4 h-4 ml-0.5" fill="currentColor" />
      </button>
    </Link>
  );
}

export function Home() {
  const { data: library } = useLibrary();
  const { data: recent = [] } = useTracks("recent");
  const { data: played = [] } = useTracks("played");
  const { data: albums = [] } = useAlbums();
  const { data: artists = [] } = useArtists();
  const { data: playlists = [] } = usePlaylists();
  const { data: liked = [] } = useLiked();
  const playTracks = usePlayer((s) => s.playTracks);
  const isPlaying = usePlayer((s) => s.isPlaying);
  const ctxHref = usePlayer((s) => s.context?.href);
  const toast = useUi((s) => s.toast);
  const featured = played[0] ?? recent[0];
  const color = useDominantColor(featured?.coverUrl, "#1e3a5f");

  const scan = useMutation({
    mutationFn: api.scan,
    onSuccess: (r) => {
      refreshLibrary();
      toast(`Biblioteca atualizada: ${r.total} músicas (${r.added} novas)`);
    },
  });

  const playAlbum = async (id: string, name: string) => {
    const a = await api.album(id);
    playTracks(a.tracks, 0, { label: name, href: `/album/${id}` });
  };
  const playArtist = async (id: string, name: string) => {
    const a = await api.artist(id);
    playTracks(a.tracks, 0, { label: name, href: `/artist/${id}` });
  };
  const playPlaylist = async (id: string, name: string) => {
    const p = await api.playlist(id);
    playTracks(p.tracks, 0, { label: name, href: `/playlist/${id}` });
  };

  const recentlyPlayedAlbums = [...new Map(played.map((t) => [t.albumId, t])).values()].slice(0, 6);
  const shortcuts = [
    ...(liked.length ? [{ key: "liked", to: "/liked", title: "Músicas Curtidas", image: <div className="w-full h-full bg-gradient-to-br from-indigo-700 via-violet-500 to-emerald-200 flex items-center justify-center"><Heart className="w-5 h-5" fill="white" /></div>, onPlay: () => playTracks(liked, 0, { label: "Músicas Curtidas", href: "/liked" }) }] : []),
    ...playlists.slice(0, 3).map((p) => ({ key: p.id, to: `/playlist/${p.id}`, title: p.name, image: <Mosaic urls={p.coverUrls} className="w-full h-full !rounded-none" />, onPlay: () => playPlaylist(p.id, p.name) })),
    ...(recentlyPlayedAlbums.length ? recentlyPlayedAlbums.map((t) => ({ key: t.albumId, to: `/album/${t.albumId}`, title: t.album, image: <Cover src={t.coverUrl} className="w-full h-full !rounded-none" />, onPlay: () => playAlbum(t.albumId, t.album) })) : albums.slice(0, 6).map((a) => ({ key: a.id, to: `/album/${a.id}`, title: a.name, image: <Cover src={a.coverUrl} className="w-full h-full !rounded-none" />, onPlay: () => playAlbum(a.id, a.name) }))),
  ].slice(0, 8);

  return (
    <Page color={color}>
      <div className="px-6 pt-20 pb-8" style={{ background: `linear-gradient(to bottom, color-mix(in srgb, ${color} 70%, #121212) 0, #121212 320px)` }}>
        <h1 className="text-3xl font-bold tracking-tight mb-5">{greeting()}</h1>

        {library && library.tracks === 0 ? (
          <div className="rounded-lg bg-white/[0.07] p-8 max-w-2xl">
            <h2 className="text-2xl font-bold mb-2">Sua biblioteca está vazia</h2>
            <p className="text-muted mb-6">
              Coloque seus arquivos de música em <code className="text-white">{library.musicDir}</code> (ou altere <code className="text-white">MUSIC_DIR</code> no arquivo <code className="text-white">.env</code>) e atualize a biblioteca.
            </p>
            <button type="button" onClick={() => scan.mutate()} disabled={scan.isPending} className="flex items-center gap-2 px-6 h-12 rounded-full bg-accent text-black font-bold hover:scale-105 transition">
              <FolderSync className={`w-5 h-5 ${scan.isPending ? "animate-spin" : ""}`} /> Procurar músicas
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 @xl:grid-cols-2 @4xl:grid-cols-4 gap-2 mb-10">
            {shortcuts.map(({ key, ...s }) => (
              <Shortcut key={key} {...s} />
            ))}
          </div>
        )}

        {recentlyPlayedAlbums.length > 0 && (
          <Section title="Tocadas recentemente">
            <CardGrid>
              {recentlyPlayedAlbums.map((t) => (
                <MediaCard key={t.albumId} to={`/album/${t.albumId}`} title={t.album} subtitle={t.albumArtist} cover={t.coverUrl} playing={isPlaying && ctxHref === `/album/${t.albumId}`} onPlay={() => playAlbum(t.albumId, t.album)} />
              ))}
            </CardGrid>
          </Section>
        )}

        {albums.length > 0 && (
          <Section title="Seus álbuns" to="/library">
            <CardGrid>
              {[...albums].sort((a, b) => b.addedAt - a.addedAt).slice(0, 12).map((a) => (
                <MediaCard key={a.id} to={`/album/${a.id}`} title={a.name} subtitle={`${a.year ? `${a.year} • ` : ""}${a.artist}`} cover={a.coverUrl} playing={isPlaying && ctxHref === `/album/${a.id}`} onPlay={() => playAlbum(a.id, a.name)} />
              ))}
            </CardGrid>
          </Section>
        )}

        {artists.length > 0 && (
          <Section title="Seus artistas" to="/library">
            <CardGrid>
              {artists.slice(0, 12).map((a) => (
                <MediaCard key={a.id} to={`/artist/${a.id}`} title={a.name} subtitle="Artista" cover={a.coverUrl} round playing={isPlaying && ctxHref === `/artist/${a.id}`} onPlay={() => playArtist(a.id, a.name)} />
              ))}
            </CardGrid>
          </Section>
        )}

        {playlists.length > 0 && (
          <Section title="Suas playlists">
            <CardGrid>
              {playlists.map((p) => (
                <MediaCard key={p.id} to={`/playlist/${p.id}`} title={p.name} subtitle={p.description || `${p.trackCount} músicas`} covers={p.coverUrls} playing={isPlaying && ctxHref === `/playlist/${p.id}`} onPlay={() => playPlaylist(p.id, p.name)} />
              ))}
            </CardGrid>
          </Section>
        )}

        {library && library.tracks > 0 && (
          <div className="mt-6 flex items-center gap-4 text-sm text-muted">
            <span>
              {library.tracks} músicas • {library.artists} artistas • {library.albums} álbuns
            </span>
            <button type="button" onClick={() => scan.mutate()} disabled={scan.isPending} className="flex items-center gap-2 font-semibold hover:text-white">
              <FolderSync className={`w-4 h-4 ${scan.isPending ? "animate-spin" : ""}`} /> Atualizar biblioteca
            </button>
          </div>
        )}
      </div>
    </Page>
  );
}
