import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";

import {
  resolveThemePair,
  toStyleObject,
  THEME_ZERO,
  ZERO_AUTHORED,
  type ThemeSeed,
} from "@bydiorama/tokens";

import { Input } from "@/ui/input/input.tsx";
import { NumberField } from "./number-field.tsx";

const meta = {
  title: "UI/NumberField",
  component: NumberField,
  parameters: { layout: "padded" },
  args: {
    label: "Guests",
    decrementLabel: "Fewer guests",
    incrementLabel: "More guests",
    defaultValue: 2,
    min: 1,
    max: 12,
    onValueChange: fn(),
  },
} satisfies Meta<typeof NumberField>;

export default meta;
type Story = StoryObj<typeof meta>;

const Row = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="flex items-start gap-lg py-sm">
    <span className="w-40 shrink-0 pt-sm text-caption text-ink-muted">{label}</span>
    <div className="max-w-80 flex-1">{children}</div>
  </div>
);

const LABELS = { decrementLabel: "Decrease", incrementLabel: "Increase" } as const;

export const Playground: Story = {};

/** The three sizes, as the sheet lays them out. */
export const Matrix: Story = {
  render: () => (
    <div>
      {(["lg", "md", "sm"] as const).map((size) => (
        <Row key={size} label={size}>
          <NumberField label={`Rate · ${size}`} {...LABELS} size={size} defaultValue={1.5} step={0.5} largeStep={5} min={0} />
        </Row>
      ))}
    </div>
  ),
};

export const States: Story = {
  render: () => (
    <div>
      <Row label="default">
        <NumberField label="Amount" {...LABELS} defaultValue={100} />
      </Row>
      <Row label="empty">
        <NumberField label="Amount" {...LABELS} placeholder="0" />
      </Row>
      <Row label="at its minimum">
        <NumberField label="Seats" {...LABELS} defaultValue={1} min={1} max={8} />
      </Row>
      <Row label="required + helper">
        <NumberField label="Quantity" {...LABELS} defaultValue={12} isRequired helperText="Packs of twelve" />
      </Row>
      <Row label="error">
        <NumberField label="Guests" {...LABELS} defaultValue={0} min={0} errorText="Enter at least 1 guest" />
      </Row>
      <Row label="read-only">
        <NumberField label="Seats" {...LABELS} defaultValue={4} isReadOnly />
      </Row>
      <Row label="disabled">
        <NumberField label="Seats" {...LABELS} defaultValue={4} isDisabled />
      </Row>
      <Row label="label hidden">
        <NumberField label="Quantity" {...LABELS} isLabelHidden defaultValue={3} />
      </Row>
    </div>
  ),
};

/**
 * The value is a number; what the box shows is `formatOptions` in `locale`.
 * Type into each one: the marks the locale writes are the marks it accepts.
 */
export const Formatting: Story = {
  render: () => {
    const [price, setPrice] = useState<number | null>(1200);
    return (
      <div>
        <Row label="currency, en-US">
          <NumberField
            label="Price"
            decrementLabel="Lower the price"
            incrementLabel="Raise the price"
            value={price}
            onValueChange={setPrice}
            step={50}
            largeStep={500}
            min={0}
            locale="en-US"
            formatOptions={{ style: "currency", currency: "USD" }}
            helperText={`onValueChange gives ${String(price)}`}
          />
        </Row>
        <Row label="currency, sk-SK">
          <NumberField label="Cena" decrementLabel="Znížiť cenu" incrementLabel="Zvýšiť cenu" defaultValue={1200.5} step={10} largeStep={100} locale="sk-SK" formatOptions={{ style: "currency", currency: "EUR" }} />
        </Row>
        <Row label="percent">
          <NumberField label="Discount" decrementLabel="Smaller discount" incrementLabel="Larger discount" defaultValue={0.25} step={0.05} largeStep={0.1} min={0} max={1} locale="en-US" formatOptions={{ style: "percent" }} />
        </Row>
        <Row label="unit">
          <NumberField label="Weight" decrementLabel="Lighter" incrementLabel="Heavier" defaultValue={2.5} step={0.5} largeStep={5} min={0} locale="en-US" formatOptions={{ style: "unit", unit: "kilogram" }} />
        </Row>
      </div>
    );
  },
};

/** Beside an Input at each size: one surface, one label lane. */
export const InAForm: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <div className="flex flex-col gap-lg">
      {(["lg", "md", "sm"] as const).map((size) => (
        <div key={size} className="grid max-w-[560px] grid-cols-2 gap-md">
          <Input label="Product" size={size} defaultValue="Business cards" />
          <NumberField label="Quantity" decrementLabel="Fewer" incrementLabel="More" size={size} defaultValue={250} step={50} largeStep={500} min={50} />
        </div>
      ))}
    </div>
  ),
};

/** The two grounds (ADR 0017), as on Input. */
export const OnEachGround: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <div className="flex gap-xl">
      <div className="flex w-72 flex-col gap-md rounded-lg bg-base p-lg">
        <p className="text-caption font-body text-ink-muted">on the page — bg-base</p>
        <NumberField label="Enabled" {...LABELS} defaultValue={4} />
        <NumberField label="Disabled" {...LABELS} defaultValue={4} isDisabled />
      </div>
      <div className="flex w-72 flex-col gap-md rounded-lg bg-elevated p-lg">
        <p className="text-caption font-body text-ink-muted">on chrome — bg-elevated</p>
        <NumberField label="Enabled" {...LABELS} surface="chrome" defaultValue={4} />
        <NumberField label="Disabled" {...LABELS} surface="chrome" defaultValue={4} isDisabled />
      </div>
    </div>
  ),
};

/**
 * THE BRAND-THEME CASE — mandatory per AGENTS.md. The stress brand's pale
 * yellow accent has to re-tone the focus ring and the error ink; tab into a
 * field in each column to compare.
 */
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
        <div className="flex flex-col gap-lg">
          <NumberField label="Quantity" {...LABELS} defaultValue={12} helperText="Tab in to see focus" />
          <NumberField label="Guests" {...LABELS} defaultValue={0} min={0} errorText="Enter at least 1 guest" />
          <NumberField label="Seats" {...LABELS} defaultValue={4} isDisabled />
        </div>
      </div>
    );

    return (
      <div className="flex gap-xl">
        <Panel style={zero as React.CSSProperties} title="theme zero" />
        <Panel style={brand as React.CSSProperties} title="stress brand — pale yellow accent" />
      </div>
    );
  },
};
