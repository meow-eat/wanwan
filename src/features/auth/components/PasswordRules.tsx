import { Check, Circle } from "lucide-react";

import { iconSize } from "@/components/ui/icon-size";
import { config } from "@/config";
import { copy } from "@/copy";
import { passwordChecks } from "@/domain/password";
import { cn } from "@/lib/cn";

export function PasswordRules({ id, password }: { id: string; password: string }) {
  const checks = passwordChecks(password, config.password);
  const rules = [{ key: "length", met: checks.length, label: copy.passwordRules.length }];
  return (
    <ul id={id} aria-live="polite" className="text-meta mt-1.5">
      {rules.map(({ key, met, label }) => {
        const Icon = met ? Check : Circle;
        return (
          <li
            key={key}
            data-met={met}
            className={cn("flex items-center gap-1.5", met ? "text-success" : "text-text-muted")}
          >
            <Icon size={iconSize.xs} aria-hidden />
            {label}
            <span className="sr-only">
              {met ? copy.passwordRules.met : copy.passwordRules.unmet}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
