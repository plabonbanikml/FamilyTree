"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Heart, LocateFixed, Maximize2, Minus, Plus, ScanSearch } from "lucide-react";
import { MIN_ZOOM, clampZoom, fitTransform, getTreeConnections, getTreeLayout, getTreeParentRoutes } from "@/features/family-tree/utils/familyTree";
import { getGenerationTheme, getMemberPortrait, getSmartRoleKey } from "@/features/family-tree/utils/memberPortraits";
import { Button } from "@/components/ui/button";

export function TreeCanvas({
  members,
  selectedId,
  focusId,
  selfId = null,
  hiddenCounts,
  onSelect,
  topOverlay = null,
}) {
  const t = useTranslations("FamilyTree");
  const workspace = useTranslations("FamilyWorkspace");
  const viewportRef = useRef(null);
  const dragRef = useRef(null);
  const initialFocusId = useRef(selectedId);
  const [transform, setTransform] = useState({ x: 0, y: 0, scale: 1 });
  const [dragging, setDragging] = useState(false);
  const [focusConnections, setFocusConnections] = useState(false);
  const [viewportSize, setViewportSize] = useState({ width: 0, height: 0 });

  const { width: canvasWidth, height: canvasHeight, positions } = useMemo(() => getTreeLayout(members), [members]);
  const connections = useMemo(() => getTreeConnections(members, positions), [members, positions]);
  const parentRoutes = useMemo(() => getTreeParentRoutes(members, positions), [members, positions]);
  const focusedParentRoutes = useMemo(
    () => (focusConnections ? getTreeParentRoutes(members, positions, selectedId) : parentRoutes),
    [focusConnections, members, positions, selectedId, parentRoutes],
  );
  const generationRows = useMemo(
    () => [...new Set(members.map((member) => member.generation))].sort((a, b) => a - b),
    [members],
  );
  const generationIndexMap = useMemo(
    () => new Map(generationRows.map((gen, idx) => [gen, idx])),
    [generationRows],
  );

  const bounds = useMemo(
    () =>
      viewportSize.width
        ? {
            left: -transform.x / transform.scale - 220,
            top: -transform.y / transform.scale - 220,
            right: (viewportSize.width - transform.x) / transform.scale + 220,
            bottom: (viewportSize.height - transform.y) / transform.scale + 220,
          }
        : null,
    [transform, viewportSize],
  );

  const visibleMembers = useMemo(
    () =>
      !bounds
        ? members
        : members.filter((member) => {
            const point = positions.get(member.id);
            return point && point.x >= bounds.left && point.x <= bounds.right && point.y >= bounds.top && point.y <= bounds.bottom;
          }),
    [members, positions, bounds],
  );
  const visibleIds = useMemo(() => new Set(visibleMembers.map((member) => member.id)), [visibleMembers]);
  const watermarkMember = useMemo(
    () => members.find((m) => m.id === selectedId) || members.find((m) => m.id === selfId) || members[0] || null,
    [members, selectedId, selfId],
  );
  const watermarkPortrait = watermarkMember ? getMemberPortrait(watermarkMember.id, watermarkMember.customPhoto) : null;

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return undefined;
    const observer = new ResizeObserver(() => {
      setViewportSize({ width: viewport.clientWidth, height: viewport.clientHeight });
      const focused = positions.get(focusId);
      if (focused) {
        setTransform((current) => {
          const scale = Math.max(current.scale, 0.85);
          return { scale, x: viewport.clientWidth / 2 - focused.x * scale, y: viewport.clientHeight / 2 - focused.y * scale };
        });
        return;
      }
      if (window.matchMedia("(max-width: 639px)").matches) {
        const position = positions.get(initialFocusId.current);
        if (position) {
          const scale = 0.78;
          setTransform({ scale, x: viewport.clientWidth / 2 - position.x * scale, y: viewport.clientHeight / 2 - position.y * scale });
          return;
        }
      }
      const fitted = fitTransform(viewport.clientWidth, viewport.clientHeight - 56, canvasWidth, canvasHeight);
      setTransform({ ...fitted, y: fitted.y + 32 });
    });
    observer.observe(viewport);
    const wheel = (event) => {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      const rect = viewport.getBoundingClientRect();
      const pointX = event.clientX - rect.left;
      const pointY = event.clientY - rect.top;
      setTransform((current) => {
        const minimum = Math.min(MIN_ZOOM, fitTransform(viewport.clientWidth, viewport.clientHeight, canvasWidth, canvasHeight).scale);
        const scale = clampZoom(current.scale * (event.deltaY < 0 ? 1.1 : 1 / 1.1), minimum);
        const ratio = scale / current.scale;
        return { scale, x: pointX - (pointX - current.x) * ratio, y: pointY - (pointY - current.y) * ratio };
      });
    };
    viewport.addEventListener("wheel", wheel, { passive: false });
    return () => {
      observer.disconnect();
      viewport.removeEventListener("wheel", wheel);
    };
  }, [canvasWidth, canvasHeight, positions, focusId]);

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport || focusId) return;
    const timer = setTimeout(() => {
      const fitted = fitTransform(viewport.clientWidth, viewport.clientHeight - 56, canvasWidth, canvasHeight);
      setTransform({ ...fitted, y: fitted.y + 32 });
    }, 0);
    return () => clearTimeout(timer);
  }, [members.length, canvasWidth, canvasHeight, focusId]);

  useEffect(() => {
    if (!focusId) return;
    const viewport = viewportRef.current;
    const position = positions.get(focusId);
    if (!viewport || !position) return;
    setTransform((current) => {
      const scale = Math.max(current.scale, 0.88);
      return { scale, x: viewport.clientWidth / 2 - position.x * scale, y: viewport.clientHeight / 2 - position.y * scale };
    });
  }, [focusId, positions]);

  function fitView() {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const fitted = fitTransform(viewport.clientWidth, viewport.clientHeight - 56, canvasWidth, canvasHeight);
    setTransform({ ...fitted, y: fitted.y + 32 });
  }

  function centerSelected() {
    const viewport = viewportRef.current;
    const position = positions.get(selectedId);
    if (!viewport || !position) return;
    setTransform((current) => {
      const scale = Math.max(current.scale, 0.88);
      return { scale, x: viewport.clientWidth / 2 - position.x * scale, y: viewport.clientHeight / 2 - position.y * scale };
    });
  }

  function zoomTo(nextScale, pointX, pointY) {
    setTransform((current) => {
      const viewport = viewportRef.current;
      const minimum = viewport ? Math.min(MIN_ZOOM, fitTransform(viewport.clientWidth, viewport.clientHeight, canvasWidth, canvasHeight).scale) : MIN_ZOOM;
      const scale = clampZoom(nextScale, minimum);
      const ratio = scale / current.scale;
      return {
        scale,
        x: pointX - (pointX - current.x) * ratio,
        y: pointY - (pointY - current.y) * ratio,
      };
    });
  }

  function zoomBy(factor) {
    const viewport = viewportRef.current;
    if (viewport) zoomTo(transform.scale * factor, viewport.clientWidth / 2, viewport.clientHeight / 2);
  }

  function handlePointerDown(event) {
    if (event.target.closest("button, input, select, [data-canvas-ui='true']")) return;
    dragRef.current = { x: event.clientX, y: event.clientY };
    setDragging(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function handlePointerMove(event) {
    if (!dragRef.current) return;
    const dx = event.clientX - dragRef.current.x;
    const dy = event.clientY - dragRef.current.y;
    dragRef.current = { x: event.clientX, y: event.clientY };
    setTransform((current) => ({ ...current, x: current.x + dx, y: current.y + dy }));
  }

  function handlePointerUp(event) {
    dragRef.current = null;
    setDragging(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  }

  function pan(dx, dy) {
    setTransform((current) => ({ ...current, x: current.x + dx, y: current.y + dy }));
  }

  const partnerConnections = connections.filter(
    ({ type, fromId, toId }) =>
      type === "partner" && (visibleIds.has(fromId) || visibleIds.has(toId)) && (!focusConnections || fromId === selectedId || toId === selectedId),
  );

  return (
    <section aria-labelledby="tree-canvas-title" className="min-w-0">
      <h2 id="tree-canvas-title" className="sr-only">
        {t("canvasTitle")}
      </h2>
      <div
        ref={viewportRef}
        role="group"
        aria-label={t("canvasTitle")}
        tabIndex={0}
        onKeyDown={(event) => {
          if (event.target !== event.currentTarget) return;
          const actions = {
            ArrowLeft: () => pan(-70, 0),
            ArrowRight: () => pan(70, 0),
            ArrowUp: () => pan(0, -70),
            ArrowDown: () => pan(0, 70),
            "+": () => zoomBy(1.2),
            "-": () => zoomBy(1 / 1.2),
            Home: () => fitView(),
          };
          if (actions[event.key]) {
            event.preventDefault();
            actions[event.key]();
          }
        }}
        className={`relative h-[29rem] min-w-0 overflow-hidden rounded-2xl border border-border/80 bg-[#FAF7F2] shadow-xs sm:h-[32rem] xl:h-[35rem] ${
          dragging ? "cursor-grabbing select-none" : "cursor-grab"
        }`}
        style={{
          touchAction: "pan-y",
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        {/* Soft Ambient Profile-Picture Color Wash + Username Watermark */}
        {watermarkMember && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 select-none overflow-hidden">
            {watermarkPortrait && (
              <Image
                src={watermarkPortrait}
                alt=""
                fill
                sizes="100vw"
                className="scale-110 object-cover opacity-[0.14] blur-2xl saturate-125"
                unoptimized={watermarkPortrait.startsWith("data:")}
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-br from-[#FAF7F2]/75 via-[#FAF7F2]/55 to-primary-soft/40" />
            <div
              className="absolute inset-0 opacity-60"
              style={{
                backgroundImage: "radial-gradient(rgba(103, 70, 111, 0.14) 1px, transparent 1px)",
                backgroundSize: "24px 24px",
              }}
            />
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-center">
              {watermarkPortrait && (
                <div className="relative size-28 overflow-hidden rounded-full border-4 border-white/60 opacity-[0.16] shadow-sm sm:size-36">
                  <Image
                    src={watermarkPortrait}
                    alt=""
                    fill
                    sizes="144px"
                    className="object-cover"
                    unoptimized={watermarkPortrait.startsWith("data:")}
                  />
                </div>
              )}
              <p className="max-w-[80%] truncate text-3xl font-black tracking-tight text-primary/[0.09] sm:text-5xl">
                {watermarkMember.name}
              </p>
              {watermarkMember.uid && (
                <p className="font-mono text-xs font-semibold tracking-[0.22em] text-primary/[0.14] uppercase">
                  {watermarkMember.uid}
                </p>
              )}
            </div>
          </div>
        )}
        {/* Top floating search / filter overlay */}
        {topOverlay && (
          <div data-canvas-ui="true" className="pointer-events-none absolute inset-x-3 top-3 z-20 flex flex-wrap items-start justify-between gap-2">
            <div className="pointer-events-auto w-full">{topOverlay}</div>
          </div>
        )}

        {/* Pan & Zoom Transform Layer */}
        <div
          className="absolute left-0 top-0"
          style={{
            width: canvasWidth,
            height: canvasHeight,
            transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.scale})`,
            transformOrigin: "top left",
          }}
        >
          {/* SVG Relationship Connectors */}
          <svg
            aria-hidden="true"
            className="absolute inset-0"
            style={{ width: canvasWidth, height: canvasHeight }}
            viewBox={`0 0 ${canvasWidth} ${canvasHeight}`}
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            {focusedParentRoutes
              .filter(({ memberIds }) => memberIds.some((id) => visibleIds.has(id)))
              .map(({ key, path, memberIds }) => {
                const active = memberIds.includes(selectedId);
                return (
                  <path
                    key={key}
                    d={path}
                    stroke={active ? "#67466F" : "#C9BEB4"}
                    strokeWidth={active ? 3 : 2}
                  />
                );
              })}
            {connections
              .filter(
                ({ type, fromId, toId }) =>
                  type !== "parent" &&
                  (visibleIds.has(fromId) || visibleIds.has(toId)) &&
                  (!focusConnections || fromId === selectedId || toId === selectedId),
              )
              .map(({ key, from, to, fromId, toId, type }) => {
                const active = fromId === selectedId || toId === selectedId;
                const strokeColor = type === "partner" ? (active ? "#B8844E" : "#D4B692") : active ? "#67466F" : "#C9BEB4";
                return (
                  <path
                    key={key}
                    d={`M ${from.x} ${from.y} L ${to.x} ${to.y}`}
                    stroke={strokeColor}
                    strokeWidth={active ? 3 : 2.25}
                    strokeDasharray={type === "partner" ? undefined : "6 5"}
                  />
                );
              })}
          </svg>

          {/* Partner Heart Badges */}
          {partnerConnections.map(({ key, from, to, fromId, toId }) => {
            const active = fromId === selectedId || toId === selectedId;
            return (
              <span
                key={`heart-${key}`}
                aria-hidden="true"
                className={`pointer-events-none absolute flex size-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border shadow-2xs ${
                  active
                    ? "border-amber-300 bg-amber-50 text-amber-700"
                    : "border-border/80 bg-white/95 text-amber-600/80"
                }`}
                style={{ left: (from.x + to.x) / 2, top: (from.y + to.y) / 2 }}
              >
                <Heart className="size-3 fill-current" />
              </span>
            );
          })}

          {/* Generation Row Badges */}
          {generationRows.map((generation, index) => {
            const y = positions.get(members.find((member) => member.generation === generation)?.id)?.y || 80;
            const theme = getGenerationTheme(index);
            return (
              <span
                key={generation}
                className={`pointer-events-none absolute left-3 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide shadow-2xs ${theme.badge}`}
                style={{ top: y - 12 }}
              >
                {workspace("layoutLevel", { count: index + 1 })}
              </span>
            );
          })}

          {/* Heirloom Portrait Member Cards */}
          {visibleMembers.map((member) => {
            const position = positions.get(member.id);
            const portrait = getMemberPortrait(member.id, member.customPhoto);
            const genIdx = generationIndexMap.get(member.generation) ?? 0;
            const theme = getGenerationTheme(genIdx);
            const isSelected = selectedId === member.id;
            const isSelf = selfId && member.id === selfId;
            const hiddenCount = hiddenCounts?.get(member.id) || 0;
            const roleKey = getSmartRoleKey(member, members, selfId);
            const roleLabel = t.has(`roles.${roleKey}`) ? t(`roles.${roleKey}`) : t("roles.relative");

            return (
              <button
                key={member.id}
                type="button"
                aria-label={
                  hiddenCount > 0
                    ? workspace("selectCollapsedMember", { name: member.name, count: hiddenCount })
                    : t("selectMember", { name: member.name })
                }
                aria-pressed={isSelected}
                onClick={() => onSelect(member.id)}
                className={`group absolute flex h-[108px] w-[176px] flex-col items-center justify-center overflow-visible rounded-2xl border bg-white px-3 pt-2.5 pb-2 text-center transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
                  isSelected
                    ? "z-10 border-primary shadow-md ring-4 ring-primary/15"
                    : "border-border/85 shadow-xs hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-md"
                }`}
                style={{ left: position.x - 88, top: position.y - 54 }}
              >
                {/* Generation top accent strip */}
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-4 top-0 h-[3px] rounded-b-full ${isSelected ? "bg-primary" : theme.accent}`}
                />

                {/* Portrait or Initials */}
                <div className={`relative size-11 shrink-0 overflow-hidden rounded-full ring-2 ${isSelected ? "ring-primary" : theme.ring}`}>
                  {portrait ? (
                    <Image src={portrait} alt={member.name} fill sizes="44px" className="object-cover" />
                  ) : (
                    <span className={`flex size-full items-center justify-center text-xs font-bold ${theme.avatarBg}`}>
                      {member.initials}
                    </span>
                  )}
                </div>

                {/* Name + Self tag */}
                <div className="mt-1.5 flex max-w-full items-center justify-center gap-1">
                  <span lang={member.lang || "en"} className="truncate text-[13px] font-semibold leading-tight text-foreground">
                    {member.name}
                  </span>
                  {isSelf && (
                    <span className="shrink-0 rounded-full bg-primary-soft px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-primary">
                      {t("youBadge")}
                    </span>
                  )}
                </div>

                {/* Role */}
                <span className="mt-0.5 truncate text-[11px] font-medium text-muted-foreground">
                  {roleLabel}
                  {member.deathYear ? ` · ${member.birthYear ? `${member.birthYear}–` : ""}${member.deathYear}` : ""}
                </span>

                {/* Collapsed Descendants Badge */}
                {hiddenCount > 0 && (
                  <span className="absolute -bottom-3 rounded-full border border-primary/20 bg-primary px-2.5 py-0.5 text-[10px] font-semibold text-primary-foreground shadow-xs">
                    {workspace("hiddenPeople", { count: hiddenCount })}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Bottom-Left Floating Glass Controls */}
        <div
          data-canvas-ui="true"
          role="group"
          aria-label={t("canvasTitle")}
          className="absolute bottom-3 left-3 z-20 flex flex-wrap items-center gap-1 rounded-xl border border-border/80 bg-white/92 p-1 shadow-sm backdrop-blur-md"
        >
          <Button type="button" variant="ghost" size="icon-sm" onClick={() => zoomBy(1 / 1.2)} aria-label={t("zoomOut")} title={t("zoomOut")}>
            <Minus className="size-3.5" />
          </Button>
          <span className="min-w-[3.1rem] text-center text-[11px] font-semibold tabular-nums text-foreground">
            {Math.round(transform.scale * 100)}%
          </span>
          <Button type="button" variant="ghost" size="icon-sm" onClick={() => zoomBy(1.2)} aria-label={t("zoomIn")} title={t("zoomIn")}>
            <Plus className="size-3.5" />
          </Button>
          <span aria-hidden="true" className="mx-0.5 h-4 w-px bg-border" />
          <Button type="button" variant="ghost" size="icon-sm" onClick={fitView} aria-label={t("fitView")} title={t("fitView")}>
            <Maximize2 className="size-3.5" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            disabled={!positions.has(selectedId)}
            onClick={centerSelected}
            aria-label={t("centerSelected")}
            title={t("centerSelected")}
          >
            <LocateFixed className="size-3.5" />
          </Button>
          <Button
            type="button"
            variant={focusConnections ? "secondary" : "ghost"}
            size="sm"
            aria-pressed={focusConnections}
            onClick={() => setFocusConnections((current) => !current)}
            className="h-7 gap-1.5 rounded-lg px-2.5 text-[11px] font-medium"
          >
            <ScanSearch className="size-3.5" />
            <span className="hidden sm:inline">
              {workspace(focusConnections ? "showAllConnections" : "focusConnections")}
            </span>
          </Button>
        </div>

        {/* Bottom-Right Subtle Legend Pill */}
        <div
          data-canvas-ui="true"
          className="pointer-events-none absolute bottom-3 right-3 z-20 hidden items-center gap-3 rounded-xl border border-border/70 bg-white/88 px-3 py-1.5 text-[11px] text-muted-foreground shadow-2xs backdrop-blur-md md:flex"
        >
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-0.5 w-4 rounded-full bg-primary" />
            {t("legendItems.parent")}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-0.5 w-4 rounded-full bg-amber-500" />
            {t("legendItems.partner")}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-0.5 w-4 border-t-2 border-dashed border-muted-foreground/60" />
            {t("legendItems.other")}
          </span>
        </div>
      </div>
    </section>
  );
}
