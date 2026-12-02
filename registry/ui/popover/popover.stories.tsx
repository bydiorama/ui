import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";

import {
  resolveThemePair,
  toStyleObject,
  THEME_ZERO,
  ZERO_AUTHORED,
  type ThemeSeed,
} from "@bydiorama/tokens";

import { useState } from "react";
import { Check, InfoCircle, Plus } from "griddy-icons";

import { Banner } from "@/ui/banner/banner.tsx";
import { Button } from "@/ui/button/button.tsx";
import { Popover } from "./popover.tsx";

const meta = {
  title: "UI/Popover",
  component: Popover,
  parameters: { layout: "centered" },
  // `children` is required on the component — it is the compound tree, not a
  // label — so every story supplies it through `render`. This satisfies the
  // args type without pretending a meaningful default exists.
  args: { children: null },
} satisfies Meta<typeof Popover>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * The sheet's own composition: a title over a Banner.
 *
 * The well in the panel is not a bespoke box — it is the Banner component,
 * which is why Banner exists. As a BOXED child it sits flush at the panel's
 * own p-lg; only bare text takes the inset, which Title and Description apply.
 * Its radius-md against the panel's radius-lg and p-lg is not concentric (8+16≠16); issue #40 accepted that.
 */
const SheetContent = () => (
  <>
    <Popover.Title>Popover contents</Popover.Title>
    <Banner icon={<InfoCircle size={18} aria-hidden="true" />}>Exports use the template set in Brand profile.</Banner>
  </>
);

export const Playground: Story = {
  render: () => (
    <Popover onOpenChange={fn()}>
      <Popover.Trigger render={<Button>Open popover</Button>} />
      <Popover.Content>
        <SheetContent />
      </Popover.Content>
    </Popover>
  ),
};

/**
 * Opens on INTERACTION, never on mount. axe therefore only sees the closed
 * state here; the open panel's semantics are covered by the contract browser
 * tests instead.
 */
export const Matrix: Story = {
  render: () => (
    <div className="flex min-h-96 items-center justify-center">
      <Popover onOpenChange={fn()}>
        <Popover.Trigger render={<Button>Open popover</Button>} />
        <Popover.Content>
          <SheetContent />
        </Popover.Content>
      </Popover>
    </div>
  ),
};

export const Placement: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-xl">
      {(["top", "right", "bottom", "left"] as const).map((side) => (
        <Popover key={side} onOpenChange={fn()}>
          <Popover.Trigger render={<Button variant="secondary">{side}</Button>} />
          <Popover.Content side={side}>
            <Popover.Title>{`Placed ${side}`}</Popover.Title>
            <Popover.Description>Flips automatically when it would collide.</Popover.Description>
          </Popover.Content>
        </Popover>
      ))}
    </div>
  ),
};

/** Modal: focus is trapped, for a panel that contains its own controls. */
export const WithActions: Story = {
  render: () => (
    <Popover isModal onOpenChange={fn()}>
      <Popover.Trigger render={<Button>Delete section</Button>} />
      <Popover.Content>
        <Popover.Title>Delete this section?</Popover.Title>
        <Popover.Description>This cannot be undone.</Popover.Description>
        {/*
          The actions row takes NO inset — unlike the title and description,
          the sheet sits it flush at the panel padding, because a button has
          its own edge the way a boxed child does.
        */}
        <div className="flex items-center justify-end gap-md">
          <Popover.Close render={<Button variant="secondary" size="md">Cancel</Button>} />
          <Popover.Close render={<Button variant="danger" size="md">Delete</Button>} />
        </div>
      </Popover.Content>
    </Popover>
  ),
};

const TAGS = ["Brand audit", "Brand guidelines", "Brand refresh 2027", "Embrace", "Exports", "Templates"];

/**
 * The list panel (#55): a tag picker. Search filters, the rows toggle, the
 * footer creates. Popover owns no listbox: the filtering and the selection
 * are this story's own state, as they are the caller's in an app.
 */
const TagPicker = ({ label = "Tags" }: { label?: string }) => {
  const [query, setQuery] = useState("bra");
  const [selected, setSelected] = useState<string[]>(["Brand audit", "Brand refresh 2027"]);
  const shown = TAGS.filter((t) => t.toLowerCase().includes(query.toLowerCase()));
  return (
    <Popover onOpenChange={fn()}>
      <Popover.Trigger render={<Button variant="secondary">{label}</Button>} />
      <Popover.Content variant="list" aria-label={label}>
        <Popover.Search label="Filter tags" value={query} onChange={(e) => setQuery(e.target.value)} />
        <Popover.List maxRows={4} aria-label="Tags">
          {shown.map((tag) => {
            const isOn = selected.includes(tag);
            return (
              <Popover.Row
                key={tag}
                aria-pressed={isOn}
                {...(isOn ? { trailing: <Check aria-hidden="true" /> } : {})}
                onClick={() => setSelected((s) => (isOn ? s.filter((t) => t !== tag) : [...s, tag]))}
              >
                {tag}
              </Popover.Row>
            );
          })}
        </Popover.List>
        <Popover.Footer>
          <Popover.Row icon={<Plus aria-hidden="true" className="text-ink-muted" />}>{`Create tag “${query}”`}</Popover.Row>
        </Popover.Footer>
      </Popover.Content>
    </Popover>
  );
};

export const ListPanel: Story = { render: () => <TagPicker /> };

const STRESS_BRAND: ThemeSeed = {
  colors: {
    bg: "#fffdf5",
    surface: "#ffffff",
    muted: "#f4ecd8",
    textPrimary: "#1a1400",
    textMuted: "#6b5d3f",
    border: "rgba(26, 20, 0, 0.12)",
    accent: "#ffe066",
  },
};

export const BrandThemed: Story = {
  render: () => {
    const zero = toStyleObject(resolveThemePair(THEME_ZERO, { authored: ZERO_AUTHORED }));
    const brand = toStyleObject(resolveThemePair(STRESS_BRAND));
    const Panel = ({ style, title }: { style: React.CSSProperties; title: string }) => (
      <div style={style} className="flex-1 rounded-lg bg-base p-xl">
        <p className="pb-md text-caption text-ink-muted">{title}</p>
        <div className="flex items-center gap-md">
          <Popover onOpenChange={fn()}>
            <Popover.Trigger render={<Button>Open popover</Button>} />
            <Popover.Content>
              <SheetContent />
            </Popover.Content>
          </Popover>
          <TagPicker label={`Tags — ${title}`} />
        </div>
      </div>
    );
    return (
      <div className="flex min-h-96 gap-xl">
        <Panel style={zero as React.CSSProperties} title="theme zero" />
        <Panel style={brand as React.CSSProperties} title="stress brand — pale yellow accent" />
      </div>
    );
  },
};

