"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { FAMILY_MEMBERS, INITIAL_INVITATIONS } from "@/mocks/familyTree";
import { updateInvitationStatus } from "@/features/family-tree/utils/familyTree";
import { TreeCanvas } from "@/features/family-tree/components/TreeCanvas";
import { MemberList } from "@/features/family-tree/components/MemberList";
import { MemberDetails } from "@/features/family-tree/components/MemberDetails";
import { AddMemberDialog } from "@/features/family-tree/components/AddMemberDialog";
import { InvitationList } from "@/features/family-tree/components/InvitationList";

export function FamilyTreePage() {
  const t = useTranslations("FamilyTree");
  const [selectedId, setSelectedId] = useState(FAMILY_MEMBERS[0].id);
  const [invitations, setInvitations] = useState(INITIAL_INVITATIONS);
  const [notice, setNotice] = useState(false);

  function create(invitation) {
    setInvitations((current) => [invitation, ...current]);
    setNotice(true);
  }

  function update(id, status) {
    setInvitations((current) => updateInvitationStatus(current, id, status));
    setNotice(false);
  }

  return (
    <main id="main-content" className="min-w-0 space-y-7">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-2xl">
          <p className="text-caption font-semibold text-brand-accent-foreground">{t("eyebrow")}</p>
          <h1 className="mt-2 text-page font-bold">{t("title")}</h1>
          <p className="mt-2 text-body text-muted-foreground">{t("description")}</p>
          <p className="mt-3 text-caption text-muted-foreground">{t("draftNotice")}</p>
        </div>
        <AddMemberDialog invitations={invitations} onCreate={create} />
      </header>
      <div className="grid min-w-0 items-start gap-4 xl:grid-cols-[14rem_minmax(0,1fr)_17rem]">
        <div className="order-2 min-w-0 xl:order-none"><MemberList selectedId={selectedId} onSelect={setSelectedId} /></div>
        <div className="order-1 min-w-0 xl:order-none"><TreeCanvas selectedId={selectedId} onSelect={setSelectedId} /></div>
        <aside className="order-3 min-w-0 space-y-4 xl:order-none">
          <MemberDetails memberId={selectedId} />
          <InvitationList invitations={invitations} onUpdate={update} notice={notice} />
        </aside>
      </div>
    </main>
  );
}
