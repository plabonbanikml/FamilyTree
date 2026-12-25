"use client";

import { useTranslations } from "next-intl";
import { AlertCircle, ArrowLeft, MessageSquarePlus, Plus, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useMessagingWorkspace } from "@/features/messaging/hooks/useMessagingWorkspace";
import { LiveRoomsAndGroupsStrip } from "@/features/messaging/components/LiveRoomsAndGroupsStrip";
import { LiveRoomStage } from "@/features/messaging/components/LiveRoomStage";
import { ChatThreadPanel } from "@/features/messaging/components/ChatThreadPanel";
import { ConversationsSidebar } from "@/features/messaging/components/ConversationsSidebar";
import { NewDirectChatDialog } from "@/features/messaging/components/NewDirectChatDialog";
import { CreateRoomDialog } from "@/features/messaging/components/CreateRoomDialog";
import { CreateGroupDialog } from "@/features/messaging/components/CreateGroupDialog";

export function MessagingPage() {
  const t = useTranslations("Messaging");
  const ws = useMessagingWorkspace();

  return (
    <main id="main-content" className="mx-auto min-w-0 max-w-6xl space-y-5 pb-10">
      <h1 className="sr-only">{t("title")}</h1>

      {ws.error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-caption text-destructive"
        >
          <span className="inline-flex items-center gap-2">
            <AlertCircle aria-hidden="true" className="size-4 shrink-0" />
            {t("living.loadError")}
          </span>
          <Button type="button" size="sm" variant="outline" onClick={ws.loadWorkspace}>
            <RefreshCw aria-hidden="true" className="size-3.5" />
            {t("living.retry")}
          </Button>
        </div>
      )}

      <LiveRoomsAndGroupsStrip
        mobileView={ws.mobileView}
        spaces={ws.spaces}
        allContacts={ws.allContacts}
        roomThreads={ws.roomThreads}
        groupThreads={ws.groupThreads}
        activeThreadId={ws.activeThread?.id || null}
        onSelectThread={ws.selectThread}
        onOpenRoomDialog={() => ws.setRoomDialogOpen(true)}
        onOpenGroupDialog={() => ws.setGroupDialogOpen(true)}
      />

      <div className="grid min-w-0 grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_19.5rem]">
        <div
          className={`min-w-0 ${
            ws.mobileView === "chat" ? "block" : "hidden lg:block"
          }`}
        >
          <div className="mb-3 flex items-center lg:hidden">
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-9 rounded-xl"
              onClick={() => ws.setMobileView("list")}
            >
              <ArrowLeft aria-hidden="true" className="size-4" />
              {t("living.backToList")}
            </Button>
          </div>

          {!ws.activeThread ? (
            <section className="flex min-h-[26rem] flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card p-8 text-center">
              <MessageSquarePlus
                aria-hidden="true"
                className="size-10 text-primary/70"
              />
              <h2 className="mt-3 text-card-heading font-semibold text-foreground">
                {t("living.emptyThreadsTitle")}
              </h2>
              <p className="mt-1 max-w-sm text-caption text-muted-foreground">
                {t("living.emptyThreadsDesc")}
              </p>
              {ws.allContacts.length > 0 && (
                <Button
                  type="button"
                  size="sm"
                  className="mt-4 rounded-xl"
                  onClick={() => ws.setDirectDialogOpen(true)}
                >
                  <Plus aria-hidden="true" className="size-4" />
                  {t("living.newDirectChat")}
                </Button>
              )}
            </section>
          ) : ws.activeRoom ? (
            <LiveRoomStage
              key={ws.activeRoom.id}
              room={ws.activeRoom}
              messages={ws.activeMessages}
              currentUser={{ id: ws.sessionUserId, name: ws.sessionUserName }}
              overlayOpen={ws.roomDialogOpen || ws.groupDialogOpen || ws.directDialogOpen}
              onSendMessage={ws.handleSendRoomMessage}
            />
          ) : (
            <ChatThreadPanel
              key={ws.activeThread.id}
              activeThread={ws.activeThread}
              activeName={ws.activeName}
              sessionUserId={ws.sessionUserId}
              sessionUserName={ws.sessionUserName}
              messagesLoading={ws.messagesLoading}
              shownMessages={ws.shownMessages}
              keepsakeCount={ws.keepsakeCount}
              showKeepsakesOnly={ws.showKeepsakesOnly}
              onToggleKeepsakesOnly={() => ws.setShowKeepsakesOnly((v) => !v)}
              onToggleThreadFlag={ws.toggleThreadFlag}
              onSaveEdit={ws.saveEditedMessage}
              onToggleKeepsake={ws.toggleKeepsake}
              onDeleteMessage={ws.deleteMessage}
              onSendText={ws.handleSendText}
              onSendQuickGesture={ws.handleSendQuickGesture}
            />
          )}
        </div>

        <ConversationsSidebar
          mobileView={ws.mobileView}
          sessionUserId={ws.sessionUserId}
          allContactsCount={ws.allContacts.length}
          listFilter={ws.listFilter}
          onListFilterChange={ws.setListFilter}
          peopleQuery={ws.peopleQuery}
          onPeopleQueryChange={ws.setPeopleQuery}
          effectiveLoading={ws.effectiveLoading}
          totalThreadsCount={ws.threads.length}
          sidebarThreads={ws.sidebarThreads}
          activeThreadId={ws.activeThread?.id || null}
          onSelectThread={ws.selectThread}
          onOpenDirectDialog={() => ws.setDirectDialogOpen(true)}
        />
      </div>

      <NewDirectChatDialog
        open={ws.directDialogOpen}
        onOpenChange={ws.setDirectDialogOpen}
        allContacts={ws.allContacts}
        creating={ws.creating}
        onStartDirect={ws.handleStartDirect}
      />

      <CreateRoomDialog
        open={ws.roomDialogOpen}
        onOpenChange={ws.setRoomDialogOpen}
        creating={ws.creating}
        onSubmit={ws.handleCreateRoom}
      />

      <CreateGroupDialog
        open={ws.groupDialogOpen}
        onOpenChange={ws.setGroupDialogOpen}
        spaces={ws.spaces}
        creating={ws.creating}
        onSubmit={ws.handleCreateGroup}
      />
    </main>
  );
}
