import { AppPage } from "@/components/ui/app-page";
import { requireUser } from "@/lib/auth/session";

export default async function AccountPage() {
  const user = await requireUser();

  // A quiet column of details rather than a card. Logging out lives in the
  // sidebar.
  const details = [
    { label: "Email", value: user.email },
    { label: "Name", value: user.name || "—" },
    { label: "Password", value: "••••••••" },
  ];

  return (
    <AppPage
      eyebrow="Your account"
      title="Account"
      description={`Welcome, ${user.name || user.email}.`}
    >
      <dl className="max-w-md divide-y divide-border text-sm">
        {details.map(({ label, value }) => (
          <div
            key={label}
            className="grid grid-cols-[6rem_minmax(0,1fr)] gap-4 py-3"
          >
            <dt className="text-muted-foreground">{label}:</dt>
            <dd className="truncate font-medium">{value}</dd>
          </div>
        ))}
      </dl>
    </AppPage>
  );
}
