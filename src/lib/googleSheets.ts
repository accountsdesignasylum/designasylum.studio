import { readFileSync } from "node:fs";
import { JWT } from "google-auth-library";
import { isCountryDialCode } from "@/data/countryDialCodes";

type ServiceAccount = {
  client_email: string;
  private_key: string;
};

const COMPANY_LABELS: Record<string, string> = {
  startup: "Startup",
  enterprise: "Enterprise",
  agency: "Agency",
};

export function formatCompanyType(value: string): string {
  const trimmed = value.trim();
  const normalized = trimmed.toLowerCase();
  return COMPANY_LABELS[normalized] ?? COMPANY_LABELS[trimmed] ?? trimmed;
}

export type ContactLead = {
  fullName: string;
  workEmail: string;
  countryCode: string;
  mobileNumber: string;
  companyType: string;
  message: string;
};

export type ContactLeadResult =
  | { ok: true; lead: ContactLead }
  | { ok: false; error: string; status: number };

function loadServiceAccount(): ServiceAccount {
  const inline = process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
  if (inline) {
    const parsed = JSON.parse(inline) as ServiceAccount;
    return normalizeAccount(parsed);
  }

  const filePath = process.env.GOOGLE_SERVICE_ACCOUNT_PATH;
  if (filePath) {
    const parsed = JSON.parse(readFileSync(filePath, "utf8")) as ServiceAccount;
    return normalizeAccount(parsed);
  }

  throw new Error("Google service account is not configured.");
}

function normalizeAccount(parsed: ServiceAccount): ServiceAccount {
  if (!parsed.client_email || !parsed.private_key) {
    throw new Error("Google service account JSON is missing client_email or private_key.");
  }

  return {
    client_email: parsed.client_email,
    private_key: parsed.private_key.replace(/\\n/g, "\n"),
  };
}

function sheetsConfig() {
  const spreadsheetId = process.env.GOOGLE_SHEETS_SPREADSHEET_ID?.trim();
  const sheetName = process.env.GOOGLE_SHEETS_SHEET_NAME?.trim() || "Sheet1";

  if (!spreadsheetId) {
    throw new Error("GOOGLE_SHEETS_SPREADSHEET_ID is not set.");
  }

  return { spreadsheetId, sheetName };
}

function careersSheetsConfig() {
  const spreadsheetId = process.env.GOOGLE_SHEETS_CAREERS_SPREADSHEET_ID?.trim();
  const sheetName = process.env.GOOGLE_SHEETS_CAREERS_SHEET_NAME?.trim() || "Sheet1";

  if (!spreadsheetId) {
    throw new Error("GOOGLE_SHEETS_CAREERS_SPREADSHEET_ID is not set.");
  }

  return { spreadsheetId, sheetName };
}

export function validateContactLead(
  input: Partial<ContactLead> & { interest?: string },
): ContactLeadResult {
  const fullName = input.fullName?.trim() ?? "";
  const workEmail = input.workEmail?.trim() ?? "";
  const countryCode = input.countryCode?.trim() ?? "";
  const mobileNumber = input.mobileNumber?.trim() ?? "";
  const companyType = (input.companyType ?? input.interest)?.trim() ?? "";
  const message = input.message?.trim() ?? "";

  if (!fullName || !workEmail || !mobileNumber || !companyType) {
    return { ok: false, error: "Please fill in every required field.", status: 400 };
  }

  if (fullName.length > 120 || workEmail.length > 254 || companyType.length > 120 || message.length > 4000) {
    return { ok: false, error: "One of the fields is too long.", status: 400 };
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(workEmail)) {
    return { ok: false, error: "Enter a valid work email.", status: 400 };
  }

  if (!isCountryDialCode(countryCode)) {
    return { ok: false, error: "Select a country code.", status: 400 };
  }

  const digits = mobileNumber.replace(/\D/g, "");
  if (digits.length < 4 || digits.length > 15) {
    return { ok: false, error: "Enter a valid mobile number.", status: 400 };
  }

  const formattedCompanyType = formatCompanyType(companyType);

  return {
    ok: true,
    lead: {
      fullName,
      workEmail,
      countryCode,
      mobileNumber: digits,
      companyType: formattedCompanyType,
      message,
    },
  };
}

async function sheetsAccessToken(): Promise<string> {
  const account = loadServiceAccount();
  const auth = new JWT({
    email: account.client_email,
    key: account.private_key,
    scopes: ["https://www.googleapis.com/auth/spreadsheets"],
  });

  const { token } = await auth.getAccessToken();
  if (!token) {
    throw new Error("Could not get a Google access token.");
  }

  return token;
}

async function appendSheetRow(
  spreadsheetId: string,
  range: string,
  values: string[],
): Promise<void> {
  const token = await sheetsAccessToken();
  const url = new URL(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(range)}:append`,
  );
  // RAW so values like "+91 9…" stay as text instead of becoming formulas.
  url.searchParams.set("valueInputOption", "RAW");
  url.searchParams.set("insertDataOption", "INSERT_ROWS");

  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      values: [values],
    }),
  });

  if (!response.ok) {
    const detail = await response.text();
    console.error("Google Sheets append failed", response.status, detail);
    throw new Error("Google Sheets append failed.");
  }
}

export async function appendContactLead(lead: ContactLead): Promise<void> {
  const { spreadsheetId, sheetName } = sheetsConfig();
  await appendSheetRow(spreadsheetId, `${sheetName}!A:E`, [
    lead.fullName,
    lead.workEmail,
    `${lead.countryCode} ${lead.mobileNumber}`,
    formatCompanyType(lead.companyType),
    lead.message,
  ]);
}

export type CareersApplication = {
  fullName: string;
  workEmail: string;
  countryCode: string;
  mobileNumber: string;
  interest: string;
  portfolio: string;
  cvUrl: string;
  about: string;
};

export async function appendCareersApplication(application: CareersApplication): Promise<void> {
  const { spreadsheetId, sheetName } = careersSheetsConfig();
  await appendSheetRow(spreadsheetId, `${sheetName}!A:G`, [
    application.fullName,
    application.workEmail,
    `${application.countryCode} ${application.mobileNumber}`,
    application.interest,
    application.portfolio,
    application.cvUrl,
    application.about,
  ]);
}
