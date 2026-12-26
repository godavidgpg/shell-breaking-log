import { FollowForm } from "@/components/FollowForm";
import { site } from "@/lib/site";

/** Email follow. Renders nothing until lib/site.ts has the mail service's form address. */
export function Follow({ className, id }: { className?: string; id?: string }) {
  if (!site.follow.action) return null;
  return (
    <div id={id} className={className}>
      <FollowForm action={site.follow.action} field={site.follow.field} service={site.follow.service} />
    </div>
  );
}
