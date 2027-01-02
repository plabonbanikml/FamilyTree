
export function MemberDetailsFacts({ member, t, detailsText, format }) {
  const hasFacts = Boolean(member.uid || member.birthYear || member.deathYear || member.isDeceased || member.visibility === "RESTRICTED");

  return (
    <>
      {/* Metadata Grid */}
      {hasFacts && (
        <dl className="grid grid-cols-2 gap-2.5 rounded-xl bg-secondary-surface/65 p-3 text-xs">
          {member.uid && (
            <div className="col-span-2 flex items-center justify-between gap-2">
              <dt className="text-muted-foreground">{t("uidLabel")}</dt>
              <dd lang="en" className="font-mono text-[11px] font-semibold text-foreground">
                {member.uid}
              </dd>
            </div>
          )}
          {member.birthYear && (
            <div>
              <dt className="text-muted-foreground">{detailsText("birthYear")}</dt>
              <dd className="mt-0.5 font-semibold text-foreground">
                {format.number(member.birthYear, { useGrouping: false })}
              </dd>
            </div>
          )}
          {member.deathYear ? (
            <div>
              <dt className="text-muted-foreground">{detailsText("deathYear")}</dt>
              <dd className="mt-0.5 font-semibold text-foreground">
                {format.number(member.deathYear, { useGrouping: false })}
              </dd>
            </div>
          ) : member.isDeceased ? (
            <div>
              <dt className="text-muted-foreground">{detailsText("deathYear")}</dt>
              <dd className="mt-0.5 font-semibold text-foreground">
                {t("deceasedLabel")}
              </dd>
            </div>
          ) : null}
          {member.visibility === "RESTRICTED" && (
            <div className="col-span-2">
              <dt className="text-muted-foreground">{detailsText("visibility")}</dt>
              <dd className="mt-0.5 font-medium text-foreground">{detailsText("visibilityRestricted")}</dd>
            </div>
          )}
        </dl>
      )}

      {member.biography && (
        <div className="space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            {detailsText("biography")}
          </p>
          <p
            lang={/[\u0980-\u09ff]/.test(member.biography) ? "bn" : "en"}
            className="whitespace-pre-wrap break-words text-xs leading-relaxed text-foreground/90"
          >
            {member.biography}
          </p>
        </div>
      )}
    </>
  );
}
