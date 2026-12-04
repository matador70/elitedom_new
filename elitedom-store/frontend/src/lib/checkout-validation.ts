export function validateDeliveryDetails(
  input: Record<string, string>,
  locale: "en" | "ar",
) {
  const ar = locale === "ar";
  const value = (name: string) => (input[name] ?? "").trim();
  const errors: Record<string, string> = {};
  if (value("fullName").length < 2)
    errors.fullName = ar
      ? "اكتب اسمًا من حرفين على الأقل."
      : "Enter a name with at least two characters.";
  if (!/^(?:[+]20|0)1[0125][0-9]{8}$/.test(value("phone")))
    errors.phone = ar
      ? "اكتب رقم موبايل مصري صحيحًا."
      : "Enter a valid Egyptian mobile number.";
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value("email")))
    errors.email = ar
      ? "اكتب بريدًا إلكترونيًا صحيحًا."
      : "Enter a valid email address.";
  if (
    value("street").length < 5 ||
    [value("area"), value("street")].join("\n").length > 500
  )
    errors.street = ar
      ? "راجع عنوان التوصيل بالتفصيل."
      : "Check the full delivery address.";
  return errors;
}
