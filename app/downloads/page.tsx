"use client";

import { useState } from "react";
import {
  Download,
  Link2,
  Loader2,
  Music,
  Video,
  AlertCircle,
  ClipboardPaste,
  X,
} from "lucide-react";

interface MediaInfo {
  title: string;
  thumbnail: string | null;
  duration: number | null;
  uploader: string | null;
  platform: string;
  url: string;
}

const PLATFORMS = [
  { name: "Instagram", dot: "bg-pink-500" },
  { name: "TikTok", dot: "bg-cyan-400" },
  { name: "Twitter / X", dot: "bg-zinc-300" },
  { name: "YouTube", dot: "bg-red-500" },
];

function formatDuration(seconds: number | null): string {
  if (!seconds || seconds <= 0) return "";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export default function DownloadsPage() {
  const [url, setUrl] = useState("");
  const [mediaInfo, setMediaInfo] = useState<MediaInfo | null>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  async function handlePaste() {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        setUrl(text.trim());
        setErrorMessage("");
      }
    } catch {
      // Clipboard permission denied or unavailable
    }
  }

  function handleClear() {
    setUrl("");
    setMediaInfo(null);
    setErrorMessage("");
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!url.trim()) return;

    setIsLoading(true);
    setMediaInfo(null);
    setErrorMessage("");

    try {
      const response = await fetch("/api/downloads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });

      const data = await response.json();

      if (response.ok) {
        setMediaInfo(data);
      } else {
        setErrorMessage(data.message || "Não foi possível processar este link.");
      }
    } catch {
      setErrorMessage("Erro de conexão com o servidor.");
    } finally {
      setIsLoading(false);
    }
  }

  function getDownloadHref(type: "video" | "audio") {
    if (!mediaInfo) return "#";
    const params = new URLSearchParams({
      url: mediaInfo.url,
      type,
      title: mediaInfo.title,
    });
    return `/api/downloads?${params.toString()}`;
  }

  return (
    <div className="bg-[#030303] text-[#fafafa] min-h-screen flex items-center justify-center p-6">
      <style jsx global>{`
        body {
          font-family: "Inter", sans-serif;
          -webkit-font-smoothing: antialiased;
        }
        .v0-card {
          border: 1px solid rgba(255, 255, 255, 0.08);
          background: #09090b;
        }
        .v0-input {
          background: #050507;
          border: 1px solid #27272a;
        }
        .v0-button {
          background: #fafafa;
          color: #09090b;
        }
        .v0-button:hover:not(:disabled) {
          background: #e4e4e7;
        }
      `}</style>

      <div className="w-full max-w-lg space-y-6">
        <div className="space-y-3 text-center">
          <h1 className="text-3xl font-semibold tracking-tighter">
            Media Downloader
          </h1>
          <p className="text-zinc-400 text-sm">
            Cole o link abaixo para baixar em vídeo ou áudio.
          </p>
          <div className="flex items-center justify-center gap-2 pt-1 flex-wrap">
            {PLATFORMS.map((platform) => (
              <span
                key={platform.name}
                className="inline-flex items-center gap-1.5 text-xs px-3 py-1 rounded-full border border-zinc-800/90 bg-zinc-900/50 text-zinc-300"
              >
                <span className={`w-1.5 h-1.5 rounded-full ${platform.dot}`} />
                {platform.name}
              </span>
            ))}
          </div>
        </div>

        <div className="v0-card rounded-2xl p-6 space-y-5 shadow-2xl">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <label
                htmlFor="media-url"
                className="text-xs font-medium text-zinc-400 uppercase tracking-wider flex items-center gap-1.5"
              >
                <Link2 className="w-3.5 h-3.5" />
                Link da mídia
              </label>
              <div className="relative flex items-center">
                <input
                  id="media-url"
                  type="url"
                  required
                  placeholder="https://..."
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  className="v0-input w-full rounded-xl pl-3.5 pr-20 py-3 text-sm text-[#fafafa] placeholder:text-zinc-600 focus:outline-none focus:border-zinc-500 transition-colors"
                />
                <div className="absolute right-2 flex items-center gap-1">
                  {url ? (
                    <button
                      type="button"
                      onClick={handleClear}
                      title="Limpar"
                      className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/70 transition-colors"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handlePaste}
                      title="Colar link"
                      className="px-2.5 py-1 rounded-lg text-xs font-medium text-zinc-300 bg-zinc-800/80 hover:bg-zinc-700/80 transition-colors flex items-center gap-1"
                    >
                      <ClipboardPaste className="w-3.5 h-3.5" />
                      Colar
                    </button>
                  )}
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading || !url.trim()}
              className="v0-button w-full rounded-xl py-3 px-4 text-sm font-medium transition-colors flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Processando...
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" />
                  Preparar download
                </>
              )}
            </button>
          </form>

          {errorMessage && (
            <div className="flex items-start gap-2.5 rounded-xl border border-red-900/50 bg-red-950/30 p-3.5 text-sm text-red-400">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {mediaInfo && (
            <div className="border-t border-zinc-800/80 pt-5 space-y-4">
              <div className="flex gap-3.5 items-start">
                {mediaInfo.thumbnail && (
                  <img
                    src={mediaInfo.thumbnail}
                    alt={mediaInfo.title}
                    className="w-24 h-16 object-cover rounded-lg border border-zinc-800 shrink-0 bg-zinc-900"
                  />
                )}
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-zinc-800 text-zinc-200">
                      {mediaInfo.platform}
                    </span>
                    {mediaInfo.duration && (
                      <span className="text-xs text-zinc-500">
                        {formatDuration(mediaInfo.duration)}
                      </span>
                    )}
                  </div>
                  <p className="text-sm font-medium text-zinc-100 line-clamp-2">
                    {mediaInfo.title}
                  </p>
                  {mediaInfo.uploader && (
                    <p className="text-xs text-zinc-500 truncate">
                      {mediaInfo.uploader}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <a
                  href={getDownloadHref("video")}
                  className="v0-button rounded-xl py-2.5 px-3 text-sm font-medium transition-colors flex items-center justify-center gap-2"
                >
                  <Video className="w-4 h-4" />
                  Baixar Vídeo
                </a>
                <a
                  href={getDownloadHref("audio")}
                  className="rounded-xl py-2.5 px-3 text-sm font-medium border border-zinc-800 bg-zinc-900/80 hover:bg-zinc-800 text-zinc-200 transition-colors flex items-center justify-center gap-2"
                >
                  <Music className="w-4 h-4" />
                  Baixar Áudio
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
