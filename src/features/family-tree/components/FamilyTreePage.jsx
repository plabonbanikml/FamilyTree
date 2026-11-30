"use client";

import { useState, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { acceptInvitation, updateInvitationStatus, updateMemberDetails } from "@/features/family-tree/utils/familyTree";
import { getFamilyTreeServerSnapshot, getFamilyTreeSnapshot, subscribeToFamilyTree, updateFamilyTreeState } from "@/features/family-tree/utils/familyTreeStore";
import { TreeCanvas } from "@/features/family-tree/components/TreeCanvas";
import { MemberList } from "@/features/family-tree/components/MemberList";
import { MemberDetails } from "@/features/family-tree/components/MemberDetails";
import { AddMemberDialog } from "@/features/family-tree/components/AddMemberDialog";
import { InvitationList } from "@/features/family-tree/components/InvitationList";
import { EditMemberDialog } from "@/features/family-tree/components/EditMemberDialog";

export function FamilyTreePage() {
  const t = useTranslations("FamilyTree");
  const snapshot = useSyncExternalStore(subscribeToFamilyTree, getFamilyTreeSnapshot, getFamilyTreeServerSnapshot);
  const { members, invitations } = JSON.parse(snapshot);
  const [selectedId, setSelectedId] = useState("sami");
  const [notice, setNotice] = useState(false);
  const [editingMember, setEditingMember] = useState(null);
  const activeSelectedId = members.some((member) => member.id === selectedId) ? selectedId : members[0]?.id || null;

  function create(invitation) {
    updateFamilyTreeState((current) => ({ ...current, invitations: [invitation, ...current.invitations] }));
    setNotice(true);
  }

  function update(id, status) {
    updateFamilyTreeState((current) => {
      const invitation = current.invitations.find((item) => item.id === id && item.status === "pending");
      return {
        members: status === "accepted" && invitation ? acceptInvitation(current.members, invitation) : current.members,
        invitations: updateInvitationStatus(current.invitations, id, status),
      };
    });
    setNotice(false);
  }

  function saveMember(id, changes) {
    updateFamilyTreeState((current) => ({ ...current, members: updateMemberDetails(current.members, id, changes) }));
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
        <div className="order-2 min-w-0 xl:order-none"><MemberList members={members} selectedId={activeSelectedId} onSelect={setSelectedId} /></div>
        <div className="order-1 min-w-0 xl:order-none"><TreeCanvas members={members} selectedId={activeSelectedId} onSelect={setSelectedId} /></div>
        <aside className="order-3 min-w-0 space-y-4 xl:order-none">
          <MemberDetails memberId={activeSelectedId} members={members} onEdit={setEditingMember} />
          <InvitationList invitations={invitations} onUpdate={update} notice={notice} />
        </aside>
      </div>
      <EditMemberDialog key={editingMember?.id || "closed"} member={editingMember} onClose={() => setEditingMember(null)} onSave={saveMember} />
    </main>
  );
}
