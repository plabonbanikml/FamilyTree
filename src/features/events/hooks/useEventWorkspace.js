"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import {
  findEventMember,
  getDefaultCover,
  rsvpCount,
  taskProgress,
  toLocalDateTimeInput,
} from "@/features/events/utils/events";
import { readFileAsDataUrl } from "@/lib/browserFiles";
import { isEventManager } from "@/features/events/domain/visibility";

const PLANNING_TABS = ["planning", "finance", "polls", "discussion", "photos"];

export function useEventWorkspace({
  event,
  members = [],
  onChange,
  onPatch,
  locale,
  currentUserId = null,
  currentUserName = "",
}) {
  const t = useTranslations("Events");
  const [comment, setComment] = useState("");
  const [editingCommentId, setEditingCommentId] = useState(null);
  const [editingCommentText, setEditingCommentText] = useState("");
  const [task, setTask] = useState("");
  const [expense, setExpense] = useState({ name: "", amount: "" });
  const [contribution, setContribution] = useState("");
  const [pollQuestion, setPollQuestion] = useState("");
  const [pollOptions, setPollOptions] = useState("");
  const [selectedCoOrg, setSelectedCoOrg] = useState("");
  const [viewer, setViewer] = useState(null);
  const [tab, setTab] = useState("overview");

  const intlLocale = locale === "bn" ? "bn-BD" : "en-US";
  const date = new Intl.DateTimeFormat(intlLocale, {
    dateStyle: "full",
    timeStyle: event.allDay ? undefined : "short",
  }).format(new Date(event.start));

  const guests = Array.isArray(event.guests) ? event.guests : [];
  const tasks = Array.isArray(event.tasks) ? event.tasks : [];
  const agenda = Array.isArray(event.agenda) ? event.agenda : [];
  const expenses = Array.isArray(event.expenses) ? event.expenses : [];
  const contributions = Array.isArray(event.contributions) ? event.contributions : [];
  const polls = Array.isArray(event.polls) ? event.polls : [];
  const comments = Array.isArray(event.comments) ? event.comments : [];
  const photos = Array.isArray(event.photos) ? event.photos : [];
  const announcements = Array.isArray(event.announcements) ? event.announcements : [];
  const coOrganizers = Array.isArray(event.coOrganizers) ? event.coOrganizers : [];

  const guestsBy = (status) => rsvpCount({ guests }, status);
  const advanced = event.mode === "planned";
  const now = new Date();
  const msDiff = new Date(event.start).getTime() - now.getTime();
  const isPast = new Date(event.end).getTime() < now.getTime();
  const countdown = Math.max(0, Math.ceil(msDiff / 86400000));

  const meId = currentUserId || "me";
  const myGuest = guests.find((guest) => guest.id === meId || guest.userId === meId);
  const myRsvp = myGuest?.rsvp || null;

  const organizerPerson = findEventMember(members, event.organizerId);
  const organizerDisplay =
    event.organizerName ||
    organizerPerson?.name ||
    (event.organizerId && event.organizerId === currentUserId
      ? t("you")
      : t("familyMember"));

  const money = (amount) =>
    new Intl.NumberFormat(intlLocale, {
      style: "currency",
      currency: "BDT",
      maximumFractionDigits: 0,
    }).format(amount);

  const coverSrc = event.cover || getDefaultCover(event.category);
  const availableCoOrgs = members.filter(
    (m) =>
      (m.userId || m.id) !== event.organizerId &&
      !coOrganizers.includes(m.userId || m.id)
  );

  function update(patch) {
    onChange(event.id, (current) => ({ ...current, ...patch }));
  }

  function respond(rsvp) {
    update({
      guests: [
        ...guests.filter((guest) => guest.id !== meId && guest.userId !== meId),
        {
          id: meId,
          userId: meId,
          name: currentUserName || myGuest?.name || t("you"),
          rsvp,
        },
      ],
    });
    onPatch?.(event.id, { action: "rsvp", rsvp });
  }

  function addComment(e) {
    e.preventDefault();
    const text = comment.trim();
    if (!text) return;
    update({
      comments: [
        ...comments,
        {
          id: `comment-${Date.now()}`,
          authorId: meId,
          authorName: currentUserName || t("you"),
          text,
          time: new Date().toISOString(),
        },
      ],
    });
    setComment("");
    onPatch?.(event.id, { action: "addComment", text });
  }

  function saveCommentEdit(commentId) {
    const text = editingCommentText.trim();
    if (!text) return;
    update({
      comments: comments.map((item) =>
        item.id === commentId ? { ...item, text } : item
      ),
    });
    setEditingCommentId(null);
    setEditingCommentText("");
    onPatch?.(event.id, { action: "editComment", commentId, text });
  }

  function deleteComment(id) {
    update({ comments: comments.filter((c) => c.id !== id) });
    onPatch?.(event.id, { action: "deleteComment", commentId: id });
  }

  function addTask(e) {
    e.preventDefault();
    const title = task.trim();
    if (!title) return;
    const due = (toLocalDateTimeInput(event.start) || event.start).slice(0, 10);
    const assignee = currentUserName || t("you");
    update({
      tasks: [
        ...tasks,
        {
          id: `task-${Date.now()}`,
          title,
          assignee,
          due,
          priority: "medium",
          done: false,
        },
      ],
    });
    setTask("");
    onPatch?.(event.id, { action: "addTask", title, assignee, due, priority: "medium" });
  }

  function addExpense(e) {
    e.preventDefault();
    const name = expense.name.trim();
    const amount = Number(expense.amount);
    if (!name || amount <= 0) return;
    update({
      expenses: [
        ...expenses,
        {
          id: `expense-${Date.now()}`,
          name,
          amount,
          category: "other",
          paidBy: currentUserName || t("you"),
          status: "pending",
        },
      ],
    });
    setExpense({ name: "", amount: "" });
    onPatch?.(event.id, { action: "addExpense", name, amount, category: "other" });
  }

  function addContribution(e) {
    e.preventDefault();
    const amount = Number(contribution);
    if (amount <= 0) return;
    update({
      contributions: [
        ...contributions,
        {
          id: `contrib-${Date.now()}`,
          memberName: currentUserName || t("you"),
          amount,
          status: "paid",
        },
      ],
    });
    setContribution("");
    onPatch?.(event.id, { action: "addContribution", amount });
  }

  function addPoll(e) {
    e.preventDefault();
    const question = pollQuestion.trim();
    const options = pollOptions
      .split(",")
      .map((value) => value.trim())
      .filter(Boolean);
    if (!question || options.length < 2) return;
    update({
      polls: [
        ...polls,
        {
          id: `poll-${Date.now()}`,
          question,
          options: options.map((label) => ({
            id: `option-${Math.random().toString(36).slice(2, 7)}`,
            label,
            votes: [],
          })),
          closed: false,
          voterIds: [],
        },
      ],
    });
    setPollQuestion("");
    setPollOptions("");
    onPatch?.(event.id, { action: "addPoll", question, options });
  }

  function addPhotos(e) {
    const files = Array.from(e.target.files || []);
    Promise.all(
      files.map(async (file) => ({
        src: await readFileAsDataUrl(file),
        name: file.name,
      }))
    ).then((nextPhotos) => {
      const valid = nextPhotos.filter((entry) => entry.src);
      if (valid.length) {
        update({ photos: [...photos, ...valid] });
        onPatch?.(event.id, { action: "addPhoto", photos: valid });
      }
    });
    e.target.value = "";
  }

  function addCoOrganizer() {
    if (!selectedCoOrg) return;
    update({ coOrganizers: [...new Set([...coOrganizers, selectedCoOrg])] });
    onPatch?.(event.id, { action: "addCoOrganizer", coOrganizerId: selectedCoOrg });
    setSelectedCoOrg("");
  }

  function persistPatch(payload) {
    onPatch?.(event.id, payload);
  }

  const canManage = isEventManager(event, currentUserId);
  const allTabs = [
    "overview",
    "guests",
    ...(advanced ? PLANNING_TABS : []),
    ...(canManage ? ["settings"] : []),
  ];
  const activeTab = allTabs.includes(tab) ? tab : "overview";
  const progressValue = taskProgress({ tasks });

  return {
    intlLocale,
    date,
    guests,
    tasks,
    agenda,
    expenses,
    contributions,
    polls,
    comments,
    photos,
    announcements,
    coOrganizers,
    guestsBy,
    advanced,
    canManage,
    isPast,
    countdown,
    meId,
    myRsvp,
    organizerDisplay,
    money,
    coverSrc,
    availableCoOrgs,
    allTabs,
    progressValue,
    tab: activeTab,
    setTab,
    viewer,
    setViewer,
    comment,
    setComment,
    editingCommentId,
    setEditingCommentId,
    editingCommentText,
    setEditingCommentText,
    task,
    setTask,
    expense,
    setExpense,
    contribution,
    setContribution,
    pollQuestion,
    setPollQuestion,
    pollOptions,
    setPollOptions,
    selectedCoOrg,
    setSelectedCoOrg,
    update,
    persistPatch,
    respond,
    addComment,
    saveCommentEdit,
    deleteComment,
    addTask,
    addExpense,
    addContribution,
    addPoll,
    addPhotos,
    addCoOrganizer,
  };
}
