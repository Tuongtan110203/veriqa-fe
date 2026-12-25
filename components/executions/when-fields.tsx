"use client";
import { Label, Input } from "@/components/ui/input";
import { TimeZonePicker } from "@/components/shared/time-zone-picker";
import type { When } from "@/lib/api/test-schedules.api";
import { dayName, EVERY_DAY, sameDays, WEEKDAYS } from "@/lib/executions/when";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/** Time, days and time zone of something that happens on its own. */
export function WhenFields({ id, value, disabled, onChange }: { id: string; value: When; disabled?: boolean; onChange: (next: When) => void }) {
  const toggle = (day: number) =>
    onChange({ ...value, days: value.days.includes(day) ? value.days.filter((d) => d !== day) : [...value.days, day].sort() });
  const quick = [
    { label: t("Every day"), days: EVERY_DAY },
    { label: t("Weekdays"), days: WEEKDAYS },
  ];
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-[140px_minmax(0,1fr)]">
        <div className="grid gap-1.5">
          <Label htmlFor={`${id}-time`}>{t("Time")}</Label>
          <Input
            id={`${id}-time`}
            type="time"
            required
            className="h-10"
            value={value.atTime}
            disabled={disabled}
            onChange={(e) => onChange({ ...value, atTime: e.target.value })}
          />
        </div>
        <div className="grid min-w-0 gap-1.5">
          <Label>{t("Time zone")}</Label>
          <TimeZonePicker value={value.timezone} disabled={disabled} onChange={(z) => z && onChange({ ...value, timezone: z })} />
        </div>
      </div>
      <fieldset className="grid gap-1.5" disabled={disabled}>
        <legend className="sr-only">{t("Days")}</legend>
        <div className="flex items-center justify-between gap-3">
          <span className="text-[13px] font-medium">{t("Days")}</span>
          <div className="flex gap-3">
            {quick.map((q) => (
              <button
                key={q.label}
                type="button"
                onClick={() => onChange({ ...value, days: q.days })}
                className={cn("text-xs font-medium transition-colors", sameDays(value.days, q.days) ? "text-foreground" : "text-muted-foreground hover:text-foreground")}
              >
                {q.label}
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-7 gap-1.5">
          {EVERY_DAY.map((day) => {
            const on = value.days.includes(day);
            return (
              <button
                key={day}
                type="button"
                aria-pressed={on}
                aria-label={dayName(day, "long")}
                onClick={() => toggle(day)}
                className={cn(
                  "h-9 rounded-lg border text-[13px] font-medium transition-colors disabled:opacity-60",
                  on ? "border-primary/40 bg-primary-soft text-primary dark:text-ring" : "border-border text-muted-foreground hover:border-border-strong hover:text-foreground",
                )}
              >
                {dayName(day)}
              </button>
            );
          })}
        </div>
        {!value.days.length && <p className="text-xs text-fail">{t("Choose at least one day")}</p>}
      </fieldset>
    </>
  );
}
