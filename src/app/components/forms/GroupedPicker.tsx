import { Check, Info, X } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";
import { cn } from "../../utils/cn";

// Pick several items shown in groups. Each item can have an ⓘ with a short explanation and an
// "Add" button; chosen items sit in a tray at the top, where they can be removed.
export interface PickerItem { id: string; label: string; info?: string; tag?: string }
export interface PickerGroup { name: string; items: PickerItem[] }

export function GroupedPicker({ groups, selected, onToggle, range }: {
  groups: PickerGroup[]; selected: string[]; onToggle: (id: string) => void; range?: [number, number];
}) {
  const all = groups.flatMap((g) => g.items);
  const chosen = selected.map((id) => all.find((i) => i.id === id)).filter((i): i is PickerItem => !!i);
  return (
    <div className="space-y-5">
      <div className="flex min-h-14 flex-wrap items-center gap-2 rounded-md border border-card-border bg-card px-4 py-3" aria-live="polite">
        <span className="mr-1 text-sm font-semibold">{chosen.length}{range ? ` of ${range[0]}–${range[1]}` : ""} chosen</span>
        {chosen.length === 0 && <span className="text-sm text-muted-foreground">Nothing chosen yet.</span>}
        {chosen.map((i) => (
          <button key={i.id} type="button" onClick={() => onToggle(i.id)} aria-label={`Remove ${i.label}`} className="inline-flex items-center gap-1.5 rounded-md bg-primary px-2.5 py-1 text-sm text-primary-foreground hover:bg-primary-hover">
            {i.label}<X className="size-3.5" />
          </button>))}
      </div>
      {groups.filter((g) => g.items.length > 0).map((g) => (
        <section key={g.name} className="space-y-2">
          <h3 className="font-sans text-xs font-semibold uppercase tracking-wide text-muted-foreground">{g.name}</h3>
          <div className="flex flex-wrap gap-2">{g.items.map((i) => {
            const on = selected.includes(i.id);
            return (
              <div key={i.id} className={cn("inline-flex items-center rounded-md text-sm", on ? "bg-signal-tint text-signal ring-1 ring-signal" : "bg-muted")}>
                <button type="button" aria-pressed={on} onClick={() => onToggle(i.id)} className={cn("inline-flex items-center gap-1.5 rounded-md py-1.5 pl-3", i.info ? "pr-1.5" : "pr-3", on ? "font-medium" : "hover:text-foreground")}>
                  {i.label}{on && <Check className="size-3.5" />}
                </button>
                {i.info && (
                  <Popover>
                    <PopoverTrigger asChild>
                      <button type="button" aria-label={`What is ${i.label}?`} className="mr-1 rounded p-1 text-muted-foreground hover:bg-quiet-hover hover:text-foreground"><Info className="size-3.5" /></button>
                    </PopoverTrigger>
                    <PopoverContent align="start" className="w-80 space-y-2 rounded-md text-sm">
                      <p className="flex flex-wrap items-center gap-2 font-semibold">{i.label}{i.tag && <span className="rounded bg-status-waiting-bg px-1.5 py-0.5 text-xs font-normal text-status-waiting">{i.tag}</span>}</p>
                      <p className="text-muted-foreground">{i.info}</p>
                      <button type="button" onClick={() => onToggle(i.id)} className="font-medium text-signal hover:underline">{on ? `Remove ${i.label}` : `+ Add ${i.label}`}</button>
                    </PopoverContent>
                  </Popover>)}
              </div>);
          })}</div>
        </section>))}
    </div>
  );
}
