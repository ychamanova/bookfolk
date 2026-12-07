"use client";

import { DayPicker } from "@daypicker/react";
import "@daypicker/react/style.css";
import { Popover } from "@base-ui/react/popover";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// Half-hour slots from 8:00 am to 11:30 pm, as minutes after midnight.
const SLOTS = Array.from({ length: 32 }, (_, i) => 8 * 60 + i * 30);
const DEFAULT_MINUTES = 19 * 60; // 7:00 pm

const timeLabel = (minutes: number) =>
  new Date(2000, 0, 1, Math.floor(minutes / 60), minutes % 60)
    .toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })
    .toLowerCase();

const minutesOf = (date: Date) => date.getHours() * 60 + date.getMinutes();

const withMinutes = (day: Date, minutes: number) =>
  new Date(
    day.getFullYear(),
    day.getMonth(),
    day.getDate(),
    Math.floor(minutes / 60),
    minutes % 60,
  );

// "Thu 17 Dec · 7:00 pm"
const summary = (date: Date) =>
  `${date.toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
  })} · ${timeLabel(minutesOf(date))}`;

// A button that opens a calendar (react-day-picker) beside a list of times.
// Values are local-time Dates; the caller decides how to send them.
export function DateTimePicker({
  id,
  value,
  onChange,
  placeholder = "Pick a date and time",
}: {
  id?: string;
  value: Date | null;
  onChange: (value: Date | null) => void;
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const minutes = value ? minutesOf(value) : null;
  const selectedSlot = useRef<HTMLButtonElement>(null);

  // Bring the chosen (or default) time into view when the picker opens.
  useEffect(() => {
    if (open) selectedSlot.current?.scrollIntoView({ block: "center" });
  }, [open]);

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger
        id={id}
        className={cn(
          "flex h-9 w-full items-center justify-between gap-2 rounded-md border border-border bg-background px-3 text-left text-sm outline-none transition-colors hover:bg-muted/50 focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50",
          !value && "text-muted-foreground",
        )}
      >
        <span className="truncate">{value ? summary(value) : placeholder}</span>
        <span aria-hidden className="text-muted-foreground">
          ▾
        </span>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner sideOffset={6} align="start" className="z-50">
          <Popover.Popup className="rounded-2xl border border-border bg-card p-3 text-card-foreground shadow-xl outline-none">
            <div className="flex flex-col gap-3 sm:flex-row">
              <DayPicker
                mode="single"
                weekStartsOn={1}
                showOutsideDays
                selected={value ?? undefined}
                defaultMonth={value ?? undefined}
                disabled={{ before: new Date() }}
                onSelect={(day) =>
                  onChange(
                    day ? withMinutes(day, minutes ?? DEFAULT_MINUTES) : null,
                  )
                }
                className="bookfolk-calendar"
              />
              <div className="flex flex-col sm:w-28 sm:border-l sm:border-border sm:pl-3">
                <p className="pb-2 text-[11px] font-medium tracking-[0.14em] text-muted-foreground uppercase">
                  Time
                </p>
                <div
                  role="listbox"
                  aria-label="Time"
                  className="flex max-h-72 gap-1 overflow-auto sm:flex-col"
                >
                  {SLOTS.map((slot) => {
                    const chosen =
                      slot === (minutes ?? (value ? null : DEFAULT_MINUTES));
                    const active = minutes === slot;
                    return (
                      <button
                        key={slot}
                        ref={chosen ? selectedSlot : undefined}
                        type="button"
                        role="option"
                        aria-selected={active}
                        onClick={() =>
                          onChange(withMinutes(value ?? new Date(), slot))
                        }
                        className={cn(
                          "shrink-0 rounded-md px-2 py-1.5 text-left text-sm whitespace-nowrap transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                          active
                            ? "bg-foreground text-background"
                            : "hover:bg-muted",
                        )}
                      >
                        {timeLabel(slot)}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
            <div className="mt-3 flex justify-between border-t border-border pt-3">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => onChange(null)}
                disabled={!value}
              >
                Clear
              </Button>
              <Button type="button" size="sm" onClick={() => setOpen(false)}>
                Done
              </Button>
            </div>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
