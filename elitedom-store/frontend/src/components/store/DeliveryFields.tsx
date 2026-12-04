import type { StoreLocale } from "@/components/store/StoreHeader";
import { EGYPT_GOVERNORATES } from "@/lib/checkout-regions";
export function DeliveryFields({
  locale,
  governorate,
  onGovernorateChange,
  disabled,
  errors,
  onFieldInput,
}: {
  locale: StoreLocale;
  governorate: string;
  onGovernorateChange: (value: string) => void;
  disabled: boolean;
  errors: Record<string, string>;
  onFieldInput: (name: string) => void;
}) {
  const ar = locale === "ar";
  const fields = [
    {
      name: "fullName",
      label: ar ? "الاسم بالكامل" : "Full name",
      autoComplete: "name",
      minLength: 2,
      maxLength: 128,
      required: true,
    },
    {
      name: "phone",
      label: ar ? "رقم الموبايل" : "Mobile number",
      autoComplete: "tel",
      type: "tel",
      pattern: "(?:[+]20|0)1[0125][0-9]{8}",
      maxLength: 20,
      required: true,
    },
    {
      name: "email",
      label: ar ? "البريد الإلكتروني" : "Email address",
      autoComplete: "email",
      type: "email",
      maxLength: 254,
      required: true,
    },
    {
      name: "area",
      label: ar ? "المنطقة" : "Area / district",
      autoComplete: "address-level2",
      maxLength: 80,
    },
    {
      name: "street",
      label: ar ? "العنوان بالتفصيل" : "Full delivery address",
      autoComplete: "street-address",
      minLength: 5,
      maxLength: 400,
      required: true,
    },
    {
      name: "notes",
      label: ar ? "ملاحظات (اختياري)" : "Notes (optional)",
      maxLength: 1000,
    },
  ];
  return (
    <fieldset
      disabled={disabled}
      onInput={(event) => onFieldInput((event.target as HTMLInputElement).name)}
    >
      {fields.map((field, index) => (
        <div key={field.name}>
          {index === 3 ? (
            <label>
              {ar ? "المحافظة" : "Governorate"}
              <select
                name="governorate"
                autoComplete="address-level1"
                value={governorate}
                required
                onChange={(event) => onGovernorateChange(event.target.value)}
              >
                <option value="">
                  {ar ? "اختر المحافظة" : "Select governorate"}
                </option>
                {EGYPT_GOVERNORATES.map(([value, en, arabic]) => (
                  <option key={value} value={value}>
                    {ar ? arabic : en}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          <label>
            {field.label}
            <input
              name={field.name}
              autoComplete={field.autoComplete}
              type={field.type ?? "text"}
              minLength={field.minLength}
              maxLength={field.maxLength}
              required={field.required}
              pattern={field.pattern}
              dir={
                field.name === "phone" || field.name === "email"
                  ? "ltr"
                  : "auto"
              }
              aria-invalid={Boolean(errors[field.name])}
              aria-describedby={
                errors[field.name] ? `error-${field.name}` : undefined
              }
            />
          </label>
          {errors[field.name] ? (
            <p className="el-v51-field-error" id={`error-${field.name}`}>
              {errors[field.name]}
            </p>
          ) : null}
        </div>
      ))}
    </fieldset>
  );
}
