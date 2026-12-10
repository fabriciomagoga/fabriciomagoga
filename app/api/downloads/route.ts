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
      platform: detectPlatform(parsedUrl.hostname),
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
    const data = await requestCobalt(parsedUrl.toString(), type);
    const downloadUrl =
      data.url ||
      (Array.isArray(data.picker) && data.picker[0]?.url) ||
      null;

    if (!downloadUrl) {
      return NextResponse.json(
        { message: "Não foi possível gerar o link de download." },
        { status: 500 }
      );
    }

    return NextResponse.redirect(downloadUrl);
  } catch (error) {
    console.error("Erro ao baixar vídeo:", error);
    return NextResponse.json(
      { message: "Erro ao processar o download do vídeo." },
      { status: 500 }
    );
  }
}
