import { ArrowUp, ChevronDown, Close, Plus, Search } from "griddy-icons";

import { cn } from "@/lib/cn";
import { fx } from "@/lib/fx";
import { AspectRatio } from "@/ui/aspect-ratio";
import { Badge } from "@/ui/badge";
import { Button } from "@/ui/button";
import { Input } from "@/ui/input";
import { Thumbnail } from "@/ui/thumbnail";

import { useExampleFx } from "../use-example-fx";
import { PhoneDrawer, PhoneHeader, PhoneScreen } from "./parts";

const TAGS = ["stoneware", "matte", "celadon", "vase", "bowl", "set"];

const PIECES = [
  { id: "tall-vase", title: "Tall vase, ash glaze", tags: "stoneware · vase · matte", notes: "3 notes" },
  { id: "celadon-bowl", title: "Celadon bowl", tags: "stoneware · bowl · celadon" },
  { id: "black-bottle", title: "Matte black bottle", tags: "stoneware · bottle · matte", notes: "1 note" },
  { id: "speckled-cups", title: "Oatmeal cups", tags: "stoneware · cup · set" },
  { id: "moon-jar", title: "Moon jar", tags: "stoneware · vase" },
  { id: "stacked-bowls", title: "Stacked bowls", tags: "stoneware · bowl · set" },
];

export default function PhoneImageLibrary() {
  const fxs = useExampleFx();
  return (
    <PhoneScreen>
      <PhoneHeader
        hasMenu={false}
        title="Autumn collection"
        titleEnd={<ChevronDown aria-hidden="true" className="size-4 shrink-0 text-ink-muted" />}
      >
        <Button variant="ghost" shape="full" isIconOnly aria-label="Search" icon={<Search />} className="text-ink-primary" />
        <Button variant="primary" shape="full" isIconOnly aria-label="Upload" icon={<Plus />} className={fxs.primary} />
      </PhoneHeader>

      {/* The tags run off the right edge, as a row that scrolls does. */}
      <div className="flex shrink-0 gap-1.5 px-lg pb-3.5">
        {TAGS.map((tag, index) => (
          <Button
            key={tag}
            variant="ghost"
            shape="full"
            className={cn("px-3.5 text-label-md", index === 0 ? "bg-inverse text-ink-inverse" : "bg-sunken text-ink-primary")}
          >
            {tag}
            {index === 0 && <span className="font-medium text-ink-inverse-muted">12</span>}
          </Button>
        ))}
      </div>

      <ul className="grid grid-cols-2 gap-x-2.5 gap-y-3.5 px-lg pt-xs">
        {PIECES.map((piece, index) => (
          <li key={piece.id} className="flex min-w-0 flex-col gap-sm">
            <AspectRatio
              className={cn(
                "aspect-[146/110] after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:ring after:ring-inset after:ring-edge-subtle",
                index === 0 && "ring-thick ring-ink-primary ring-offset-2 ring-offset-base",
              )}
            >
              <img src={`/media/ceramics/${piece.id}.webp`} alt="" width={800} height={537} loading="lazy" decoding="async" />
              {piece.notes && (
                <Badge className={cn("absolute end-sm top-sm border-transparent bg-surface text-ink-primary tabular-nums", fxs.isOn && fx("glass"))}>
                  {piece.notes}
                </Badge>
              )}
            </AspectRatio>
            <div className="flex min-w-0 flex-col">
              <p className="truncate text-body-md leading-[18px] font-bold">{piece.title}</p>
              <p className="truncate text-label-sm leading-4 font-regular text-ink-muted">{piece.tags}</p>
            </div>
          </li>
        ))}
      </ul>

      <PhoneDrawer className="px-lg pb-lg">
        <div className="flex items-center gap-md pt-2.5">
          <Thumbnail src="/media/ceramics/tall-vase.webp" alt="" />
          <div className="flex min-w-0 flex-1 flex-col">
            <p className="truncate text-body-lg leading-[22px] font-bold">Tall vase, ash glaze</p>
            <p className="truncate text-body-sm leading-[18px] font-regular text-ink-muted">Cipe Pineles · 28 cm · 3 notes</p>
          </div>
          <Button variant="ghost" shape="full" isIconOnly aria-label="Close" icon={<Close />} className="bg-elevated text-ink-primary" />
        </div>
        <div className="flex gap-2.5 pt-lg pb-3.5">
          <span className="flex size-[22px] shrink-0 items-center justify-center rounded-full bg-sunken text-label-sm tabular-nums">2</span>
          <div className="flex min-w-0 flex-col">
            <p className="text-body-md leading-5">The shadow is too hard on the left. Reshoot with the diffuser.</p>
            <p className="text-label-sm leading-4 font-regular text-ink-muted">Cipe Pineles · 14 Nov</p>
          </div>
        </div>
        <Input
          label="Add a note"
          isLabelHidden
          shape="full"
          placeholder="Add a note"
          iconEnd={<Button variant="primary" shape="full" isIconOnly aria-label="Add the note" icon={<ArrowUp />} className={fxs.primary} />}
        />
      </PhoneDrawer>
    </PhoneScreen>
  );
}
