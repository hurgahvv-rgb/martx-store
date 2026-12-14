export const phonePattern = "(?!0{8})[0-9]{8}";
const validPhone = new RegExp("^" + phonePattern + "$");

export function isOrderPhone(value: unknown): value is string {
  return typeof value === "string" && validPhone.test(value);
}
