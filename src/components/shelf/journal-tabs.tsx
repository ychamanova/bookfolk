"use client";

import { Tabs } from "@base-ui/react/tabs";
import type { ReactNode } from "react";

const tabClass =
  "-mb-px border-b border-transparent pb-2 font-serif text-lg text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:underline data-[active]:border-foreground data-[active]:text-foreground";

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
      <Tabs.List className="flex gap-6 border-b border-border">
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
