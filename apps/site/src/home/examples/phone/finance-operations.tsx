import { Plus, Search } from "griddy-icons";

import { cn } from "@/lib/cn";
import { Badge, type BadgeIntent } from "@/ui/badge";
import { Button } from "@/ui/button";
import { Card } from "@/ui/card";

import { useExampleFx } from "../use-example-fx";
import { PhoneHeader, PhoneScreen } from "./parts";

/** Receivables by age. Over 30 days is the danger ink, as on the desktop. */
const AGES = [
  { label: "Not yet due", value: 152_570, fill: "bg-accent" },
  { label: "1 to 30 days late", value: 21_300, fill: "bg-data-cat-2-solid" },
  { label: "Over 30 days late", value: 10_450, fill: "bg-danger" },
];

const FILTERS = ["All", "Open", "Overdue", "Paid", "Draft"];

const STATUS = {
  overdue: { label: "Overdue", intent: "danger" },
  dueSoon: { label: "Due soon", intent: "warning" },
  open: { label: "Open", intent: "neutral" },
  paid: { label: "Paid", intent: "success" },
} satisfies Record<string, { label: string; intent: BadgeIntent }>;

const INVOICES: { id: string; client: string; when: string; amount: string; status: keyof typeof STATUS }[] = [
  { id: "2026-0412", client: "Müller-Brockmann Druck", when: "due 20 Oct", amount: "12,480.00", status: "overdue" },
  { id: "2026-0418", client: "Crouwel Studio BV", when: "due 02 Nov", amount: "6,200.00", status: "overdue" },
  { id: "2026-0431", client: "Vignelli Trading S.r.l.", when: "due 25 Nov", amount: "18,900.00", status: "dueSoon" },
  { id: "2026-0436", client: "Tschichold Papier KG", when: "due 04 Dec", amount: "9,740.50", status: "open" },
  { id: "2026-0437", client: "Pineles Editions SARL", when: "due 08 Dec", amount: "22,000.00", status: "open" },
  { id: "2026-0439", client: "Gerstner Logistik AG", when: "due 11 Dec", amount: "4,860.00", status: "open" },
  { id: "2026-0440", client: "Jacquard Textil s.r.o.", when: "due 15 Dec", amount: "1,290.00", status: "open" },
  { id: "2026-0398", client: "Lovelace Systems Ltd", when: "paid 12 Nov", amount: "15,300.00", status: "paid" },
];

export default function PhoneFinanceOperations() {
  const fxs = useExampleFx();
  return (
    <PhoneScreen>
      <PhoneHeader title="Receivables">
        <Button variant="ghost" shape="full" isIconOnly aria-label="Search" icon={<Search />} className="text-ink-primary" />
        <Button variant="primary" shape="full" isIconOnly aria-label="New invoice" icon={<Plus />} className={fxs.primary} />
      </PhoneHeader>

      <div className="shrink-0 px-lg pb-md">
        <Card surface="outlined" className={cn("gap-md rounded-md bg-surface px-lg py-3.5", fxs.card)}>
          <div className="flex flex-col gap-0.5">
            <p className="text-label-sm leading-4 font-regular text-ink-muted">Outstanding</p>
            <p className="text-[22px] leading-7 font-bold tracking-tight tabular-nums">€ 184,320</p>
          </div>
          <div aria-hidden="true" className="flex h-sm gap-0.5">
            {AGES.map((age) => (
              <span key={age.label} className={cn("basis-0 rounded-full", age.fill, age.fill === "bg-accent" && fxs.meter)} style={{ flexGrow: age.value }} />
            ))}
          </div>
          <dl className="flex flex-col gap-1.5 text-body-sm leading-[18px] font-regular tabular-nums">
            {AGES.map((age) => (
              <div key={age.label} className="flex items-center gap-sm">
                <span aria-hidden="true" className={cn("size-2 shrink-0 rounded-[2px]", age.fill)} />
                <dt className="flex-1">{age.label}</dt>
                <dd>{age.value.toLocaleString("en-GB")}</dd>
              </div>
            ))}
          </dl>
        </Card>
      </div>

      <div className="flex shrink-0 gap-0.5 px-lg pb-sm">
        {FILTERS.map((filter, index) => (
          <Button key={filter} variant="ghost" className={cn("px-2.5", index === 0 ? "bg-sunken text-ink-primary" : "text-ink-muted")}>
            {filter}
          </Button>
        ))}
      </div>

      <ul className="flex flex-col px-lg">
        {INVOICES.map((invoice) => (
          <li key={invoice.id} className="flex h-15 shrink-0 items-center justify-between gap-md border-t border-edge-subtle">
            <div className="flex min-w-0 flex-col gap-0.5">
              <p className="truncate text-body-md leading-5 font-bold">{invoice.client}</p>
              <p className="truncate text-body-sm leading-[18px] font-regular text-ink-muted tabular-nums">{invoice.id} · {invoice.when}</p>
            </div>
            <div className="flex shrink-0 flex-col items-end">
              <p className="text-body-md leading-5 font-medium tabular-nums">{invoice.amount}</p>
              <Badge intent={STATUS[invoice.status].intent}>{STATUS[invoice.status].label}</Badge>
            </div>
          </li>
        ))}
      </ul>
    </PhoneScreen>
  );
}
