import { useEffect } from "react";
import { BrowserRouter, Route, Routes } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "./lib/queries";
import { usePlayer } from "./store/player";
import { MenuProvider } from "./components/Menu";
import { Sidebar } from "./components/Sidebar";
import { PlayerBar } from "./components/PlayerBar";
import { RightPanel } from "./components/RightPanel";
import { Dialogs, Toasts } from "./components/Dialogs";
import { Home } from "./pages/Home";
import { SearchPage } from "./pages/Search";
import { LyricsPage } from "./pages/Lyrics";
import { AlbumPage, ArtistPage, LibraryPage, LikedPage, PlaylistPage } from "./pages/Collection";
import { useUi } from "./store/ui";

function useKeyboardShortcuts() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (el.closest("input, textarea, select, [contenteditable]")) return;
      const p = usePlayer.getState();
      if (e.code === "Space") {
        e.preventDefault();
        p.toggle();
      } else if (e.altKey && e.key === "ArrowRight") p.next();
      else if (e.altKey && e.key === "ArrowLeft") p.previous();
      else if (e.shiftKey && e.key === "ArrowUp") p.setVolume(Math.min(1, p.volume + 0.1));
      else if (e.shiftKey && e.key === "ArrowDown") p.setVolume(Math.max(0, p.volume - 0.1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}

function Layout() {
  useKeyboardShortcuts();
  const panel = useUi((s) => s.rightPanel);
  return (
    <div className="h-full flex flex-col p-2 gap-2">
      <div className={`flex-1 min-h-0 grid gap-2 ${panel ? "grid-cols-[300px_1fr_340px]" : "grid-cols-[300px_1fr]"}`}>
        <Sidebar />
        <main className="min-w-0 min-h-0">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/library" element={<LibraryPage />} />
            <Route path="/liked" element={<LikedPage />} />
            <Route path="/lyrics" element={<LyricsPage />} />
            <Route path="/album/:id" element={<AlbumPage />} />
            <Route path="/artist/:id" element={<ArtistPage />} />
            <Route path="/playlist/:id" element={<PlaylistPage />} />
            <Route path="*" element={<Home />} />
          </Routes>
        </main>
        <RightPanel />
      </div>
      <PlayerBar />
      <Dialogs />
      <Toasts />
    </div>
  );
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <MenuProvider>
          <Layout />
        </MenuProvider>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
