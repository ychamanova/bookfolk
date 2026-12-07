"use client";

import { Tabs } from "@base-ui/react/tabs";
import type { ReactNode } from "react";

const tabClass =
  "rounded-full px-4 py-1.5 text-sm font-medium text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring data-[active]:bg-background data-[active]:text-foreground data-[active]:shadow-sm";

export function JournalTabs({
  tabs,
}: {
  tabs: { value: string; label: string; content: ReactNode }[];
}) {
  return (
    <Tabs.Root
      defaultValue={tabs[0]?.value}
      className="flex h-full flex-col gap-4"
    >
      <Tabs.List className="flex w-fit gap-1 rounded-full border border-border bg-muted/60 p-1">
        {tabs.map((tab) => (
          <Tabs.Tab key={tab.value} value={tab.value} className={tabClass}>
            {tab.label}
          </Tabs.Tab>
        ))}
      </Tabs.List>
      {tabs.map((tab) => (
        <Tabs.Panel
          key={tab.value}
          value={tab.value}
          className="flex flex-1 flex-col gap-3 outline-none"
        >
          {tab.content}
        </Tabs.Panel>
      ))}
    </Tabs.Root>
  );
}
