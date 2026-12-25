import Image from "next/image";
import { ChevronRight } from "lucide-react";
import { getMemberPortrait } from "@/features/family-tree/utils/memberPortraits";

export function MemberDetailsConnections({ workspace, format, connections, members, onSelectMember }) {
  return (
    <>
      {/* Clickable Confirmed Connections */}
      <div className="space-y-2 border-t border-border/70 pt-4">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {workspace("confirmedConnections")}
          </h3>
          <span className="rounded-full bg-secondary-surface px-2 py-0.5 text-[11px] font-semibold text-foreground">
            {format.number(connections.length)}
          </span>
        </div>
        {connections.length ? (
          <ul className="max-h-56 space-y-1.5 overflow-y-auto pr-0.5">
            {connections.map(({ id, label }, index) => {
              const person = members.find((item) => item.id === id);
              if (!person) return null;
              const personPortrait = getMemberPortrait(person.id, person.customPhoto);
              const inner = (
                <>
                  <span className="relative size-7 shrink-0 overflow-hidden rounded-full bg-primary-soft text-[10px] font-bold text-primary">
                    {personPortrait ? (
                      <Image src={personPortrait} alt={person.name} fill sizes="28px" className="object-cover" unoptimized={personPortrait.startsWith("data:") || personPortrait.startsWith("/api/")} />
                    ) : (
                      <span className="flex size-full items-center justify-center">{person.initials}</span>
                    )}
                  </span>
                  <span className="min-w-0 flex-1 text-left">
                    <span lang={person.lang} className="block truncate text-xs font-semibold text-foreground">
                      {person.name}
                    </span>
                    <span className="block truncate text-[11px] text-muted-foreground">{label}</span>
                  </span>
                  {onSelectMember && (
                    <ChevronRight aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground/70" />
                  )}
                </>
              );

              return (
                <li key={`${id}-${index}`}>
                  {onSelectMember ? (
                    <button
                      type="button"
                      onClick={() => onSelectMember(person.id)}
                      className="flex w-full items-center gap-2.5 rounded-xl border border-transparent bg-secondary-surface/65 px-2.5 py-2 transition-colors hover:border-border hover:bg-secondary-surface focus-visible:outline-2 focus-visible:outline-ring"
                    >
                      {inner}
                    </button>
                  ) : (
                    <div className="flex items-center gap-2.5 rounded-xl bg-secondary-surface/65 px-2.5 py-2">
                      {inner}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="rounded-xl bg-secondary-surface/50 px-3 py-2.5 text-xs text-muted-foreground">
            {workspace("noConnections")}
          </p>
        )}
      </div>
    </>
  );
}
