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
    password: !values.password ? t("common.required") : null,
  };
}

export function validateRegistration(values, t) {
  const today = new Date();
  const localToday = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  const dateOfBirth = getBirthDate(values);
  const parsed = dateOfBirth ? new Date(`${dateOfBirth}T00:00:00`) : null;
  const dateError = !values.birthDay || !values.birthMonth || !values.birthYear
    ? t("common.required")
    : !dateOfBirth || Number.isNaN(parsed.getTime()) ||
        `${String(parsed.getFullYear()).padStart(4, "0")}-${String(parsed.getMonth() + 1).padStart(2, "0")}-${String(parsed.getDate()).padStart(2, "0")}` !== dateOfBirth
      ? t("register.invalidDate")
      : dateOfBirth > localToday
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

export function getBirthDate(values) {
  const { birthDay, birthMonth, birthYear } = values;
  if (!/^\d{1,2}$/.test(birthDay || "") || !/^\d{1,2}$/.test(birthMonth || "") || !/^\d{4}$/.test(birthYear || "")) return null;
  if (Number(birthYear) < 1) return null;
  return `${birthYear}-${birthMonth.padStart(2, "0")}-${birthDay.padStart(2, "0")}`;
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

export function refreshVisibleErrors(current, next) {
  let changed = false;
  const updated = { ...current };
  for (const key of Object.keys(current)) {
    if (current[key] && current[key] !== next[key]) {
      updated[key] = next[key];
      changed = true;
    }
  }
  return changed ? updated : current;
}

export function focusFirstError(errors) {
  const first = Object.keys(errors).find((key) => errors[key]);
  if (first) requestAnimationFrame(() => document.getElementById(first)?.focus());
}
