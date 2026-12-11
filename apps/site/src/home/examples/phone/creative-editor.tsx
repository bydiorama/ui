import { ArrowLeft, ChevronDown, Download, Redo, TextFont, Undo } from "griddy-icons";

import { cn } from "@/lib/cn";
import { Accordion } from "@/ui/accordion";
import { Button } from "@/ui/button";
import { DotPattern } from "@/ui/dot-pattern";
import { Tabs } from "@/ui/tabs";
import { Tooltip } from "@/ui/tooltip";

import { INITIAL, StyleControls } from "../creative-editor";
import { useExampleFx } from "../use-example-fx";
import { PhoneDrawer, PhoneScreen } from "./parts";

const ISLAND = "absolute top-md z-10 flex items-center rounded-lg border border-edge-subtle bg-elevated p-sm shadow-lg";

export default function PhoneCreativeEditor() {
  const fxs = useExampleFx();
  return (
    <PhoneScreen className="bg-sunken [--editor-forest:color-mix(in_oklab,var(--ui-intent-success-fg)_60%,var(--ui-text-primary))]">
      <DotPattern className="text-edge-default" />

      <div className={cn(ISLAND, "start-md", fxs.panel)}>
        <Button variant="ghost" isIconOnly aria-label="Back to templates" icon={<ArrowLeft />} className="text-ink-primary" />
      </div>
      <div className={cn(ISLAND, "end-md gap-sm", fxs.panel)}>
        <div className="flex items-center gap-xs">
          <Button variant="ghost" isIconOnly aria-label="Undo" icon={<Undo />} className="text-ink-primary" />
          <Button variant="ghost" isIconOnly isDisabled aria-label="Redo" icon={<Redo />} />
        </div>
        <span aria-hidden="true" className="h-6 w-px shrink-0 bg-edge-subtle" />
        <Button variant="primary" icon={<Download />} className={fxs.primary}>Export</Button>
      </div>

      {/* The artwork: content, not chrome, so its type is the template's. */}
      <div className="absolute inset-x-lg top-28 flex aspect-[302/195] flex-col justify-between rounded-sm bg-base p-[18px] shadow-xl">
        <div className="flex flex-col items-start gap-1.5">
          <p className="px-[3px] py-px text-[21px] leading-[26px] font-bold tracking-tight ring-hairline ring-accent">
            {INITIAL.texts.name}
          </p>
          <p className="ps-[3px] text-[10px] leading-[13px] whitespace-pre-line">{INITIAL.texts.role}</p>
        </div>
        <div className="flex items-end justify-between px-[3px] text-[10px] leading-[15px]">
          <p>{INITIAL.texts.email}<br />{INITIAL.texts.phone}</p>
          <p>{INITIAL.texts.website}</p>
        </div>
      </div>

      <PhoneDrawer>
        <div className="flex h-12 shrink-0 items-center gap-sm border-b border-edge-subtle px-lg">
          <TextFont aria-hidden="true" className="size-4 shrink-0" />
          <span className="min-w-0 flex-1 truncate text-label-md">Name</span>
          <span className="shrink-0 text-caption font-medium text-ink-muted">Template field</span>
          <span className="shrink-0 text-caption font-medium text-ink-muted tabular-nums">3 of 6</span>
          <ChevronDown aria-hidden="true" className="size-4 shrink-0 text-ink-muted" />
        </div>
        <Tooltip.Provider>
          <Accordion headingLevel={3} defaultValue={["brand"]}>
            <Accordion.Item value="brand">
              <Accordion.Trigger className="px-sm">Brand style</Accordion.Trigger>
              <Accordion.Panel className="px-sm pt-0">
                <Tabs variant="ghost" value="heading" className="gap-md">
                  <div className="flex items-center gap-xs">
                    <span aria-hidden="true" className="flex-1 text-label-sm text-ink-muted">Typography</span>
                    <Tabs.List aria-label="Typography">
                      <Tabs.Tab value="heading">Heading</Tabs.Tab>
                      <Tabs.Tab value="body">Body</Tabs.Tab>
                    </Tabs.List>
                  </div>
                  <Tabs.Panel value="heading">
                    <StyleControls role="heading" style={INITIAL.heading} onChange={() => {}} />
                  </Tabs.Panel>
                </Tabs>
              </Accordion.Panel>
            </Accordion.Item>
          </Accordion>
        </Tooltip.Provider>
      </PhoneDrawer>
    </PhoneScreen>
  );
}
