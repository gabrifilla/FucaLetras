import { useEffect, useRef } from "react";
import { Link, useSearchParams } from "react-router";
import { Play, Search as SearchIcon, X } from "lucide-react";
import { useDeferredValue } from "react";
import { api } from "../lib/api";
import { formatTime } from "../lib/format";
import { useAlbums, useArtists, useSearch, useTracks } from "../lib/queries";
import { usePlayer } from "../store/player";
import { Cover } from "../components/Cover";
import { CardGrid, MediaCard, Section } from "../components/MediaCard";
import { useMenu } from "../components/Menu";
import { Page } from "../components/Page";
import { TrackList } from "../components/TrackList";
import { TrackMenu } from "../components/TrackMenu";

const GENRE_COLORS = ["#e13300", "#1e3264", "#8400e7", "#e8115b", "#148a08", "#bc5900", "#477d95", "#af2896", "#509bf5", "#ba5d07"];

export function SearchPage() {
  const [params, setParams] = useSearchParams();
  const q = params.get("q") ?? "";
  const deferred = useDeferredValue(q);
  const { data } = useSearch(deferred);
  const { data: all = [] } = useTracks("title");
  const { data: albums = [] } = useAlbums();
  const { data: artists = [] } = useArtists();
  const input = useRef<HTMLInputElement>(null);
  const playTracks = usePlayer((s) => s.playTracks);
  const menu = useMenu();

  useEffect(() => input.current?.focus(), []);

  const genres = [...new Set(all.map((t) => t.genre).filter((g): g is string => !!g))];
  const top = data?.tracks[0];

  const bar = (
    <div className="relative w-full max-w-sm">
      <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted" />
      <input
        ref={input}
        value={q}
        onChange={(e) => setParams(e.target.value ? { q: e.target.value } : {}, { replace: true })}
        placeholder="O que você quer ouvir?"
        className="w-full h-12 rounded-full bg-highlight pl-11 pr-10 text-sm outline-none border-2 border-transparent hover:bg-[#333] focus:border-white placeholder:text-muted"
      />
      {q && (
        <button type="button" aria-label="Limpar" onClick={() => setParams({})} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-white">
          <X className="w-5 h-5" />
        </button>
      )}
    </div>
  );

  return (
    <Page topBar={bar}>
      <div className="px-6 pt-20 pb-10">
        {!q && (
          <>
            {genres.length > 0 && (
              <Section title="Navegar por gênero">
                <div className="grid grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-4">
                  {genres.map((g, i) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setParams({ q: g })}
                      className="relative h-28 rounded-lg overflow-hidden text-left p-4 text-xl font-bold hover:scale-[1.02] transition"
                      style={{ background: GENRE_COLORS[i % GENRE_COLORS.length] }}
                    >
                      {g}
                    </button>
                  ))}
                </div>
              </Section>
            )}
            <Section title="Artistas">
              <CardGrid>
                {artists.map((a) => (
                  <MediaCard key={a.id} to={`/artist/${a.id}`} title={a.name} subtitle="Artista" cover={a.coverUrl} round />
                ))}
              </CardGrid>
            </Section>
            <Section title="Álbuns">
              <CardGrid>
                {albums.map((a) => (
                  <MediaCard key={a.id} to={`/album/${a.id}`} title={a.name} subtitle={a.artist} cover={a.coverUrl} />
                ))}
              </CardGrid>
            </Section>
          </>
        )}

        {q && data && data.tracks.length === 0 && (
          <div className="pt-16 text-center">
            <h2 className="text-2xl font-bold mb-2">Nenhum resultado encontrado para “{q}”</h2>
            <p className="text-muted">Verifique a ortografia ou use menos palavras-chave.</p>
          </div>
        )}

        {q && top && data && (
          <>
            <div className="grid grid-cols-1 @3xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-6 mb-8">
              <section className="min-w-0">
                <h2 className="text-2xl font-bold mb-4">Melhor resultado</h2>
                <div
                  onContextMenu={(e) => menu.open(e, <TrackMenu track={top} />)}
                  className="group relative rounded-lg bg-white/[0.07] hover:bg-white/[0.12] p-5 transition-colors"
                >
                  <Cover src={top.coverUrl} className="w-24 h-24 shadow-xl mb-5" />
                  <div className="text-3xl font-bold line-clamp-2 mb-1">{top.title}</div>
                  <div className="text-sm text-muted">
                    Música • <Link to={`/artist/${top.artistId}`} className="text-white hover:underline">{top.artist}</Link>
                  </div>
                  <button
                    type="button"
                    aria-label={`Tocar ${top.title}`}
                    onClick={() => playTracks(data.tracks, 0, { label: `Busca: ${q}`, href: `/search?q=${q}` })}
                    className="absolute right-5 bottom-5 w-12 h-12 rounded-full bg-accent text-black flex items-center justify-center shadow-xl opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition"
                  >
                    <Play className="w-5 h-5 ml-0.5" fill="currentColor" />
                  </button>
                </div>
              </section>
              <section className="min-w-0">
                <h2 className="text-2xl font-bold mb-4">Músicas</h2>
                {data.tracks.slice(0, 4).map((t, i) => (
                  <div
                    key={t.id}
                    onDoubleClick={() => playTracks(data.tracks, i, { label: `Busca: ${q}`, href: `/search?q=${q}` })}
                    onContextMenu={(e) => menu.open(e, <TrackMenu track={t} />)}
                    className="group flex items-center gap-3 p-2 rounded-md hover:bg-white/10"
                  >
                    <div className="relative">
                      <Cover src={t.coverUrl} className="w-10 h-10 rounded" />
                      <button
                        type="button"
                        aria-label={`Tocar ${t.title}`}
                        onClick={() => playTracks(data.tracks, i, { label: `Busca: ${q}`, href: `/search?q=${q}` })}
                        className="absolute inset-0 hidden group-hover:flex items-center justify-center bg-black/50 rounded"
                      >
                        <Play className="w-4 h-4" fill="white" />
                      </button>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate">{t.title}</div>
                      <div className="truncate text-sm text-muted">{t.artist}</div>
                    </div>
                    <span className="text-sm text-muted tabular-nums">{formatTime(t.duration)}</span>
                  </div>
                ))}
              </section>
            </div>
            {data.artists.length > 0 && (
              <Section title="Artistas">
                <CardGrid>
                  {data.artists.map((a) => (
                    <MediaCard key={a.id} to={`/artist/${a.id}`} title={a.name} subtitle="Artista" cover={a.coverUrl} round onPlay={async () => {
                      const full = await api.artist(a.id);
                      playTracks(full.tracks, 0, { label: a.name, href: `/artist/${a.id}` });
                    }} />
                  ))}
                </CardGrid>
              </Section>
            )}
            {data.albums.length > 0 && (
              <Section title="Álbuns">
                <CardGrid>
                  {data.albums.map((a) => (
                    <MediaCard key={a.id} to={`/album/${a.id}`} title={a.name} subtitle={a.artist} cover={a.coverUrl} onPlay={async () => {
                      const full = await api.album(a.id);
                      playTracks(full.tracks, 0, { label: a.name, href: `/album/${a.id}` });
                    }} />
                  ))}
                </CardGrid>
              </Section>
            )}
            {data.tracks.length > 4 && (
              <Section title="Todas as músicas encontradas">
                <TrackList tracks={data.tracks} context={{ label: `Busca: ${q}`, href: `/search?q=${q}` }} />
              </Section>
            )}
          </>
        )}
      </div>
    </Page>
  );
}
