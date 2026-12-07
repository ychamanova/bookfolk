import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FormError } from "@/components/ui/field";
import { PageContainer } from "@/components/ui/page-container";

// Shared frame for the sign-in and sign-up pages.
export function AuthCard({
  title,
  description,
  action,
  error,
  submitLabel,
  footer,
  children,
}: {
  title: string;
  description: string;
  action: (formData: FormData) => Promise<void>;
  error?: string;
  submitLabel: string;
  footer: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <PageContainer align="center" width="sm">
      <Card>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{description}</p>
        <form action={action} className="mt-6 flex flex-col gap-4">
          <FormError className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2">
            {error}
          </FormError>
          {children}
          <Button type="submit" className="mt-2 w-full">
            {submitLabel}
          </Button>
        </form>
        <p className="mt-6 text-center text-sm text-muted-foreground">
          {footer}
        </p>
      </Card>
    </PageContainer>
  );
}
