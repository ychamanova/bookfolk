import type { ComponentProps } from "react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

// A labelled text input. The id defaults to the input's name.
function Field({
  label,
  className,
  ...props
}: ComponentProps<"input"> & { label: string }) {
  const id = props.id ?? props.name;
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <Input id={id} {...props} />
    </div>
  );
}

function FormError({ className, ...props }: ComponentProps<"p">) {
  if (!props.children) return null;
  return (
    <p
      role="alert"
      className={cn("text-sm text-destructive", className)}
      {...props}
    />
  );
}

export { Field, FormError };
