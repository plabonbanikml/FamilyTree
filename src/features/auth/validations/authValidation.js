const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateEmail(value, t) {
  if (!value.trim()) return t("common.required");
  if (!EMAIL_PATTERN.test(value.trim())) return t("common.invalidEmail");
  return null;
}

export function validatePassword(value, t) {
  if (!value) return t("common.required");
  if (value.length < 8) return t("common.passwordMin");
  return null;
}

export function validateLogin(values, t) {
  return {
    email: validateEmail(values.email, t),
    password: validatePassword(values.password, t),
  };
}

export function validateRegistration(values, t) {
  const today = new Date();
  const localToday = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  const parsed = new Date(`${values.dateOfBirth}T00:00:00`);
  const dateError = !values.dateOfBirth
    ? t("common.required")
    : Number.isNaN(parsed.getTime()) ||
        `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, "0")}-${String(parsed.getDate()).padStart(2, "0")}` !== values.dateOfBirth
      ? t("register.invalidDate")
      : values.dateOfBirth > localToday
        ? t("register.futureDate")
        : null;

  return {
    firstName: values.firstName.trim() ? null : t("common.required"),
    lastName: values.lastName.trim() ? null : t("common.required"),
    email: validateEmail(values.email, t),
    dateOfBirth: dateError,
    password: validatePassword(values.password, t),
    confirmPassword: !values.confirmPassword
      ? t("common.required")
      : values.confirmPassword !== values.password
        ? t("common.passwordMismatch")
        : null,
    terms: values.terms ? null : t("register.termsRequired"),
  };
}

export function validateReset(values, t) {
  return {
    password: validatePassword(values.password, t),
    confirmPassword: !values.confirmPassword
      ? t("common.required")
      : values.confirmPassword !== values.password
        ? t("common.passwordMismatch")
        : null,
  };
}

export function validateOtp(code, t) {
  return /^\d{6}$/.test(code) ? null : t("verify.codeError");
}

export function hasErrors(errors) {
  return Object.values(errors).some(Boolean);
}

export function focusFirstError(errors) {
  const first = Object.keys(errors).find((key) => errors[key]);
  if (first) requestAnimationFrame(() => document.getElementById(first)?.focus());
}
