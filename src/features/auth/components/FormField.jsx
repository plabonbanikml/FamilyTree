import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";

export function FormField({ id, label, error, hint, ...inputProps }) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        name={id}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
        {...inputProps}
      />
      {hint && !error && <p id={`${id}-hint`} className="text-caption text-muted-foreground">{hint}</p>}
      {error && <p id={`${id}-error`} className="text-caption text-destructive">{error}</p>}
    </div>
  );
}
