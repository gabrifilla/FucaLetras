import { useState } from "react";
import { NavLink, useNavigate } from "react-router";
import { Heart, House, Library, Plus, Search, Volume2 } from "lucide-react";
import { api } from "../lib/api";
import { plural } from "../lib/format";
import { queryClient, useAlbums, useArtists, useLiked, usePlaylists } from "../lib/queries";
import { usePlayer } from "../store/player";
import { useUi } from "../store/ui";
import { Cover, Mosaic } from "./Cover";

type Filter = "playlists" | "artists" | "albums";

function NavItem({ to, icon: Icon, label }: { to: string; icon: typeof House; label: string }) {
  return (
    <NavLink
      to={to}
      end
      className={({ isActive }) => `flex items-center gap-5 px-3 h-10 font-bold transition-colors ${isActive ? "text-white" : "text-muted hover:text-white"}`}
    >
      {({ isActive }) => (
        <>
          <Icon className="w-6 h-6" strokeWidth={isActive ? 2.6 : 2} />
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
      className={({ isActive }) => `flex items-center gap-3 p-2 rounded-md hover:bg-white/[0.07] ${isActive ? "bg-white/10" : ""}`}
    >
      <div className={`w-12 h-12 shrink-0 ${round ? "rounded-full" : ""}`}>{cover}</div>
      <div className="min-w-0 flex-1">
        <div className={`truncate ${playingHref === to ? "text-accent" : ""}`}>{title}</div>
        <div className="text-sm text-muted truncate">{subtitle}</div>
      </div>
      {playingHref === to && <Volume2 className="w-4 h-4 text-accent shrink-0" />}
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

  const createPlaylist = async () => {
    const p = await api.createPlaylist(`Minha playlist nº ${playlists.length + 1}`);
    await queryClient.invalidateQueries({ queryKey: ["playlists"] });
    toast("Playlist criada");
    navigate(`/playlist/${p.id}`);
  };

  return (
    <aside className="flex flex-col gap-2 min-h-0 w-full">
      <nav className="bg-surface rounded-lg px-3 py-2">
        <NavItem to="/" icon={House} label="Início" />
        <NavItem to="/search" icon={Search} label="Buscar" />
      </nav>
      <div className="bg-surface rounded-lg flex-1 min-h-0 flex flex-col">
        <div className="flex items-center justify-between px-4 pt-3 pb-2">
          <NavLink to="/library" className="flex items-center gap-3 font-bold text-muted hover:text-white">
            <Library className="w-6 h-6" />
            Sua Biblioteca
          </NavLink>
          <button
            type="button"
            onClick={createPlaylist}
            aria-label="Criar playlist"
            title="Criar playlist"
            className="w-8 h-8 rounded-full flex items-center justify-center text-muted hover:text-white hover:bg-white/10"
          >
            <Plus className="w-5 h-5" />
          </button>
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
              className={`px-3 h-8 rounded-full text-sm transition-colors ${filter === key ? "bg-white text-black" : "bg-white/[0.07] hover:bg-white/10"}`}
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
                title="Músicas Curtidas"
                subtitle={`Playlist • ${plural(liked.length, "música", "músicas")}`}
                cover={
                  <div className="w-12 h-12 rounded-md bg-gradient-to-br from-indigo-700 via-violet-500 to-emerald-200 flex items-center justify-center">
                    <Heart className="w-5 h-5" fill="white" />
                  </div>
                }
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
