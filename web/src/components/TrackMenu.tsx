import { useNavigate } from "react-router";
import { Disc3, Heart, ListEnd, ListPlus, MicVocal, Pencil, Plus, Trash2, User } from "lucide-react";
import { api, type Track } from "../lib/api";
import { queryClient, useAddToPlaylist, usePlaylists, useToggleLike } from "../lib/queries";
import { usePlayer } from "../store/player";
import { useUi } from "../store/ui";
import { MenuItem, MenuSeparator, SubMenu } from "./Menu";

export function TrackMenu({ track, playlistId }: { track: Track; playlistId?: string }) {
  const navigate = useNavigate();
  const { data: playlists = [] } = usePlaylists();
  const addToPlaylist = useAddToPlaylist();
  const like = useToggleLike();
  const ui = useUi();
  const player = usePlayer();

  return (
    <>
      <SubMenu icon={Plus} label="Adicionar à playlist">
        <MenuItem
          icon={Plus}
          onClick={async () => {
            const p = await api.createPlaylist(`${track.title} (mix)`);
            addToPlaylist.mutate({ playlistId: p.id, track, name: p.name });
            navigate(`/playlist/${p.id}`);
          }}
        >
          Nova playlist
        </MenuItem>
        {playlists.length > 0 && <MenuSeparator />}
        {playlists.map((p) => (
          <MenuItem key={p.id} onClick={() => addToPlaylist.mutate({ playlistId: p.id, track, name: p.name })}>
            {p.name}
          </MenuItem>
        ))}
      </SubMenu>
      {playlistId && (
        <MenuItem
          icon={Trash2}
          onClick={async () => {
            await api.removeFromPlaylist(playlistId, track.id);
            queryClient.invalidateQueries({ queryKey: ["playlist", playlistId] });
            queryClient.invalidateQueries({ queryKey: ["playlists"] });
            ui.toast("Removida da playlist");
          }}
        >
          Remover desta playlist
        </MenuItem>
      )}
      <MenuItem icon={Heart} onClick={() => like.mutate(track)}>
        {track.liked ? "Remover das Músicas Curtidas" : "Salvar em Músicas Curtidas"}
      </MenuItem>
      <MenuItem
        icon={ListEnd}
        onClick={() => {
          player.addToQueue(track);
          ui.toast("Adicionada à fila");
        }}
      >
        Adicionar à fila
      </MenuItem>
      <MenuItem
        icon={ListPlus}
        onClick={() => {
          player.playNext(track);
          ui.toast("Vai tocar em seguida");
        }}
      >
        Tocar em seguida
      </MenuItem>
      <MenuSeparator />
      <MenuItem icon={User} onClick={() => navigate(`/artist/${track.artistId}`)}>
        Ir para o artista
      </MenuItem>
      <MenuItem icon={Disc3} onClick={() => navigate(`/album/${track.albumId}`)}>
        Ir para o álbum
      </MenuItem>
      <MenuSeparator />
      <MenuItem icon={Pencil} onClick={() => ui.editTrack(track)}>
        Editar informações
      </MenuItem>
      <MenuItem icon={MicVocal} onClick={() => ui.editLyrics(track)}>
        Editar letra
      </MenuItem>
    </>
  );
}
