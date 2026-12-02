import { fx } from "@/lib/fx";
import { Progress } from "@/ui/progress";

export function Example({ hasEffects = false }: { hasEffects?: boolean }) { return <div className="specimen-field"><Progress label="Reviewed" value={2} max={3} className={hasEffects ? fx("sheen") : undefined} size="sm" /></div>; }
