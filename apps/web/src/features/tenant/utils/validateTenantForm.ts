import type {
  IEmergencyContact,
  IEmergencyContactPayload,
  ITenant,
  ITenantPayload,
} from "../types/tenant";
import type {
  EmergencyContactFormErrors,
  IEmergencyContactFormValues,
  ITenantFormValues,
  TenantFormErrors,
} from "../types/tenantForm";

// Same rules as CreateTenantDto and CreateEmergencyContactDto in the API.
const MAX_NAME_LENGTH = 100;
const MAX_EMAIL_LENGTH = 254;
const MAX_RELATIONSHIP_LENGTH = 50;
const MAX_NOTES_LENGTH = 1000;
const PHONE_PATTERN = /^\+?[0-9()\-\s]{7,20}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const GOV_ID_LAST4_PATTERN = /^[A-Za-z0-9]{4}$/;

type TenantFormValidation =
  | { ok: true; payload: ITenantPayload }
  | { ok: false; errors: TenantFormErrors };

type EmergencyContactFormValidation =
  | { ok: true; payload: IEmergencyContactPayload }
  | { ok: false; errors: EmergencyContactFormErrors };

function validatePhone(phone: string) {
  if (!phone) return "Enter a phone number.";
  if (!PHONE_PATTERN.test(phone)) return "Enter a number like 0917 123 4567.";
  return undefined;
}

export function getTenantFormValues(tenant?: ITenant): ITenantFormValues {
  return {
    fullName: tenant?.fullName ?? "",
    phone: tenant?.phone ?? "",
    email: tenant?.email ?? "",
    govIdType: tenant?.govIdType ?? "",
    govIdLast4: tenant?.govIdLast4 ?? "",
    notes: tenant?.notes ?? "",
  };
}

export function validateTenantForm(
  values: ITenantFormValues,
): TenantFormValidation {
  const errors: TenantFormErrors = {};
  const fullName = values.fullName.trim();
  const phone = values.phone.trim();
  const email = values.email.trim();
  const govIdLast4 = values.govIdLast4.trim().toUpperCase();
  const notes = values.notes.trim();

  if (!fullName) {
    errors.fullName = "Enter the tenant's full name.";
  } else if (fullName.length > MAX_NAME_LENGTH) {
    errors.fullName = `Keep it under ${MAX_NAME_LENGTH} characters.`;
  }
  errors.phone = validatePhone(phone);
  if (
    email.length > MAX_EMAIL_LENGTH ||
    (email && !EMAIL_PATTERN.test(email))
  ) {
    errors.email = "Enter a valid email, or leave it blank.";
  }
  if (govIdLast4 && !GOV_ID_LAST4_PATTERN.test(govIdLast4)) {
    errors.govIdLast4 = "Enter exactly the last 4 letters or digits.";
  } else if (govIdLast4 && !values.govIdType) {
    errors.govIdType = "Choose which ID these characters are from.";
  }
  if (notes.length > MAX_NOTES_LENGTH) {
    errors.notes = `Keep notes under ${MAX_NOTES_LENGTH} characters.`;
  }

  if (Object.values(errors).some(Boolean)) return { ok: false, errors };

  return {
    ok: true,
    payload: {
      fullName,
      phone,
      email: email || null,
      govIdType: values.govIdType || null,
      govIdLast4: govIdLast4 || null,
      notes: notes || null,
    },
  };
}

export function getEmergencyContactFormValues(
  contact?: IEmergencyContact,
): IEmergencyContactFormValues {
  return {
    name: contact?.name ?? "",
    relationship: contact?.relationship ?? "",
    phone: contact?.phone ?? "",
  };
}

export function validateEmergencyContactForm(
  values: IEmergencyContactFormValues,
): EmergencyContactFormValidation {
  const errors: EmergencyContactFormErrors = {};
  const name = values.name.trim();
  const relationship = values.relationship.trim();
  const phone = values.phone.trim();

  if (!name) {
    errors.name = "Enter their name.";
  } else if (name.length > MAX_NAME_LENGTH) {
    errors.name = `Keep it under ${MAX_NAME_LENGTH} characters.`;
  }
  if (!relationship) {
    errors.relationship = "Say how they're related, like Mother or Friend.";
  } else if (relationship.length > MAX_RELATIONSHIP_LENGTH) {
    errors.relationship = `Keep it under ${MAX_RELATIONSHIP_LENGTH} characters.`;
  }
  errors.phone = validatePhone(phone);

  if (Object.values(errors).some(Boolean)) return { ok: false, errors };

  return { ok: true, payload: { name, relationship, phone } };
}
