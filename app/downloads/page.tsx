"use client";

import { useState } from "react";
import { Download, Link2, Loader2, Music, Video, AlertCircle } from "lucide-react";

interface VideoInfo {
  title: string;
  thumbnail: string | null;
  duration: number | null;
  uploader: string | null;
  platform: string;
  url: string;
}

function formatDuration(seconds: number | null): string {
  if (!seconds || seconds <= 0) return "";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export default function DownloadsPage() {
  const [url, setUrl] = useState("");
  const [videoInfo, setVideoInfo] = useState<VideoInfo | null>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!url.trim()) return;

    setIsLoading(true);
    setVideoInfo(null);
    setErrorMessage("");

    try {
      const response = await fetch("/api/downloads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });

      const data = await response.json();

      if (response.ok) {
        setVideoInfo(data);
      } else {
        setErrorMessage(data.message || "Erro ao buscar vídeo.");
      }
    } catch {
      setErrorMessage("Erro de conexão com o servidor.");
    } finally {
      setIsLoading(false);
    }
  }

  function getDownloadHref(type: "video" | "audio") {
    if (!videoInfo) return "#";
    const params = new URLSearchParams({
      url: videoInfo.url,
      type,
      title: videoInfo.title,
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
          border: 1px solid rgba(255, 255, 255, 0.1);
          background: #09090b;
        }
        .v0-input {
          background: #09090b;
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
        <div className="space-y-2 text-center">
          <h1 className="text-3xl font-semibold tracking-tighter">
            Video Downloader
          </h1>
          <p className="text-zinc-400 text-sm">
            Baixe vídeos do Instagram, TikTok, Twitter/X e YouTube.
          </p>
          <div className="flex items-center justify-center gap-2 pt-1 flex-wrap">
            {["Instagram", "TikTok", "Twitter / X", "YouTube"].map((platform) => (
              <span
                key={platform}
                className="text-[11px] px-2.5 py-0.5 rounded-full border border-zinc-800 bg-zinc-900/60 text-zinc-400"
              >
                {platform}
              </span>
            ))}
          </div>
        </div>

        <div className="v0-card rounded-xl p-6 space-y-5 shadow-2xl">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <label
                htmlFor="video-url"
                className="text-xs font-medium text-zinc-400 uppercase tracking-wider flex items-center gap-1.5"
              >
                <Link2 className="w-3.5 h-3.5" />
                Link do vídeo
              </label>
              <input
                id="video-url"
                type="url"
                required
                placeholder="https://www.instagram.com/reel/..."
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                className="v0-input w-full rounded-lg px-3.5 py-2.5 text-sm text-[#fafafa] placeholder:text-zinc-600 focus:outline-none focus:border-zinc-500 transition-colors"
              />
            </div>

            <button
              type="submit"
              disabled={isLoading || !url.trim()}
              className="v0-button w-full rounded-lg py-2.5 px-4 text-sm font-medium transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Buscando vídeo...
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" />
                  Buscar vídeo
                </>
              )}
            </button>
          </form>

          {errorMessage && (
            <div className="flex items-start gap-2.5 rounded-lg border border-red-900/50 bg-red-950/30 p-3 text-sm text-red-400">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {videoInfo && (
            <div className="border-t border-zinc-800 pt-5 space-y-4">
              <div className="flex gap-3.5 items-start">
                {videoInfo.thumbnail && (
                  <img
                    src={videoInfo.thumbnail}
                    alt={videoInfo.title}
                    className="w-24 h-16 object-cover rounded-md border border-zinc-800 shrink-0 bg-zinc-900"
                  />
                )}
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-zinc-800 text-zinc-300">
                      {videoInfo.platform}
                    </span>
                    {videoInfo.duration && (
                      <span className="text-xs text-zinc-500">
                        {formatDuration(videoInfo.duration)}
                      </span>
                    )}
                  </div>
                  <p className="text-sm font-medium text-zinc-100 line-clamp-2">
                    {videoInfo.title}
                  </p>
                  {videoInfo.uploader && (
                    <p className="text-xs text-zinc-500 truncate">
                      {videoInfo.uploader}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <a
                  href={getDownloadHref("video")}
                  className="v0-button rounded-lg py-2.5 px-3 text-sm font-medium transition-colors flex items-center justify-center gap-2"
                >
                  <Video className="w-4 h-4" />
                  Baixar Vídeo
                </a>
                <a
                  href={getDownloadHref("audio")}
                  className="rounded-lg py-2.5 px-3 text-sm font-medium border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 transition-colors flex items-center justify-center gap-2"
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
