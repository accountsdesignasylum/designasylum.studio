import { NextResponse } from "next/server";
import { validWebsite } from "@/lib/formValidation";
import { validateContactLead } from "@/lib/googleSheets";

export const runtime = "nodejs";

const MAX_CV_BYTES = 10 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);

function isAllowedCv(file: File): boolean {
  if (ALLOWED_MIME_TYPES.has(file.type)) return true;
  return /\.(pdf|doc|docx)$/i.test(file.name);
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
  const cvEntry = formData.get("cv");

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

  if (!(cvEntry instanceof File) || cvEntry.size === 0) {
    return NextResponse.json(
      { ok: false, error: "Please upload your CV (.pdf, .doc, or .docx)." },
      { status: 400 },
    );
  }

  if (!isAllowedCv(cvEntry)) {
    return NextResponse.json(
      { ok: false, error: "Only .pdf, .doc, and .docx files are accepted." },
      { status: 400 },
    );
  }

  if (cvEntry.size > MAX_CV_BYTES) {
    return NextResponse.json(
      { ok: false, error: "CV file must be 10 MB or smaller." },
      { status: 400 },
    );
  }

  return NextResponse.json({ ok: true });
}
