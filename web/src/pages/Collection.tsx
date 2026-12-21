import { useParams, useNavigate, Link } from "react-router";
import { Clock3, Ellipsis, Heart, Pencil, Shuffle, Trash2 } from "lucide-react";
import { useState } from "react";
import { api, type Track } from "../lib/api";
import { useDominantColor } from "../lib/color";
import { formatTotal, plural } from "../lib/format";
import { queryClient, useAlbum, useArtist, useLiked, usePlaylist, useTracks } from "../lib/queries";
import { usePlayer, type PlayContext } from "../store/player";
import { useUi } from "../store/ui";
import { Cover, Mosaic } from "../components/Cover";
import { CardGrid, MediaCard, Section } from "../components/MediaCard";
import { MenuItem, useMenu } from "../components/Menu";
import { Modal, Field, inputClass, PrimaryButton } from "../components/Modal";
import { ActionBar, Hero, Page } from "../components/Page";
import { PlayButton } from "../components/PlayButton";
import { TrackList } from "../components/TrackList";

function useCollectionPlayback(tracks: Track[], context: PlayContext) {
  const isThis = usePlayer((s) => s.context?.href === context.href);
  const isPlaying = usePlayer((s) => s.isPlaying);
  const { playTracks, toggle, toggleShuffle } = usePlayer.getState();
  const shuffle = usePlayer((s) => s.shuffle);
  return {
    playing: isThis && isPlaying,
    shuffle,
    toggleShuffle,
    onPlay: () => (isThis ? toggle() : playTracks(tracks, 0, context)),
  };
}

function Actions({ tracks, context, extra }: { tracks: Track[]; context: PlayContext; extra?: React.ReactNode }) {
  const p = useCollectionPlayback(tracks, context);
  return (
    <>
      <PlayButton size="lg" playing={p.playing} onClick={p.onPlay} className={tracks.length ? "" : "opacity-50 pointer-events-none"} />
      <button type="button" aria-label="Aleatório" onClick={p.toggleShuffle} className={`hover:scale-105 ${p.shuffle ? "text-accent" : "text-muted hover:text-white"}`}>
        <Shuffle className="w-7 h-7" />
      </button>
      {extra}
    </>
  );
}

function Loading() {
  return (
    <Page>
      <div className="pt-24 px-6 animate-pulse flex gap-6 items-end">
        <div className="w-48 h-48 bg-highlight rounded-md" />
        <div className="space-y-3 flex-1">
          <div className="h-4 w-24 bg-highlight rounded" />
          <div className="h-14 w-2/3 bg-highlight rounded" />
        </div>
      </div>
    </Page>
  );
}

function NotFound({ what }: { what: string }) {
  return (
    <Page>
      <div className="pt-32 text-center">
        <h1 className="text-3xl font-bold mb-2">{what} não encontrado(a)</h1>
        <Link to="/" className="text-muted hover:underline">
          Voltar para o início
        </Link>
      </div>
    </Page>
  );
}

const Dot = () => <span className="mx-1">•</span>;

export function AlbumPage() {
  const { id = "" } = useParams();
  const { data, isLoading } = useAlbum(id);
  const color = useDominantColor(data?.coverUrl);
  if (isLoading) return <Loading />;
  if (!data) return <NotFound what="Álbum" />;
  const context = { label: data.name, href: `/album/${id}` };
  const total = data.tracks.reduce((s, t) => s + t.duration, 0);
  return (
    <Page color={color} stickyTitle={<StickyPlay tracks={data.tracks} context={context} title={data.name} />}>
      <Hero
        color={color}
        type="Álbum"
        title={data.name}
        image={<Cover src={data.coverUrl} className="w-full h-full" />}
        meta={
          <>
            <Link to={`/artist/${data.artistId}`} className="font-bold text-white hover:underline">
              {data.artist}
            </Link>
            {data.year && (
              <>
                <Dot />
                {data.year}
              </>
            )}
            <Dot />
            {plural(data.tracks.length, "música", "músicas")}, {formatTotal(total)}
          </>
        }
      />
      <ActionBar color={color}>
        <Actions tracks={data.tracks} context={context} />
      </ActionBar>
      <div className="relative px-6 pb-10">
        <TrackList tracks={data.tracks} context={context} showCover={false} showAlbum={false} numbered="trackNo" />
      </div>
    </Page>
  );
}

function StickyPlay({ tracks, context, title }: { tracks: Track[]; context: PlayContext; title: string }) {
  const p = useCollectionPlayback(tracks, context);
  return (
    <>
      <PlayButton playing={p.playing} onClick={p.onPlay} className="!w-11 !h-11" />
      <span className="text-2xl font-bold truncate">{title}</span>
    </>
  );
}

export function ArtistPage() {
  const { id = "" } = useParams();
  const { data, isLoading } = useArtist(id);
  const color = useDominantColor(data?.coverUrl);
  const [expanded, setExpanded] = useState(false);
  const playTracks = usePlayer((s) => s.playTracks);
  if (isLoading) return <Loading />;
  if (!data) return <NotFound what="Artista" />;
  const context = { label: data.name, href: `/artist/${id}` };
  const popular = data.tracks.slice(0, expanded ? 10 : 5);
  return (
    <Page color={color} stickyTitle={<StickyPlay tracks={data.tracks} context={context} title={data.name} />}>
      <Hero
        color={color}
        type="Artista"
        title={data.name}
        image={<Cover src={data.coverUrl} rounded="full" kind="artist" className="w-full h-full" />}
        meta={<>{plural(data.tracks.length, "música", "músicas")} na sua biblioteca</>}
      />
      <ActionBar color={color}>
        <Actions tracks={data.tracks} context={context} />
      </ActionBar>
      <div className="relative px-6 pb-10">
        <h2 className="text-2xl font-bold mb-4">Populares</h2>
        <TrackList tracks={popular} context={context} showArtist={false} showAlbum={false} />
        {data.tracks.length > 5 && (
          <button type="button" onClick={() => setExpanded(!expanded)} className="mt-3 px-4 text-sm font-bold text-muted hover:text-white">
            {expanded ? "Mostrar menos" : "Ver mais"}
          </button>
        )}
        <div className="mt-10">
          <Section title="Discografia">
            <CardGrid>
              {data.albums.map((a) => (
                <MediaCard
                  key={a.id}
                  to={`/album/${a.id}`}
                  title={a.name}
                  subtitle={a.year ? `${a.year} • Álbum` : "Álbum"}
                  cover={a.coverUrl}
                  onPlay={async () => {
                    const full = await api.album(a.id);
                    playTracks(full.tracks, 0, { label: a.name, href: `/album/${a.id}` });
                  }}
                />
              ))}
            </CardGrid>
          </Section>
        </div>
      </div>
    </Page>
  );
}

export function LikedPage() {
  const { data = [], isLoading } = useLiked();
  const color = "#5038a0";
  if (isLoading) return <Loading />;
  const context = { label: "Músicas Curtidas", href: "/liked" };
  return (
    <Page color={color} stickyTitle={<StickyPlay tracks={data} context={context} title="Músicas Curtidas" />}>
      <Hero
        color={color}
        type="Playlist"
        title="Músicas Curtidas"
        image={
          <div className="w-full h-full rounded-md bg-gradient-to-br from-indigo-700 via-violet-500 to-emerald-200 flex items-center justify-center">
            <Heart className="w-20 h-20" fill="white" />
          </div>
        }
        meta={<>{plural(data.length, "música", "músicas")}</>}
      />
      <ActionBar color={color}>
        <Actions tracks={data} context={context} />
      </ActionBar>
      <div className="relative px-6 pb-10">
        {data.length ? (
          <TrackList tracks={data} context={context} showAdded />
        ) : (
          <EmptyState title="As músicas que você curtir aparecem aqui" text="Salve músicas tocando no ícone de coração." />
        )}
      </div>
    </Page>
  );
}

function EmptyState({ title, text }: { title: string; text: string }) {
  return (
    <div className="py-16 text-center">
      <h3 className="text-2xl font-bold mb-2">{title}</h3>
      <p className="text-muted mb-6">{text}</p>
      <Link to="/search" className="inline-flex px-8 h-12 items-center rounded-full bg-white text-black font-bold hover:scale-105 transition">
        Encontrar músicas
      </Link>
    </div>
  );
}

export function PlaylistPage() {
  const { id = "" } = useParams();
  const { data, isLoading } = usePlaylist(id);
  const color = useDominantColor(data?.coverUrls[0], "#4b5563");
  const menu = useMenu();
  const navigate = useNavigate();
  const toast = useUi((s) => s.toast);
  const [editing, setEditing] = useState(false);
  if (isLoading) return <Loading />;
  if (!data) return <NotFound what="Playlist" />;
  const context = { label: data.name, href: `/playlist/${id}` };
  const total = data.tracks.reduce((s, t) => s + t.duration, 0);

  return (
    <Page color={color} stickyTitle={<StickyPlay tracks={data.tracks} context={context} title={data.name} />}>
      <Hero
        color={color}
        type="Playlist"
        title={data.name}
        image={
          <button type="button" onClick={() => setEditing(true)} className="block w-full h-full group relative" aria-label="Editar detalhes">
            <Mosaic urls={data.coverUrls} className="w-full h-full" />
            <span className="absolute inset-0 rounded-md bg-black/60 hidden group-hover:flex items-center justify-center">
              <Pencil className="w-12 h-12" />
            </span>
          </button>
        }
        meta={
          <>
            {data.description && <p className="w-full text-white/70 mb-1">{data.description}</p>}
            <span className="font-bold text-white">Você</span>
            <Dot />
            {plural(data.tracks.length, "música", "músicas")}
            {total > 0 && <>, {formatTotal(total)}</>}
          </>
        }
      />
      <ActionBar color={color}>
        <Actions
          tracks={data.tracks}
          context={context}
          extra={
            <button
              type="button"
              aria-label="Mais opções"
              className="text-muted hover:text-white"
              onClick={(e) =>
                menu.open(
                  e,
                  <>
                    <MenuItem icon={Pencil} onClick={() => setEditing(true)}>
                      Editar detalhes
                    </MenuItem>
                    <MenuItem
                      icon={Trash2}
                      danger
                      onClick={async () => {
                        await api.deletePlaylist(id);
                        await queryClient.invalidateQueries({ queryKey: ["playlists"] });
                        toast("Playlist excluída");
                        navigate("/");
                      }}
                    >
                      Excluir playlist
                    </MenuItem>
                  </>,
                )
              }
            >
              <Ellipsis className="w-8 h-8" />
            </button>
          }
        />
      </ActionBar>
      <div className="relative px-6 pb-10">
        {data.tracks.length ? (
          <TrackList tracks={data.tracks} context={context} showAdded playlistId={id} />
        ) : (
          <EmptyState title="Vamos começar sua playlist" text="Clique com o botão direito em qualquer música e escolha “Adicionar à playlist”." />
        )}
      </div>
      {editing && <EditPlaylist id={id} name={data.name} description={data.description} onClose={() => setEditing(false)} />}
    </Page>
  );
}

function EditPlaylist({ id, name, description, onClose }: { id: string; name: string; description: string | null; onClose: () => void }) {
  const [form, setForm] = useState({ name, description: description ?? "" });
  return (
    <Modal title="Editar detalhes" onClose={onClose}>
      <form
        className="space-y-3"
        onSubmit={async (e) => {
          e.preventDefault();
          await api.updatePlaylist(id, { name: form.name, description: form.description || null });
          queryClient.invalidateQueries({ queryKey: ["playlist", id] });
          queryClient.invalidateQueries({ queryKey: ["playlists"] });
          onClose();
        }}
      >
        <Field label="Nome">
          <input className={inputClass} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required autoFocus />
        </Field>
        <Field label="Descrição">
          <textarea className={`${inputClass} h-24 py-2 resize-none`} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Adicione uma descrição (opcional)" />
        </Field>
        <div className="flex justify-end pt-2">
          <PrimaryButton type="submit">Salvar</PrimaryButton>
        </div>
      </form>
    </Modal>
  );
}

export function LibraryPage() {
  const [sort, setSort] = useState("title");
  const { data = [], isLoading } = useTracks(sort);
  const color = "#2d4a3e";
  const context = { label: "Todas as músicas", href: "/library" };
  if (isLoading) return <Loading />;
  const total = data.reduce((s, t) => s + t.duration, 0);
  return (
    <Page color={color} stickyTitle={<StickyPlay tracks={data} context={context} title="Todas as músicas" />}>
      <Hero
        color={color}
        type="Biblioteca"
        title="Todas as músicas"
        image={
          <div className="w-full h-full rounded-md bg-gradient-to-br from-emerald-500 to-teal-900 flex items-center justify-center">
            <Clock3 className="w-20 h-20" />
          </div>
        }
        meta={
          <>
            {plural(data.length, "música", "músicas")}, {formatTotal(total)}
          </>
        }
      />
      <ActionBar color={color}>
        <Actions
          tracks={data}
          context={context}
          extra={
            <select
              aria-label="Ordenar por"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="ml-auto bg-transparent text-sm text-muted hover:text-white outline-none cursor-pointer"
            >
              <option value="title">Título</option>
              <option value="artist">Artista</option>
              <option value="album">Álbum</option>
              <option value="recent">Adicionadas recentemente</option>
              <option value="popular">Mais tocadas</option>
            </select>
          }
        />
      </ActionBar>
      <div className="relative px-6 pb-10">
        <TrackList tracks={data} context={context} showAdded />
      </div>
    </Page>
  );
}
