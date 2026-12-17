export const COMPANY_TYPE_OPTIONS = [
  { label: "Startup", value: "startup" },
  { label: "Enterprise", value: "enterprise" },
  { label: "Agency", value: "agency" },
];

export type ContactFieldErrors = Partial<{
  fullName: string;
  workEmail: string;
  mobileNumber: string;
  companyType: string;
  message: string;
}>;

export function validName(value: string, strict = false): boolean {
  const name = value.trim();
  if (name.length < 2) return false;
  return strict ? /^[\p{L}][\p{L}\s.'’-]*$/u.test(name) : true;
}

export function validEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

export function validMobile(value: string, minDigits = 4): boolean {
  const digits = value.replace(/\D/g, "");
  return digits.length >= minDigits && digits.length <= 15;
}

export function digitsOnly(value: string, maxDigits = 15): string {
  return value.replace(/\D/g, "").slice(0, maxDigits);
}

export function validWebsite(value: string): boolean {
  const raw = value.trim();
  if (!raw) return false;
  const withProtocol = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  try {
    const url = new URL(withProtocol);
    return url.hostname.includes(".");
  } catch {
    return false;
  }
}

export function validateContactFields(
  data: FormData,
  options: { requireMessage?: boolean; companyTypeField?: string } = {},
): ContactFieldErrors {
  const { requireMessage = false, companyTypeField = "companyType" } = options;
  const errors: ContactFieldErrors = {};

  const name = String(data.get("fullName") ?? "");
  if (!name.trim()) errors.fullName = "Please enter your full name";
  else if (!validName(name)) errors.fullName = "Please enter a valid name";

  const email = String(data.get("workEmail") ?? "");
  if (!email.trim()) errors.workEmail = "Please enter your email address";
  else if (!validEmail(email)) errors.workEmail = "Please enter a valid email address";

  const mobile = String(data.get("mobileNumber") ?? "");
  if (!mobile.trim()) errors.mobileNumber = "Please enter your mobile number";
  else if (!validMobile(mobile)) errors.mobileNumber = "Please enter a valid mobile number";

  if (!String(data.get(companyTypeField) ?? "").trim()) {
    errors.companyType = "Please select your company type";
  }

  if (requireMessage) {
    const message = String(data.get("message") ?? "");
    if (!message.trim()) {
      errors.message = "Please enter your message";
    }
  }

  return errors;
}
