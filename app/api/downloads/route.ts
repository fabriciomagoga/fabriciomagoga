import { NextRequest, NextResponse } from "next/server";

const ALLOWED_HOSTS = [
  "instagram.com",
  "www.instagram.com",
  "instagr.am",
  "tiktok.com",
  "www.tiktok.com",
  "vm.tiktok.com",
  "vt.tiktok.com",
  "twitter.com",
  "www.twitter.com",
  "mobile.twitter.com",
  "x.com",
  "www.x.com",
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "youtu.be",
];

const COBALT_API_URL = process.env.COBALT_API_URL || "https://api.cobalt.tools/";

function validateSupportedUrl(rawUrl: string): URL | null {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    const hostname = parsed.hostname.toLowerCase();
    const isAllowed = ALLOWED_HOSTS.some(
      (host) => hostname === host || hostname.endsWith(`.${host}`)
    );
    return isAllowed ? parsed : null;
  } catch {
    return null;
  }
}

function detectPlatform(hostname: string): string {
  const host = hostname.toLowerCase();
  if (host.includes("instagram") || host.includes("instagr.am")) return "Instagram";
  if (host.includes("tiktok")) return "TikTok";
  if (host.includes("twitter") || host === "x.com" || host.endsWith(".x.com")) return "Twitter / X";
  if (host.includes("youtube") || host.includes("youtu.be")) return "YouTube";
  return "Desconhecido";
}

function extractYouTubeId(parsedUrl: URL): string | null {
  const host = parsedUrl.hostname.toLowerCase();
  if (host === "youtu.be") {
    return parsedUrl.pathname.slice(1).split("/")[0] || null;
  }
  const v = parsedUrl.searchParams.get("v");
  if (v) return v;
  const match = parsedUrl.pathname.match(/\/(shorts|embed|live)\/([^/?]+)/);
  return match ? match[2] : null;
}

async function requestYouTubeRapidApi(parsedUrl: URL) {
  const apiKey = process.env.RAPIDAPI_KEY;
  if (!apiKey) {
    throw new Error("RAPIDAPI_KEY não configurada no servidor.");
  }

  const videoId = extractYouTubeId(parsedUrl);
  if (!videoId) {
    throw new Error("ID do vídeo do YouTube inválido.");
  }

  const response = await fetch(
    `https://ytstream-download-youtube-videos.p.rapidapi.com/dl?id=${encodeURIComponent(videoId)}`,
    {
      headers: {
        "x-rapidapi-key": apiKey,
        "x-rapidapi-host": "ytstream-download-youtube-videos.p.rapidapi.com",
      },
    }
  );

  const data = await response.json();
  if (!response.ok || data.status === "fail") {
    throw new Error(data?.msg || "Falha ao processar vídeo do YouTube.");
  }

  return data;
}

async function requestTikWm(url: string) {
  const response = await fetch("https://www.tikwm.com/api/", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({ url }).toString(),
  });

  const data = await response.json();
  if (!response.ok || data.code !== 0 || !data.data) {
    throw new Error(data?.msg || "Falha ao processar o vídeo do TikTok.");
  }

  return data.data;
}

async function requestCobalt(url: string, downloadMode: "auto" | "audio" = "auto") {
  const response = await fetch(COBALT_API_URL, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      url,
      downloadMode,
      filenameStyle: "basic",
      alwaysProxy: true,
    }),
  });

  const data = await response.json();
  if (!response.ok || data.status === "error") {
    throw new Error(data?.error?.code || "Falha ao processar o vídeo.");
  }

  return data;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const rawUrl = typeof body?.url === "string" ? body.url : "";
    const parsedUrl = validateSupportedUrl(rawUrl);

    if (!parsedUrl) {
      return NextResponse.json(
        {
          message:
            "URL inválida ou não suportada. Use links do Instagram, TikTok, Twitter/X ou YouTube.",
        },
        { status: 400 }
      );
    }

    const platform = detectPlatform(parsedUrl.hostname);

    if (platform === "YouTube") {
      const ytData = await requestYouTubeRapidApi(parsedUrl);
      const formats = Array.isArray(ytData.formats) ? ytData.formats : [];
      const bestVideo = formats.find((f: { mimeType?: string }) =>
        f.mimeType?.includes("video/mp4")
      ) || formats[0];

      return NextResponse.json({
        title: ytData.title || "Vídeo do YouTube",
        thumbnail:
          Array.isArray(ytData.thumbnail) && ytData.thumbnail.length > 0
            ? ytData.thumbnail[ytData.thumbnail.length - 1]?.url || null
            : null,
        duration: ytData.lengthSeconds ? Number(ytData.lengthSeconds) : null,
        uploader: ytData.channelTitle || null,
        platform,
        url: parsedUrl.toString(),
        downloadUrl: bestVideo?.url || null,
      });
    }

    if (platform === "TikTok") {
      const tikData = await requestTikWm(parsedUrl.toString());
      return NextResponse.json({
        title: tikData.title || "Vídeo do TikTok",
        thumbnail: tikData.cover || null,
        duration: tikData.duration || null,
        uploader: tikData.author?.nickname || null,
        platform,
        url: parsedUrl.toString(),
        downloadUrl: tikData.play || null,
      });
    }

    const data = await requestCobalt(parsedUrl.toString(), "auto");

    const downloadUrl =
      data.url ||
      (Array.isArray(data.picker) && data.picker[0]?.url) ||
      null;

    if (!downloadUrl) {
      return NextResponse.json(
        { message: "Não foi possível gerar o link de download para este vídeo." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      title: data.filename || "Vídeo pronto para download",
      thumbnail: null,
      duration: null,
      uploader: null,
      platform,
      url: parsedUrl.toString(),
      downloadUrl,
    });
  } catch (error) {
    console.error("Erro ao buscar vídeo:", error);
    return NextResponse.json(
      {
        message:
          "Não foi possível obter os dados deste vídeo. Verifique se o link é público e válido.",
      },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  const rawUrl = request.nextUrl.searchParams.get("url") || "";
  const type = request.nextUrl.searchParams.get("type") === "audio" ? "audio" : "auto";

  const parsedUrl = validateSupportedUrl(rawUrl);
  if (!parsedUrl) {
    return NextResponse.json(
      { message: "URL inválida ou não suportada." },
      { status: 400 }
    );
  }

  try {
    const platform = detectPlatform(parsedUrl.hostname);
    let downloadUrl: string | null = null;
    let defaultFilename = "video";

    if (platform === "YouTube") {
      const ytData = await requestYouTubeRapidApi(parsedUrl);
      const formats = Array.isArray(ytData.formats) ? ytData.formats : [];
      const adaptive = Array.isArray(ytData.adaptiveFormats)
        ? ytData.adaptiveFormats
        : [];

      if (type === "audio") {
        const bestAudio = adaptive.find((f: { mimeType?: string }) =>
          f.mimeType?.includes("audio/mp4")
        ) || adaptive.find((f: { mimeType?: string }) =>
          f.mimeType?.includes("audio/")
        );
        downloadUrl = bestAudio?.url || null;
      } else {
        const bestVideo = formats.find((f: { mimeType?: string }) =>
          f.mimeType?.includes("video/mp4")
        ) || formats[0];
        downloadUrl = bestVideo?.url || null;
      }
      defaultFilename = ytData.title || "youtube_video";
    } else if (platform === "TikTok") {
      const tikData = await requestTikWm(parsedUrl.toString());
      downloadUrl = type === "audio" ? tikData.music || null : tikData.play || null;
      defaultFilename = tikData.title || "tiktok_video";
    } else {
      const data = await requestCobalt(parsedUrl.toString(), type);
      downloadUrl =
        data.url ||
        (Array.isArray(data.picker) && data.picker[0]?.url) ||
        null;
      defaultFilename = data.filename || "video";
    }

    if (!downloadUrl) {
      return NextResponse.json(
        { message: "Não foi possível gerar o link de download." },
        { status: 500 }
      );
    }

    const titleParam = request.nextUrl.searchParams.get("title") || defaultFilename;
    const safeName = titleParam.replace(/[^\w\s.-]/g, "").slice(0, 80) || "video";
    const ext = type === "audio" ? "m4a" : "mp4";
    const filename = safeName.endsWith(`.${ext}`) ? safeName : `${safeName}.${ext}`;

    if (platform === "YouTube" || downloadUrl.includes("/tunnel")) {
      return NextResponse.redirect(downloadUrl);
    }

    const fileResponse = await fetch(downloadUrl, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
      },
    });
    if (!fileResponse.ok || !fileResponse.body) {
      return NextResponse.json(
        { message: "Não foi possível baixar o arquivo da origem." },
        { status: 502 }
      );
    }

    return new NextResponse(fileResponse.body, {
      headers: {
        "Content-Type": fileResponse.headers.get("content-type") || (type === "audio" ? "audio/mp4" : "video/mp4"),
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (error) {
    console.error("Erro ao baixar vídeo:", error);
    return NextResponse.json(
      { message: "Erro ao processar o download do vídeo." },
      { status: 500 }
    );
  }
}
