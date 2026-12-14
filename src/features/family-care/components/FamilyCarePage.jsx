"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  Activity,
  Apple,
  CalendarDays,
  Check,
  CheckCheck,
  Clock3,
  Droplets,
  HeartHandshake,
  HeartPulse,
  History,
  Pill,
  Plus,
  ShieldCheck,
  UsersRound,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useCare } from "@/features/family-care/context/CareContext";
import { CareTaskDialog } from "@/features/family-care/components/CareTaskDialog";
import { CARE_CATEGORIES, canAccessCare, hasScheduleConflict, isValidCareRange, listOccurrences, updateOccurrence } from "@/features/family-care/utils/care";

const ICONS = {
  medical: Pill,
  nutrition: Apple,
  hydration: Droplets,
  physical: Activity,
  appointment: CalendarDays,
  wellness: HeartPulse,
  daily: HeartHandshake,
  custom: ShieldCheck,
};

const TODAY = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" });
const careId = (prefix) => `${prefix}-${globalThis.crypto?.randomUUID?.() || Math.random().toString(36).slice(2, 9)}`;

export function FamilyCarePage() {
  const t = useTranslations("FamilyCare");
  const locale = useLocale();
  const fileRef = useRef(null);
  const { care, setCare } = useCare();
  const [people, setPeople] = useState([]);
  const [tab, setTab] = useState("today");
  const [range, setRange] = useState("day");
  const [shift, setShift] = useState(0);
  const [prescriptionRecipient, setPrescriptionRecipient] = useState("");
  const [prescriptionForm, setPrescriptionForm] = useState({ medicine: "", doctor: "", date: TODAY, notes: "" });
  const [preview, setPreview] = useState(null);
  const [requestOpen, setRequestOpen] = useState(false);
  const [requestTarget, setRequestTarget] = useState("");
  const [requestCategories, setRequestCategories] = useState(["daily", "wellness"]);
  const [scheduleMedicine, setScheduleMedicine] = useState(null);
  const [dbMode, setDbMode] = useState(false);
  const [scheduleForm, setScheduleForm] = useState({
    title: "",
    dosage: "",
    instructions: "",
    startDate: TODAY,
    endDate: TODAY,
    times: "08:00",
  });

  useEffect(() => {
    let activeReq = true;
    fetch("/api/family-care")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!activeReq || !data?.currentUserId) return;
        setCare((current) => ({
          ...current,
          currentUserId: data.currentUserId,
          currentPersonId: data.currentPersonId,
          grants: (data.grants || []).map((g) => ({
            id: g.id,
            caregiverId: g.caregiverId,
            recipientId: g.recipientPersonId || g.recipientName,
            categories: g.categories || [],
            status: g.status,
          })),
          tasks: (data.tasks || []).map((tk) => ({
            id: tk.id,
            recipientId: tk.recipientPersonId || tk.recipientName,
            title: tk.title,
            category: tk.category,
            instructions: tk.instructions || "",
            startDate: tk.startDate,
            endDate: tk.endDate,
            times: tk.times || ["09:00"],
            recurrence: tk.recurrence || "daily",
            weekdays: tk.weekdays || [],
            assignedTo: tk.assignedToUserId || data.currentUserId,
            reminder: tk.reminder || "atTime",
            prescriptionId: tk.prescriptionId || null,
            reviewRequired: Boolean(tk.reviewRequired),
            cancelled: Boolean(tk.cancelled),
            occurrences: tk.occurrences || [],
          })),
            prescriptions: (data.prescriptions || []).map((rx) => ({
            id: rx.id,
            recipientId: rx.recipientPersonId || rx.recipientName,
            medicine: rx.medicine,
            medicines: rx.medicines || [rx.medicine],
            doctor: rx.doctor || "",
            date: rx.date,
            notes: rx.notes || "",
            fileName: rx.fileName || "",
            fileUrl: rx.fileUrl || "",
            sharedWith: rx.sharedWith || [],
            review: Boolean(rx.review),
            schedules: [],
          })),
          requests: (data.grants || []).filter((g) => g.status === "pending" && g.recipientPersonId === data.currentPersonId).map((g) => ({ id: g.id, caregiverId: g.caregiverId, recipientId: g.recipientPersonId || g.recipientName, categories: g.categories || [], status: g.status })),
          activity: [],
        }));
        setDbMode(true);
      })
      .catch(() => {});
    return () => { activeReq = false; };
  }, [setCare]);

  useEffect(() => {
    let active = true;
    fetch("/api/family-spaces", { credentials: "same-origin", cache: "no-store" })
      .then((res) => res.ok ? res.json() : [])
      .then(async (spaces) => Promise.all((spaces || []).map((space) => fetch(`/api/family-spaces/${space.id}`, { credentials: "same-origin", cache: "no-store" }).then((res) => res.ok ? res.json() : null))))
      .then((details) => {
        if (!active) return;
        const loaded = details.filter(Boolean).flatMap((space) => (space.persons || []).map((person) => ({ id: person.id, name: person.name, initials: person.name.trim().split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase() })));
        setPeople(loaded);
        setPrescriptionRecipient((current) => current || loaded[0]?.id || "");
      }).catch(() => {});
    return () => { active = false; };
  }, []);

  const actorId = care.currentUserId;
  const recipientSelfId = care.currentPersonId;
  const grants = (care.grants || []).filter((grant) => grant.status === "accepted");
  const authorizedRecipients = people.filter((person) => person.id === recipientSelfId || CARE_CATEGORIES.some((category) => canAccessCare(grants, actorId, person.id, category)));
  const authorizedCaregivers = [...new Set(grants.filter((grant) => grant.recipientId === recipientSelfId).map((grant) => grant.caregiverId))].map(
    (id) => people.find((person) => person.id === id) || { id, name: t("you"), initials: "DU" },
  );
  const medicalRecipients = people.filter((person) => person.id === recipientSelfId || canAccessCare(grants, actorId, person.id, "medical"));
  const visibleTasks = (care.tasks || []).filter(
    (task) =>
      !task.cancelled &&
      (recipientSelfId === task.recipientId ||
        grants.some((grant) => grant.recipientId === task.recipientId && grant.caregiverId === actorId && grant.categories.includes(task.category))),
  );
  const startDate = new Date(new Date(`${TODAY}T00:00:00Z`).getTime() + shift * (range === "week" ? 7 : 1) * 86400000)
    .toISOString()
    .slice(0, 10);
  const occurrences = listOccurrences(visibleTasks, startDate, range === "week" ? 7 : 1);
  const completedCount = occurrences.filter((item) => item.status === "completed").length;
  const dueCount = occurrences.filter((item) => item.status === "due").length;
  const pendingRequests = (care.requests || []).filter((request) => request.status === "pending" && request.recipientId === recipientSelfId);
  const myCareRequests = (care.requests || []).filter((request) => request.status === "pending" && request.caregiverId === actorId);

  function record(task, occurrence, status) {
    if (occurrence.status === status) {
      toast.info(t("duplicateConfirmation"));
      return;
    }
    if (!dbMode) return;
    fetch(`/api/family-care/${encodeURIComponent(task.id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "recordOccurrence", date: occurrence.date, time: occurrence.time, status }),
    }).then((response) => {
      if (!response.ok) throw new Error("updateFailed");
    setCare((current) => ({
      ...current,
      tasks: updateOccurrence(current.tasks, task.id, occurrence.date, occurrence.time, status, actorId),
      activity: [
        {
          id: careId("history"),
          taskId: task.id,
          recipientId: task.recipientId,
          actorId,
          status,
          date: occurrence.date,
          time: new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }),
          label: task.title,
        },
        ...current.activity,
      ],
    }));
    toast.success(t("statusUpdateSent"));
    }).catch(() => toast.error(t("errors.serverError")));
  }

  async function saveTask(form) {
    if (!isValidCareRange(form.startDate, form.endDate)) return { ok: false, reason: "dateRangeError" };
    if (!form.times.length || form.times.some((time) => !/^([01]\d|2[0-3]):[0-5]\d$/.test(time))) return { ok: false, reason: "invalidTimes" };
    if (new Set(form.times).size !== form.times.length) return { ok: false, reason: "duplicateTimes" };
    if (!form.id && form.recipientId !== recipientSelfId && !canAccessCare(grants, actorId, form.recipientId, form.category)) {
      return { ok: false, reason: "consentRequired" };
    }
    if (form.assignedTo !== actorId && !form.id && !canAccessCare(grants, form.assignedTo, form.recipientId, form.category)) {
      return { ok: false, reason: "caregiverConsentRequired" };
    }
    const task = { ...form, id: form.id || careId("care"), occurrences: form.occurrences || [], prescriptionId: form.prescriptionId || null, cancelled: false };
    if (hasScheduleConflict(care.tasks, task)) return { ok: false, reason: "scheduleConflict" };
    if (dbMode) {
      const recipientName = people.find((p) => p.id === task.recipientId)?.name || task.recipientId;
      try {
      const response = await fetch(form.id ? `/api/family-care/${encodeURIComponent(form.id)}` : "/api/family-care", {
        method: form.id ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: form.id ? "update" : "createTask",
          recipientName,
          recipientPersonId: task.recipientId,
          title: task.title,
          category: task.category,
          instructions: task.instructions,
          startDate: task.startDate,
          endDate: task.endDate,
          times: task.times,
          recurrence: task.recurrence,
          weekdays: task.weekdays,
          reminder: task.reminder,
          assignedToUserId: task.assignedTo,
          prescriptionId: task.prescriptionId,
        }),
      });
      if (!response.ok) throw new Error("saveFailed");
      const saved = await response.json();
      const savedTask = saved.task;
      if (form.id) {
        const updated = { ...task, id: savedTask.id, recipientId: savedTask.recipientPersonId || task.recipientId, assignedTo: task.assignedTo, startDate: task.startDate, endDate: task.endDate };
        setCare((current) => ({ ...current, tasks: current.tasks.map((item) => item.id === updated.id ? updated : item) }));
        return { ok: true };
      }
          const persistedTask = {
            ...task,
            id: savedTask.id,
            recipientId: savedTask.recipientPersonId || task.recipientId,
            assignedTo: savedTask.assignedToUserId || task.assignedTo,
            startDate: savedTask.startDate,
            endDate: savedTask.endDate,
          };
          setCare((current) => ({ ...current, tasks: current.tasks.some((item) => item.id === persistedTask.id) ? current.tasks.map((item) => item.id === persistedTask.id ? persistedTask : item) : [...current.tasks, persistedTask] }));
      } catch { toast.error(t("errors.serverError")); return { ok: false, reason: "consentRequired" }; }
    } else {
      return { ok: false, reason: "consentRequired" };
    }
    return { ok: true };
  }

  async function handleRequest(status, requestId) {
    const request = care.requests.find((item) => item.id === requestId);
    if (!dbMode || !request) return;
    try {
      const response = await fetch("/api/family-care", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "respondAccess", grantId: requestId, status }) });
      if (!response.ok) throw new Error("requestFailed");
    } catch { toast.error(t("errors.serverError")); return; }
    setCare((current) => ({
      ...current,
      requests: current.requests.map((request) => (request.id === requestId ? { ...request, status } : request)),
      grants:
        status === "accepted"
          ? [...current.grants, { ...current.requests.find((request) => request.id === requestId), status: "accepted" }]
          : current.grants,
    }));
  }

  async function sendRequest(e) {
    e.preventDefault();
    if (!dbMode || !requestTarget) return;
    try {
      const person = people.find((item) => item.id === requestTarget);
      const response = await fetch("/api/family-care", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "requestAccess", recipientPersonId: requestTarget, recipientName: person?.name, categories: requestCategories }) });
      if (!response.ok) throw new Error("requestFailed");
      const data = await response.json();
    setCare((current) => ({
      ...current,
      requests: [...current.requests, { id: data.grant.id, caregiverId: actorId, recipientId: requestTarget, categories: requestCategories, status: "pending" }],
    }));
    setRequestOpen(false);
    toast.success(t("requestSent"));
    } catch { toast.error(t("errors.serverError")); }
  }

  async function revoke(grant) {
    if (!dbMode) return;
    try {
      const response = await fetch("/api/family-care", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "respondAccess", grantId: grant.id, status: "revoked" }) });
      if (!response.ok) throw new Error("revokeFailed");
    } catch { toast.error(t("errors.serverError")); return; }
    setCare((current) => ({ ...current, grants: current.grants.filter((item) => item !== grant) }));
    toast.success(t("accessRevoked"));
  }

  async function addPrescription(e) {
    e.preventDefault();
    if (!prescriptionForm.medicine.trim()) return;
    if (!medicalRecipients.some((person) => person.id === prescriptionRecipient)) return;
    const rx = {
      ...prescriptionForm,
      recipientId: prescriptionRecipient,
      medicines: prescriptionForm.medicine.split(",").map((item) => item.trim()).filter(Boolean),
      id: careId("prescription"),
      medicine: prescriptionForm.medicine.trim(),
      fileName: "",
      sharedWith: actorId === prescriptionRecipient ? [] : [actorId],
      review: false,
      schedules: [],
    };
    if (dbMode) {
      const recipientName = people.find((p) => p.id === prescriptionRecipient)?.name || prescriptionRecipient;
      try {
      const response = await fetch("/api/family-care", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "addPrescription",
          recipientName,
          recipientPersonId: prescriptionRecipient,
          medicine: rx.medicine,
          doctor: rx.doctor,
          date: rx.date,
          notes: rx.notes,
        }),
      });
      if (!response.ok) throw new Error("saveFailed");
      const saved = await response.json();
      setCare((current) => ({ ...current, prescriptions: [...current.prescriptions, { ...rx, id: saved.prescription.id }] }));
      } catch { toast.error(t("errors.serverError")); return; }
    } else {
      toast.error(t("errors.serverError"));
      return;
    }
    setPrescriptionForm({ medicine: "", doctor: "", date: TODAY, notes: "" });
    toast.success(t("statusUpdateSent"));
  }

  function pickRxFile(e, id) {
    const file = e.target.files?.[0];
    if (!file) return;
    setCare((current) => ({
      ...current,
      prescriptions: current.prescriptions.map((rx) =>
        rx.id === id ? { ...rx, fileName: file.name, fileType: file.type, fileUrl: URL.createObjectURL(file), review: true } : rx,
      ),
      tasks: current.tasks.map((task) => (task.prescriptionId === id ? { ...task, reviewRequired: true } : task)),
    }));
    e.target.value = "";
  }

  function createMedicineSchedule(e) {
    e.preventDefault();
    const rx = care.prescriptions.find((item) => item.id === scheduleMedicine);
    const times = scheduleForm.times.split(",").map((item) => item.trim()).filter(Boolean);
    if (!rx || !times.length || !isValidCareRange(scheduleForm.startDate, scheduleForm.endDate)) return;
    const task = {
      recipientId: rx.recipientId,
      title: scheduleForm.title.trim() || rx.medicine,
      category: "medical",
      instructions: [scheduleForm.dosage, scheduleForm.instructions].filter(Boolean).join(" · "),
      startDate: scheduleForm.startDate,
      endDate: scheduleForm.endDate,
      times,
      recurrence: "daily",
      assignedTo: actorId,
      reminder: "atTime",
      prescriptionId: rx.id,
      occurrences: [],
    };
    if (hasScheduleConflict(care.tasks, task)) {
      toast.error(t("scheduleConflict"));
      return;
    }
    saveTask(task).then((result) => { if (!result?.ok) return; setCare((current) => ({ ...current, prescriptions: current.prescriptions.map((item) => item.id === rx.id ? { ...item, schedules: [...item.schedules, task.id] } : item) })); setScheduleMedicine(null); });
  }

  function taskCard(item) {
    const Icon = ICONS[item.task.category] || ShieldCheck;
    const recipient = people.find((person) => person.id === item.task.recipientId);
    const portrait = CARE_PORTRAITS[item.task.recipientId];

    return (
      <article
        key={item.occurrenceId}
        className="rounded-2xl border border-border/80 bg-surface p-4 shadow-2xs transition-colors hover:border-primary/35 sm:p-5"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-teal-500/12 text-teal-700 dark:text-teal-400">
              <Icon aria-hidden="true" className="size-5" />
            </span>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-foreground">{item.task.title}</h3>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <span>{t(`categories.${item.task.category}`)}</span>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-foreground">{item.time}</span>
                {recipient && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1.5">
                      {portrait && (
                        <span className="relative size-4 overflow-hidden rounded-full">
                          <Image src={portrait} alt={recipient.name} fill sizes="16px" className="object-cover" />
                        </span>
                      )}
                      {recipient.name}
                    </span>
                  </>
                )}
              </div>
              <p className="mt-2 text-xs leading-relaxed text-foreground/85">{item.task.instructions}</p>
              {item.task.reviewRequired && (
                <p className="mt-2 text-xs font-medium text-warning">{t("prescriptionReview")}</p>
              )}
            </div>
          </div>

          <span
            className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
              item.status === "completed"
                ? "bg-emerald-500/12 text-emerald-700"
                : item.status === "due"
                  ? "bg-amber-500/15 text-amber-800"
                  : "bg-secondary-surface text-muted-foreground"
            }`}
          >
            {t(`statuses.${item.status}`)}
          </span>
        </div>

        {actorId === item.task.assignedTo && ["due", "upcoming", "unconfirmed", "snoozed"].includes(item.status) && (
          <div className="mt-4 flex flex-wrap gap-2">
            <Button type="button" size="sm" className="h-9 rounded-xl" onClick={() => record(item.task, item, "completed")}>
              <Check aria-hidden="true" className="size-4" />
              {item.task.category === "medical" ? t("markTaken") : t("markComplete")}
            </Button>
            <Button type="button" size="sm" variant="outline" className="h-9 rounded-xl" onClick={() => record(item.task, item, "snoozed")}>
              {t("snooze")}
            </Button>
            <Button type="button" size="sm" variant="ghost" className="h-9 rounded-xl" onClick={() => record(item.task, item, "skipped")}>
              {t("skip")}
            </Button>
          </div>
        )}
        {actorId !== item.task.assignedTo && ["completed", "snoozed", "skipped"].includes(item.status) && (
          <p className="mt-3 flex items-center gap-1.5 text-xs font-medium text-emerald-700">
            <CheckCheck aria-hidden="true" className="size-4" />
            {t("recipientUpdated")}
          </p>
        )}
      </article>
    );
  }

  const statTiles = [
    { icon: CalendarDays, count: occurrences.length, label: "scheduledToday", tone: "bg-primary-soft text-primary" },
    { icon: Clock3, count: dueCount, label: "dueNow", tone: "bg-amber-500/15 text-amber-700" },
    { icon: CheckCheck, count: completedCount, label: "completedToday", tone: "bg-emerald-500/12 text-emerald-700" },
    { icon: UsersRound, count: pendingRequests.length, label: "pendingRequests", tone: "bg-sky-500/12 text-sky-700" },
  ];

  return (
    <main id="main-content" className="mx-auto min-w-0 max-w-7xl space-y-4 pb-8">
      <Tabs value={tab} onValueChange={setTab} className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="max-w-full overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <TabsList className="h-auto w-max rounded-xl bg-secondary-surface/80 p-1">
              {["today", "tasks", "people", "medical", "calendar", "history"].map((key) => (
                <TabsTrigger key={key} value={key} className="rounded-lg px-3.5 py-1.5 text-xs font-semibold">
                  {t(`tabs.${key}`)}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>

          <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2">
            <CareTaskDialog
              onSave={saveTask}
              eligiblePeople={authorizedRecipients}
              eligibleCaregivers={[{ id: actorId, name: t("you") }, ...people.filter((person) => person.id !== recipientSelfId)]}
              canAssign={(caregiverId, recipientId, category) =>
                caregiverId === actorId || canAccessCare(grants, caregiverId, recipientId, category)
              }
            />
          </div>
        </div>

        <TabsContent value="today" className="mt-0 space-y-5">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {statTiles.map(({ icon: Icon, count, label, tone }) => (
              <section key={label} className="flex items-center gap-3.5 rounded-2xl border border-border/80 bg-surface p-4 shadow-2xs">
                <span className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${tone}`}>
                  <Icon aria-hidden="true" className="size-5" />
                </span>
                <div>
                  <p className="text-xl font-bold tabular-nums text-foreground">{count}</p>
                  <p className="text-xs text-muted-foreground">{t(label)}</p>
                </div>
              </section>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-section font-semibold text-foreground">{t("todaysSchedule")}</h2>
              <p className="text-xs text-muted-foreground">
                {new Intl.DateTimeFormat(locale, { dateStyle: "full" }).format(new Date(`${startDate}T12:00`))}
              </p>
            </div>
            <div className="flex gap-1 rounded-xl bg-secondary-surface/80 p-1">
              <Button type="button" size="sm" variant={range === "day" ? "secondary" : "ghost"} className="h-7 rounded-lg text-xs" onClick={() => setRange("day")}>
                {t("dayView")}
              </Button>
              <Button type="button" size="sm" variant={range === "week" ? "secondary" : "ghost"} className="h-7 rounded-lg text-xs" onClick={() => setRange("week")}>
                {t("weekView")}
              </Button>
            </div>
          </div>

          {range === "week" && (
            <div className="flex gap-2">
              <Button size="sm" variant="outline" className="rounded-xl text-xs" onClick={() => setShift((value) => value - 1)}>
                {t("previousWeek")}
              </Button>
              <Button size="sm" variant="outline" className="rounded-xl text-xs" onClick={() => setShift((value) => value + 1)}>
                {t("nextWeek")}
              </Button>
            </div>
          )}

          <div className="grid gap-3.5 lg:grid-cols-2">
            {occurrences.length ? (
              occurrences.map(taskCard)
            ) : (
              <p className="rounded-2xl border border-dashed bg-surface p-8 text-center text-xs text-muted-foreground lg:col-span-2">
                {t("noTasksToday")}
              </p>
            )}
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <section className="rounded-2xl border border-border/80 bg-surface p-4 shadow-2xs">
              <h2 className="text-sm font-bold text-foreground">{t("peopleCareFor")}</h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {authorizedRecipients.map((person) => (
                  <span
                    key={person.id}
                    className="inline-flex items-center gap-2 rounded-full border border-border/75 bg-background py-1 pl-1 pr-3 text-xs font-medium text-foreground"
                    lang="en"
                  >
                    <span className="relative size-6 overflow-hidden rounded-full bg-primary-soft">
                      {CARE_PORTRAITS[person.id] && (
                        <Image src={CARE_PORTRAITS[person.id]} alt={person.name} fill sizes="24px" className="object-cover" />
                      )}
                    </span>
                    {person.name}
                  </span>
                ))}
                {!authorizedRecipients.length && <p className="text-xs text-muted-foreground">{t("noCareConnections")}</p>}
              </div>
            </section>
            <section className="rounded-2xl border border-border/80 bg-surface p-4 shadow-2xs">
              <h2 className="text-sm font-bold text-foreground">{t("myCaregivers")}</h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {authorizedCaregivers.map((person) => (
                  <span
                    key={person.id}
                    className="inline-flex items-center gap-2 rounded-full border border-border/75 bg-background py-1 pl-1 pr-3 text-xs font-medium text-foreground"
                    lang="en"
                  >
                    <span className="relative size-6 overflow-hidden rounded-full bg-secondary-surface">
                      {CARE_PORTRAITS[person.id] && (
                        <Image src={CARE_PORTRAITS[person.id]} alt={person.name} fill sizes="24px" className="object-cover" />
                      )}
                    </span>
                    {person.name}
                  </span>
                ))}
                {!authorizedCaregivers.length && <p className="text-xs text-muted-foreground">{t("noCareConnections")}</p>}
              </div>
            </section>
          </div>
        </TabsContent>

        <TabsContent value="tasks" className="mt-0 space-y-4">
          <div className="grid gap-3.5 md:grid-cols-2">
            {visibleTasks.map((task) => (
              <article key={task.id} className="rounded-2xl border border-border/80 bg-surface p-4 shadow-2xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-bold text-foreground">{task.title}</h2>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {t(`categories.${task.category}`)} · {people.find((person) => person.id === task.recipientId)?.name} · {task.times.join(", ")}
                    </p>
                  </div>
                  <span className="rounded-full bg-secondary-surface px-2.5 py-0.5 text-[11px] font-medium">
                    {t(`recurrences.${task.recurrence}`)}
                  </span>
                </div>
                <p className="mt-2.5 text-xs leading-relaxed text-foreground/85">{task.instructions}</p>
                {task.reviewRequired && (
                  <p className="mt-2 text-xs font-medium text-warning">{t("prescriptionReview")}</p>
                )}
                <p className="mt-2 text-xs text-muted-foreground">
                  {task.startDate} — {task.endDate} · {t("assignedCaregiver")}: {people.find((person) => person.id === task.assignedTo)?.name || t("you")}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <CareTaskDialog
                    task={task}
                    onSave={saveTask}
                    eligiblePeople={[people.find((person) => person.id === task.recipientId) || { id: task.recipientId, name: t("you") }]}
                    eligibleCaregivers={[{ id: actorId, name: t("you") }, ...people.filter((person) => person.id !== recipientSelfId)]}
                    canAssign={(caregiverId, recipientId, category) =>
                      caregiverId === actorId || canAccessCare(grants, caregiverId, recipientId, category)
                    }
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="rounded-xl text-xs"
                    onClick={() => {
                      setCare((current) => ({
                        ...current,
                        tasks: current.tasks.map((item) => (item.id === task.id ? { ...item, cancelled: true } : item)),
                      }));
                      if (dbMode) {
                        fetch(`/api/family-care/${encodeURIComponent(task.id)}`, {
                          method: "PATCH",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ action: "cancel" }),
                        }).catch(() => {});
                      }
                      toast.success(t("statusUpdateSent"));
                    }}
                  >
                    {t("cancelSchedule")}
                  </Button>
                  {task.category === "medical" && (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="rounded-xl text-xs"
                      onClick={() => {
                        setCare((current) => ({
                          ...current,
                          tasks: current.tasks.map((item) => (item.id === task.id ? { ...item, reviewRequired: true } : item)),
                        }));
                        toast.success(t("statusUpdateSent"));
                      }}
                    >
                      {t("flagForReview")}
                    </Button>
                  )}
                </div>
              </article>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="people" className="mt-0 grid gap-5 lg:grid-cols-2">
          <section className="rounded-2xl border border-border/80 bg-surface p-5 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-foreground">{t("careConnections")}</h2>
                <p className="mt-0.5 text-xs text-muted-foreground">{t("consentPrivateNote")}</p>
              </div>
          {dbMode && (
                <Dialog open={requestOpen} onOpenChange={setRequestOpen}>
                  <DialogTrigger asChild>
                    <Button size="sm" variant="outline" className="rounded-xl text-xs">
                      {t("requestCareAccess")}
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="rounded-2xl">
                    <DialogHeader>
                      <DialogTitle>{t("requestCareAccess")}</DialogTitle>
                      <DialogDescription>{t("consentPrivateNote")}</DialogDescription>
                    </DialogHeader>
                    <form onSubmit={sendRequest} className="space-y-4">
                      <label className="block space-y-2 text-xs font-semibold">
                        {t("person")}
                        <Select value={requestTarget} onValueChange={setRequestTarget}>
                          <SelectTrigger aria-label={t("person")} className="w-full rounded-xl">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {people.filter((person) => person.id !== recipientSelfId).map((person) => (
                              <SelectItem key={person.id} value={person.id}>
                                {person.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </label>
                      <fieldset>
                        <legend className="mb-2 text-xs font-semibold">{t("permissionCategories")}</legend>
                        <div className="grid grid-cols-2 gap-2">
                          {CARE_CATEGORIES.map((category) => (
                            <label key={category} className="flex items-center gap-2 text-xs">
                              <input
                                type="checkbox"
                                checked={requestCategories.includes(category)}
                                onChange={(e) =>
                                  setRequestCategories((current) =>
                                    e.target.checked ? [...current, category] : current.filter((item) => item !== category),
                                  )
                                }
                                className="accent-primary"
                              />
                              {t(`categories.${category}`)}
                            </label>
                          ))}
                        </div>
                      </fieldset>
                      <Button type="submit" className="rounded-xl">{t("sendRequest")}</Button>
                    </form>
                  </DialogContent>
                </Dialog>
              )}
            </div>
            <div className="mt-4 space-y-2">
              {grants.map((grant) => {
                const recipient = people.find((person) => person.id === grant.recipientId);
                const caregiver = people.find((person) => person.id === grant.caregiverId);
                return (
                  <div key={`${grant.caregiverId}-${grant.recipientId}`} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-secondary-surface/70 p-3">
                    <p className="text-xs font-medium">
                      <span lang="en">{caregiver?.name || t("you")}</span> → <span lang="en">{recipient?.name || t("you")}</span>
                      <small className="block text-[11px] text-muted-foreground">
                        {grant.categories.map((key) => t(`categories.${key}`)).join(", ")}
                      </small>
                    </p>
                    <Button type="button" variant="ghost" size="sm" className="h-8 rounded-lg text-xs" onClick={() => revoke(grant)}>
                      {t("revokeAccess")}
                    </Button>
                  </div>
                );
              })}
            </div>
            <h3 className="mt-5 text-xs font-bold uppercase tracking-wider text-muted-foreground">{t("pendingCareRequests")}</h3>
            {pendingRequests.map((request) => (
              <div key={request.id} className="mt-2 rounded-xl border border-border/75 p-3">
                <p className="text-xs font-semibold" lang="en">{people.find((person) => person.id === request.caregiverId)?.name}</p>
                <p className="text-xs text-muted-foreground">{request.categories.map((key) => t(`categories.${key}`)).join(", ")}</p>
                <div className="mt-2 flex gap-2">
                  <Button size="sm" className="h-8 rounded-lg text-xs" onClick={() => handleRequest("accepted", request.id)}>{t("accept")}</Button>
                  <Button size="sm" variant="outline" className="h-8 rounded-lg text-xs" onClick={() => handleRequest("declined", request.id)}>{t("decline")}</Button>
                </div>
              </div>
            ))}
            <h3 className="mt-5 text-xs font-bold uppercase tracking-wider text-muted-foreground">{t("requestsIHaveSent")}</h3>
            {myCareRequests.map((request) => (
              <p key={request.id} className="mt-2 text-xs text-muted-foreground" lang="en">
                {people.find((person) => person.id === request.recipientId)?.name} · {t("awaitingConsent")}
              </p>
            ))}
          </section>

          <section className="rounded-2xl border border-border/80 bg-surface p-5 shadow-2xs">
            <h2 className="text-sm font-bold text-foreground">{t("careActivity")}</h2>
            <div className="mt-3 space-y-2">
              {care.activity
                .filter((item) => visibleTasks.some((task) => task.id === item.taskId))
                .slice(0, 8)
                .map((item) => (
                  <p key={item.id} className="flex items-center gap-2 rounded-xl bg-secondary-surface/60 px-3 py-2 text-xs">
                    <CheckCheck aria-hidden="true" className="size-4 text-emerald-600" />
                    <span className="font-medium text-foreground">{item.label}</span>
                    <span className="text-muted-foreground">· {t(`statuses.${item.status}`)}</span>
                    <time className="ml-auto text-[11px] text-muted-foreground">
                      {item.date} {item.time}
                    </time>
                  </p>
                ))}
            </div>
          </section>
        </TabsContent>

        <TabsContent value="medical" className="mt-0 space-y-4">
          <section className="rounded-xl border border-amber-300/60 bg-amber-50/75 px-4 py-3 text-xs text-amber-950">
            <ShieldCheck aria-hidden="true" className="mr-2 inline size-4 text-amber-700" />
            {t("medicalDisclaimer")}
          </section>
          <form onSubmit={addPrescription} className="grid gap-3 rounded-2xl border border-border/80 bg-surface p-4 shadow-2xs md:grid-cols-5">
            <Select value={prescriptionRecipient} onValueChange={setPrescriptionRecipient}>
              <SelectTrigger className="w-full rounded-xl" aria-label={t("recipient")}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {medicalRecipients.map((person) => (
                  <SelectItem key={person.id} value={person.id}>
                    {person.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Input
              value={prescriptionForm.medicine}
              onChange={(e) => setPrescriptionForm({ ...prescriptionForm, medicine: e.target.value })}
              placeholder={t("medicineName")}
              aria-label={t("medicineName")}
              required
              className="rounded-xl"
            />
            <Input
              value={prescriptionForm.doctor}
              onChange={(e) => setPrescriptionForm({ ...prescriptionForm, doctor: e.target.value })}
              placeholder={t("doctorName")}
              aria-label={t("doctorName")}
              className="rounded-xl"
            />
            <Input
              type="date"
              value={prescriptionForm.date}
              onChange={(e) => setPrescriptionForm({ ...prescriptionForm, date: e.target.value })}
              aria-label={t("prescriptionDate")}
              className="rounded-xl"
            />
            <Button type="submit" className="rounded-xl">
              <Plus aria-hidden="true" className="size-4" />
              {t("addPrescription")}
            </Button>
            <Textarea
              className="rounded-xl md:col-span-5"
              value={prescriptionForm.notes}
              onChange={(e) => setPrescriptionForm({ ...prescriptionForm, notes: e.target.value })}
              placeholder={t("optionalNotes")}
              aria-label={t("optionalNotes")}
            />
          </form>
          <input
            ref={fileRef}
            type="file"
            accept="image/*,.pdf"
            className="sr-only"
            aria-label={t("selectPrescriptionFile")}
            onChange={(e) => pickRxFile(e, e.target.dataset.rx)}
          />
          {(care.prescriptions || [])
          .filter((rx) => recipientSelfId === rx.recipientId || (rx.sharedWith.includes(actorId) && canAccessCare(grants, actorId, rx.recipientId, "medical")))
            .map((rx) => (
              <article key={rx.id} className="rounded-2xl border border-border/80 bg-surface p-4 shadow-2xs">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-bold text-foreground">{rx.medicine}</h2>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {rx.doctor} · {rx.date}
                    </p>
                    <p className="mt-2 text-xs text-foreground/85">{rx.notes}</p>
                    {rx.review && <p className="mt-2 text-xs font-medium text-warning">{t("prescriptionReview")}</p>}
                    {rx.fileName && (
                      <button
                        type="button"
                        className="mt-2 text-xs font-semibold text-primary underline"
                        onClick={() => setPreview({ url: rx.fileUrl, type: rx.fileType, name: rx.fileName })}
                      >
                        {rx.fileName}
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="rounded-xl text-xs"
                      onClick={() => {
                        fileRef.current.dataset.rx = rx.id;
                        fileRef.current.click();
                      }}
                    >
                      {t("selectPrescriptionFile")}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      className="rounded-xl text-xs"
                      onClick={() => {
                        setScheduleMedicine(rx.id);
                        setScheduleForm({ ...scheduleForm, title: rx.medicine });
                      }}
                    >
                      {t("createMedicationSchedule")}
                    </Button>
                    {people.filter((person) => person.id !== recipientSelfId && canAccessCare(grants, person.id, rx.recipientId, "medical")).map((person) => (
                      <Button
                        key={person.id}
                        type="button"
                        size="sm"
                        variant="ghost"
                        className="rounded-xl text-xs"
                        onClick={async () => {
                          try {
                            const response = await fetch("/api/family-care", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "toggleSharePrescription", prescriptionId: rx.id, targetUserId: person.id }) });
                            if (!response.ok) throw new Error("shareFailed");
                            setCare((current) => ({ ...current, prescriptions: current.prescriptions.map((item) => item.id === rx.id ? { ...item, sharedWith: item.sharedWith.includes(person.id) ? item.sharedWith.filter((id) => id !== person.id) : [...item.sharedWith, person.id] } : item) }));
                          } catch { toast.error(t("errors.serverError")); }
                        }}
                      >
                        {rx.sharedWith.includes(person.id) ? t("unshareWith", { name: person.name }) : t("shareWith", { name: person.name })}
                      </Button>
                    ))}
                  </div>
                </div>
              </article>
            ))}
        </TabsContent>

        <TabsContent value="calendar" className="mt-0">
          <section className="rounded-2xl border border-border/80 bg-surface p-5 shadow-2xs">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-foreground">{t("careCalendar")}</h2>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" className="rounded-xl text-xs" onClick={() => setShift((value) => value - 1)}>
                  {t("previous")}
                </Button>
                <Button size="sm" variant="outline" className="rounded-xl text-xs" onClick={() => setShift((value) => value + 1)}>
                  {t("next")}
                </Button>
              </div>
            </div>
            <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {listOccurrences(visibleTasks, startDate, 7).map((item) => (
                <div key={item.occurrenceId} className="rounded-xl border border-border/70 bg-background/60 p-3">
                  <p className="text-xs font-semibold text-primary">
                    {new Intl.DateTimeFormat(locale, { weekday: "short", month: "short", day: "numeric" }).format(new Date(`${item.date}T12:00`))} · {item.time}
                  </p>
                  <p className="mt-1 text-sm font-semibold text-foreground">{item.task.title}</p>
                  <p className="text-xs text-muted-foreground">{t(`statuses.${item.status}`)}</p>
                </div>
              ))}
            </div>
          </section>
        </TabsContent>

        <TabsContent value="history" className="mt-0">
          <section className="rounded-2xl border border-border/80 bg-surface p-5 shadow-2xs">
            <h2 className="text-sm font-bold text-foreground">{t("activityHistory")}</h2>
            <div className="mt-3 divide-y divide-border/70">
              {(care.activity || []).map((item) => (
                <div key={item.id} className="flex flex-wrap items-center gap-2 py-3 text-xs">
                  <History aria-hidden="true" className="size-4 text-primary" />
                  <span className="font-semibold text-foreground">{item.label}</span>
                  <span className="rounded-full bg-secondary-surface px-2.5 py-0.5 text-[11px] font-medium">
                    {t(`statuses.${item.status}`)}
                  </span>
                  <time className="ml-auto text-muted-foreground">
                    {item.date} · {item.time}
                  </time>
                  <span className="text-muted-foreground">
                    {t("confirmedBy")} {people.find((person) => person.id === item.actorId)?.name || t("you")}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </TabsContent>
      </Tabs>

      <Dialog open={scheduleMedicine !== null} onOpenChange={(open) => { if (!open) setScheduleMedicine(null); }}>
        <DialogContent className="rounded-2xl">
          <DialogHeader>
            <DialogTitle>{t("createMedicationSchedule")}</DialogTitle>
            <DialogDescription>{t("manualScheduleNote")}</DialogDescription>
          </DialogHeader>
          <form onSubmit={createMedicineSchedule} className="space-y-3">
            <Input value={scheduleForm.title} onChange={(e) => setScheduleForm({ ...scheduleForm, title: e.target.value })} placeholder={t("medicineName")} aria-label={t("medicineName")} required className="rounded-xl" />
            <Input value={scheduleForm.dosage} onChange={(e) => setScheduleForm({ ...scheduleForm, dosage: e.target.value })} placeholder={t("prescribedDosage")} aria-label={t("prescribedDosage")} className="rounded-xl" />
            <Input value={scheduleForm.instructions} onChange={(e) => setScheduleForm({ ...scheduleForm, instructions: e.target.value })} placeholder={t("instructions")} aria-label={t("instructions")} className="rounded-xl" />
            <div className="grid grid-cols-2 gap-2">
              <Input type="date" value={scheduleForm.startDate} onChange={(e) => setScheduleForm({ ...scheduleForm, startDate: e.target.value })} aria-label={t("startDate")} className="rounded-xl" />
              <Input type="date" value={scheduleForm.endDate} onChange={(e) => setScheduleForm({ ...scheduleForm, endDate: e.target.value })} aria-label={t("endDate")} className="rounded-xl" />
            </div>
            <Input value={scheduleForm.times} onChange={(e) => setScheduleForm({ ...scheduleForm, times: e.target.value })} placeholder={t("timesHint")} aria-label={t("timesHint")} className="rounded-xl" />
            <p className="text-xs text-muted-foreground">{t("noMedicalAdvice")}</p>
            <Button type="submit" className="rounded-xl">{t("saveSchedule")}</Button>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={preview !== null} onOpenChange={(open) => { if (!open) setPreview(null); }}>
        <DialogContent className="rounded-2xl">
          <DialogHeader>
            <DialogTitle>{t("prescriptionPreview")}</DialogTitle>
            <DialogDescription>{t("localFileNotice")}</DialogDescription>
          </DialogHeader>
          {preview &&
            (preview.type?.startsWith("image/") ? (
              <div className="relative h-[60vh] w-full">
                <Image src={preview.url} alt={preview.name} fill sizes="600px" className="object-contain" unoptimized />
              </div>
            ) : (
              <iframe src={preview.url} title={preview.name} className="h-[70vh] w-full rounded-xl border" />
            ))}
        </DialogContent>
      </Dialog>
    </main>
  );
}
