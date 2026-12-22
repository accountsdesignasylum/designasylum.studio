import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { NextResponse } from "next/server";
import {
  CV_CONTENT_TYPES,
  MAX_CV_BYTES,
  isCareersCvPathname,
} from "@/lib/careersCv";

export const runtime = "nodejs";

export async function POST(request: Request) {
  let body: HandleUploadBody;

  try {
    body = (await request.json()) as HandleUploadBody;
  } catch {
    return NextResponse.json({ error: "Invalid upload request." }, { status: 400 });
  }

  try {
    const jsonResponse = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname) => {
        if (!isCareersCvPathname(pathname)) {
          throw new Error("Invalid CV upload path.");
        }

        return {
          allowedContentTypes: [...CV_CONTENT_TYPES],
          maximumSizeInBytes: MAX_CV_BYTES,
          addRandomSuffix: true,
          tokenPayload: JSON.stringify({ kind: "careers-cv" }),
        };
      },
    });

    return NextResponse.json(jsonResponse);
  } catch (error) {
    console.error("Careers CV upload token failed", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not upload your CV." },
      { status: 400 },
    );
  }
}
