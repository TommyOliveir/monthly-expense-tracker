import type { ChangeEvent, InputHTMLAttributes } from "react";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/shared/components/ui/field";
import { Input } from "@/shared/components/ui/input";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from "@/shared/components/ui/input-group";

interface IBookingFieldProps {
  id: string;
  label: string;
  value: string;
  error?: string;
  hint?: string;
  placeholder?: string;
  type?: "text" | "date";
  inputMode?: InputHTMLAttributes<HTMLInputElement>["inputMode"];
  // Currency symbol shown before money amounts.
  prefix?: string;
  onChange: (value: string) => void;
}

/** A labelled input with its error or hint, for the lease and stay forms. */
export const BookingField = ({
  id,
  label,
  value,
  error,
  hint,
  placeholder,
  type = "text",
  inputMode,
  prefix,
  onChange,
}: IBookingFieldProps) => {
  const describedBy = error || hint ? `${id}-note` : undefined;
  const inputProps = {
    id,
    type,
    inputMode,
    autoComplete: "off",
    placeholder,
    value,
    onChange: (event: ChangeEvent<HTMLInputElement>) =>
      onChange(event.target.value),
    "aria-invalid": error ? true : undefined,
    "aria-describedby": describedBy,
  };

  return (
    <Field data-invalid={error ? true : undefined}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      {prefix ? (
        <InputGroup className="h-10">
          <InputGroupAddon>
            <InputGroupText>{prefix}</InputGroupText>
          </InputGroupAddon>
          <InputGroupInput {...inputProps} className="tabular-nums" />
        </InputGroup>
      ) : (
        <Input {...inputProps} className="h-10 tabular-nums" />
      )}
      {error ? (
        <FieldError id={describedBy}>{error}</FieldError>
      ) : (
        hint && <FieldDescription id={describedBy}>{hint}</FieldDescription>
      )}
    </Field>
  );
};
