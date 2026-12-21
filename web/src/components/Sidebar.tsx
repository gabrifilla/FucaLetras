import { useState } from "react";
import { NavLink, useNavigate } from "react-router";
import { FolderSync, House, Library, Plus, Search, Volume2 } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { api } from "../lib/api";
import { plural } from "../lib/format";
import { queryClient, refreshLibrary, useAlbums, useArtists, useLiked, usePlaylists } from "../lib/queries";
import { usePlayer } from "../store/player";
import { useUi } from "../store/ui";
import { Cover, FavoritesCover, Mosaic } from "./Cover";
import { Brand } from "./Brand";

type Filter = "playlists" | "artists" | "albums";

function NavItem({ to, icon: Icon, label }: { to: string; icon: typeof House; label: string }) {
  return (
    <NavLink
      to={to}
      end
      className={({ isActive }) => `relative flex items-center gap-4 px-3 h-11 rounded-xl font-bold transition-colors ${isActive ? "text-paper bg-elevated" : "text-muted hover:text-paper"}`}
    >
      {({ isActive }) => (
        <>
          <Icon className={`w-5 h-5 ${isActive ? "text-amber" : ""}`} strokeWidth={isActive ? 2.6 : 2} />
          <span>{label}</span>
        </>
      )}
    </NavLink>
  );
}

function LibraryItem({ to, title, subtitle, cover, round }: { to: string; title: string; subtitle: string; cover: React.ReactNode; round?: boolean }) {
  const playingHref = usePlayer((s) => (s.isPlaying ? s.context?.href : null));
  return (
    <NavLink
      to={to}
      className={({ isActive }) => `flex items-center gap-3 p-2 rounded-xl hover:bg-elevated ${isActive ? "bg-elevated ring-1 ring-line" : ""}`}
    >
      <div className={`w-12 h-12 shrink-0 ${round ? "rounded-full" : ""}`}>{cover}</div>
      <div className="min-w-0 flex-1">
        <div className={`truncate ${playingHref === to ? "text-amber font-semibold" : ""}`}>{title}</div>
        <div className="text-sm text-muted truncate">{subtitle}</div>
      </div>
      {playingHref === to && <Volume2 className="w-4 h-4 text-amber shrink-0" />}
    </NavLink>
  );
}

export function Sidebar() {
  const [filter, setFilter] = useState<Filter>("playlists");
  const { data: playlists = [] } = usePlaylists();
  const { data: liked = [] } = useLiked();
  const { data: artists = [] } = useArtists();
  const { data: albums = [] } = useAlbums();
  const navigate = useNavigate();
  const toast = useUi((s) => s.toast);

  const scan = useMutation({
    mutationFn: api.scan,
    onSuccess: (r) => {
      refreshLibrary();
      toast(r.errors.length ? `${r.total} músicas. ${r.errors.length} arquivo(s) não puderam ser lidos.` : `Biblioteca atualizada: ${r.total} músicas`);
    },
    onError: (e) => toast(`Não consegui atualizar: ${(e as Error).message}`),
  });

  const createPlaylist = async () => {
    const p = await api.createPlaylist(`Minha playlist nº ${playlists.length + 1}`);
    await queryClient.invalidateQueries({ queryKey: ["playlists"] });
    toast("Playlist criada");
    navigate(`/playlist/${p.id}`);
  };

  return (
    <aside className="flex flex-col gap-2 min-h-0 w-full">
      <nav className="bg-surface rounded-2xl px-3 py-3 space-y-1">
        <div className="pb-3 mb-1 border-b border-line/60">
          <Brand />
        </div>
        <NavItem to="/" icon={House} label="Início" />
        <NavItem to="/search" icon={Search} label="Buscar" />
      </nav>
      <div className="bg-surface rounded-2xl flex-1 min-h-0 flex flex-col">
        <div className="flex items-center justify-between px-4 pt-3 pb-2">
          <NavLink to="/library" className="flex items-center gap-3 font-display text-xl font-bold text-paper hover:text-amber">
            <Library className="w-5 h-5" />
            Sua biblioteca
          </NavLink>
          <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => scan.mutate()}
            disabled={scan.isPending}
            aria-label="Atualizar biblioteca"
            title="Procurar músicas novas na pasta"
            className="w-8 h-8 rounded-[10px] flex items-center justify-center text-muted bg-elevated hover:text-paper hover:bg-highlight"
          >
            <FolderSync className={`w-4 h-4 ${scan.isPending ? "animate-spin" : ""}`} />
          </button>
          <button
            type="button"
            onClick={createPlaylist}
            aria-label="Criar playlist"
            title="Criar playlist"
            className="w-8 h-8 rounded-[10px] flex items-center justify-center text-accent-ink bg-accent hover:bg-accent-strong"
          >
            <Plus className="w-5 h-5" />
          </button>
          </div>
        </div>
        <div className="flex gap-2 px-4 pb-2">
          {(
            [
              ["playlists", "Playlists"],
              ["artists", "Artistas"],
              ["albums", "Álbuns"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`px-3 h-8 rounded-[10px] text-sm font-semibold transition-colors ${filter === key ? "bg-amber text-ink" : "bg-elevated text-muted hover:text-paper hover:bg-highlight"}`}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="flex-1 overflow-y-auto px-2 pb-2">
          {filter === "playlists" && (
            <>
              <LibraryItem
                to="/liked"
                title="Favoritas"
                subtitle={`Playlist • ${plural(liked.length, "música", "músicas")}`}
                cover={<FavoritesCover className="w-12 h-12" />}
              />
              {playlists.map((p) => (
                <LibraryItem
                  key={p.id}
                  to={`/playlist/${p.id}`}
                  title={p.name}
                  subtitle={`Playlist • ${plural(p.trackCount, "música", "músicas")}`}
                  cover={<Mosaic urls={p.coverUrls} className="w-12 h-12" />}
                />
              ))}
            </>
          )}
          {filter === "artists" &&
            artists.map((a) => (
              <LibraryItem key={a.id} to={`/artist/${a.id}`} title={a.name} subtitle="Artista" round cover={<Cover src={a.coverUrl} rounded="full" kind="artist" className="w-12 h-12" />} />
            ))}
          {filter === "albums" &&
            albums.map((a) => (
              <LibraryItem key={a.id} to={`/album/${a.id}`} title={a.name} subtitle={`Álbum • ${a.artist}`} cover={<Cover src={a.coverUrl} className="w-12 h-12" />} />
            ))}
        </div>
      </div>
    </aside>
  );
}
