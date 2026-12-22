import { head } from "@vercel/blob";
import { NextResponse } from "next/server";
import { validWebsite } from "@/lib/formValidation";
import {
  CV_CONTENT_TYPES,
  MAX_CV_BYTES,
  isCareersCvUrl,
} from "@/lib/careersCv";
import {
  appendCareersApplication,
  validateContactLead,
} from "@/lib/googleSheets";

export const runtime = "nodejs";

const CV_CONTENT_TYPE_SET = new Set<string>(CV_CONTENT_TYPES);

async function verifiedCvUrl(cvUrl: string): Promise<string | null> {
  if (!isCareersCvUrl(cvUrl)) return null;

  try {
    const metadata = await head(cvUrl);
    if (metadata.size <= 0 || metadata.size > MAX_CV_BYTES) return null;
    if (
      metadata.contentType &&
      !CV_CONTENT_TYPE_SET.has(metadata.contentType) &&
      metadata.contentType !== "application/octet-stream"
    ) {
      return null;
    }
    if (!isCareersCvUrl(metadata.url) && !isCareersCvUrl(cvUrl)) return null;
    return metadata.url || cvUrl;
  } catch (error) {
    console.error("Careers CV lookup failed", error);
    return null;
  }
}

export async function POST(request: Request) {
  let formData: FormData;

  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid multipart form request." },
      { status: 400 },
    );
  }

  const fullName = String(formData.get("fullName") ?? "");
  const workEmail = String(formData.get("workEmail") ?? "");
  const countryCode = String(formData.get("countryCode") ?? "");
  const mobileNumber = String(formData.get("mobileNumber") ?? "");
  const interest = String(formData.get("interest") ?? "");
  const portfolio = String(formData.get("portfolio") ?? "").trim();
  const about = String(formData.get("about") ?? "").trim();
  const cvUrl = String(formData.get("cvUrl") ?? "").trim();

  const validated = validateContactLead({
    fullName,
    workEmail,
    countryCode,
    mobileNumber,
    companyType: interest,
    interest,
    message: about,
  });

  if (!validated.ok) {
    return NextResponse.json(
      { ok: false, error: validated.error },
      { status: validated.status },
    );
  }

  if (!validWebsite(portfolio)) {
    return NextResponse.json(
      { ok: false, error: "Please enter a valid portfolio or website URL." },
      { status: 400 },
    );
  }

  if (!cvUrl) {
    return NextResponse.json(
      { ok: false, error: "Please upload your CV (.pdf, .doc, or .docx)." },
      { status: 400 },
    );
  }

  const storedCvUrl = await verifiedCvUrl(cvUrl);
  if (!storedCvUrl) {
    return NextResponse.json(
      { ok: false, error: "Please upload a valid CV (.pdf, .doc, or .docx)." },
      { status: 400 },
    );
  }

  try {
    await appendCareersApplication({
      fullName: validated.lead.fullName,
      workEmail: validated.lead.workEmail,
      countryCode: validated.lead.countryCode,
      mobileNumber: validated.lead.mobileNumber,
      interest: validated.lead.companyType,
      portfolio,
      cvUrl: storedCvUrl,
      about: validated.lead.message,
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Careers application submit failed", error);
    return NextResponse.json(
      { ok: false, error: "Could not submit your application. Please try again." },
      { status: 500 },
    );
  }
}
