"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { Heart, LocateFixed, Map as MapIcon, Maximize2, Minus, Plus, ScanSearch } from "lucide-react";
import { MIN_ZOOM, getTreeConnections, getTreeLayout, getTreeParentRoutes } from "@/features/family-tree/utils/familyTree";
import { getGenerationTheme, getMemberPortrait } from "@/features/family-tree/utils/memberPortraits";
import { Button } from "@/components/ui/button";
import { TreeMemberNode } from "@/features/family-tree/components/TreeMemberNode";
import { TreeMinimap } from "@/features/family-tree/components/TreeMinimap";
import { useTreeCanvasViewport } from "@/features/family-tree/hooks/useTreeCanvasViewport";

export function TreeCanvas({
  members,
  roleKeyMap,
  selectedId,
  focusId,
  selfId = null,
  hiddenCounts,
  highlightedPathIds = [],
  onSelect,
  topOverlay = null,
}) {
  const t = useTranslations("FamilyTree");
  const workspace = useTranslations("FamilyWorkspace");
  const [focusConnections, setFocusConnections] = useState(false);
  const [minimapOpen, setMinimapOpen] = useState(true);
  const largeTree = members.length > 150;

  const { width: canvasWidth, height: canvasHeight, positions } = useMemo(() => getTreeLayout(members), [members]);
  const {
    viewportRef,
    transform,
    dragging,
    viewportSize,
    fitView,
    centerSelected,
    zoomBy,
    pan,
    panToCanvasPoint,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
  } = useTreeCanvasViewport({ members, selectedId, focusId, canvasWidth, canvasHeight, positions, largeTree });
  const connections = useMemo(() => getTreeConnections(members, positions), [members, positions]);
  const parentRoutes = useMemo(() => getTreeParentRoutes(members, positions), [members, positions]);
  const focusedParentRoutes = useMemo(
    () => (focusConnections ? getTreeParentRoutes(members, positions, selectedId) : parentRoutes),
    [focusConnections, members, positions, selectedId, parentRoutes],
  );
  const generationRows = useMemo(() => {
    const rows = new Map();
    for (const member of members) rows.set(member.generation, positions.get(member.id).y);
    return [...rows.entries()].sort(([a], [b]) => a - b);
  }, [members, positions]);
  const generationIndexMap = useMemo(
    () => new Map(generationRows.map(([gen], idx) => [gen, idx])),
    [generationRows],
  );

  const pathSet = useMemo(() => new Set(highlightedPathIds), [highlightedPathIds]);
  const pathPairs = useMemo(() => {
    const set = new Set();
    for (let i = 0; i < highlightedPathIds.length - 1; i++) {
      const a = highlightedPathIds[i];
      const b = highlightedPathIds[i + 1];
      set.add(`${a}:${b}`);
      set.add(`${b}:${a}`);
    }
    return set;
  }, [highlightedPathIds]);
  const hasPathHighlight = highlightedPathIds.length > 1;

  const bounds = useMemo(
    () =>
      viewportSize.width
        ? {
            left: -transform.x / transform.scale - 240,
            top: -transform.y / transform.scale - 240,
            right: (viewportSize.width - transform.x) / transform.scale + 240,
            bottom: (viewportSize.height - transform.y) / transform.scale + 240,
          }
        : null,
    [transform, viewportSize],
  );

  const visibleMembers = useMemo(
    () =>
      !bounds
        ? largeTree ? [] : members
        : members.filter((member) => {
            const point = positions.get(member.id);
            return point && point.x >= bounds.left && point.x <= bounds.right && point.y >= bounds.top && point.y <= bounds.bottom;
          }),
    [members, positions, bounds, largeTree],
  );
  const visibleIds = useMemo(() => new Set(visibleMembers.map((member) => member.id)), [visibleMembers]);
  const watermarkMember = useMemo(
    () => members.find((m) => m.id === selectedId) || members.find((m) => m.id === selfId) || members[0] || null,
    [members, selectedId, selfId],
  );
  const watermarkPortrait = watermarkMember ? getMemberPortrait(watermarkMember.id, watermarkMember.customPhoto) : null;
  const isCompactZoom = transform.scale < 0.44;
  const showOverview = largeTree && transform.scale < MIN_ZOOM;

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
        className={`relative h-[60dvh] min-h-[24rem] max-h-[38rem] min-w-0 overflow-hidden rounded-2xl border border-border/80 bg-background shadow-xs sm:h-[32rem] sm:max-h-none xl:h-[36rem] ${
          dragging ? "cursor-grabbing select-none" : "cursor-grab"
        }`}
        style={{
          touchAction: "none",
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
                unoptimized={watermarkPortrait.startsWith("data:") || watermarkPortrait.startsWith("/api/")}
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-br from-background/85 via-surface/65 to-primary-soft/30" />
            <div
              className="absolute inset-0 opacity-60"
              style={{
                backgroundImage: "radial-gradient(rgba(103, 70, 111, 0.14) 1px, transparent 1px)",
                backgroundSize: "24px 24px",
              }}
            />
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-center">
              {watermarkPortrait && (
                <div className="relative size-28 overflow-hidden rounded-full border-4 border-border/60 opacity-[0.16] shadow-sm sm:size-36">
                  <Image
                    src={watermarkPortrait}
                    alt=""
                    fill
                    sizes="144px"
                    className="object-cover"
                    unoptimized={watermarkPortrait.startsWith("data:") || watermarkPortrait.startsWith("/api/")}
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

        {/* Top-Left Mobile Touch Hint Pill */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-3 top-3 z-20 rounded-full border border-border/70 bg-card/90 px-2.5 py-1 text-[10px] font-medium text-muted-foreground shadow-2xs backdrop-blur-md sm:hidden"
        >
          {t("touchHint")}
        </div>

        {/* Top-Right Compact Tree Scale Badge */}
        <div
          data-canvas-ui="true"
          className="pointer-events-none absolute right-3 top-3 z-20 hidden items-center gap-2 rounded-full border border-border/75 bg-card/90 px-3 py-1 text-[11px] font-semibold text-muted-foreground shadow-2xs backdrop-blur-md sm:flex"
        >
          <span>{t("statsMembers", { count: members.length })}</span>
          <span aria-hidden="true" className="size-1 rounded-full bg-border" />
          <span>{t("statsGenerations", { count: generationRows.length })}</span>
        </div>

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
                const onKinshipPath = hasPathHighlight && memberIds.filter((id) => pathSet.has(id)).length >= 2;
                const active = onKinshipPath || (!hasPathHighlight && memberIds.includes(selectedId));
                return (
                  <path
                    key={key}
                    d={path}
                    stroke={onKinshipPath ? "#B8844E" : active ? "#67466F" : "#C9BEB4"}
                    strokeWidth={onKinshipPath ? 4 : active ? 3 : 2}
                    strokeOpacity={hasPathHighlight && !onKinshipPath ? 0.35 : 1}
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
                const onKinshipPath = hasPathHighlight && pathPairs.has(`${fromId}:${toId}`);
                const active = onKinshipPath || (!hasPathHighlight && (fromId === selectedId || toId === selectedId));
                const strokeColor = onKinshipPath
                  ? "#B8844E"
                  : type === "partner"
                    ? active
                      ? "#B8844E"
                      : "#D4B692"
                    : active
                      ? "#67466F"
                      : "#C9BEB4";
                return (
                  <path
                    key={key}
                    d={`M ${from.x} ${from.y} L ${to.x} ${to.y}`}
                    stroke={strokeColor}
                    strokeWidth={onKinshipPath ? 4 : active ? 3 : 2.25}
                    strokeOpacity={hasPathHighlight && !onKinshipPath ? 0.35 : 1}
                    strokeDasharray={type === "partner" ? undefined : "6 5"}
                  />
                );
              })}
          </svg>

          {/* Partner Heart Badges */}
          {!isCompactZoom &&
            partnerConnections.map(({ key, from, to, fromId, toId }) => {
              const active = fromId === selectedId || toId === selectedId;
              return (
                <span
                  key={`heart-${key}`}
                  aria-hidden="true"
                  className={`pointer-events-none absolute flex size-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border shadow-2xs ${
                    active
                      ? "border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-700/70 dark:bg-amber-950/80 dark:text-amber-300"
                      : "border-border/80 bg-card/95 text-amber-600/80"
                  }`}
                  style={{ left: (from.x + to.x) / 2, top: (from.y + to.y) / 2 }}
                >
                  <Heart className="size-3 fill-current" />
                </span>
              );
            })}

          {/* Generation Row Badges */}
          {!showOverview && generationRows.map(([generation, y], index) => {
            if (bounds && (y < bounds.top || y > bounds.bottom)) return null;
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

          {/* Below normal zoom the portrait and text are too small to read.
              Selecting a marker returns to a readable card at that position. */}
          {showOverview ? visibleMembers.map((member) => {
            const { x, y } = positions.get(member.id);
            const highlighted = pathSet.has(member.id);
            return (
              <button
                type="button"
                key={member.id}
                aria-label={t("selectMember", { name: member.name })}
                aria-pressed={selectedId === member.id}
                className="absolute rounded-2xl border border-primary bg-primary-soft aria-pressed:bg-primary focus-visible:outline-ring"
                style={{ left: x - 88, top: y - 54, width: 176, height: 108, opacity: hasPathHighlight && !highlighted ? 0.45 : 1 }}
                onClick={() => onSelect(member.id, true, true)}
              />
            );
          }) : visibleMembers.map((member) => (
            <TreeMemberNode
              key={member.id}
              member={member}
              roleKey={roleKeyMap?.get(member.id)}
              members={members}
              position={positions.get(member.id)}
              generationIndex={generationIndexMap.get(member.generation) ?? 0}
              selected={selectedId === member.id}
              selfId={selfId}
              onKinshipPath={hasPathHighlight && pathSet.has(member.id)}
              dimmed={hasPathHighlight && !pathSet.has(member.id)}
              hiddenCount={hiddenCounts?.get(member.id) || 0}
              onSelect={onSelect}
            />
          ))}
        </div>

        {/* Bottom-Left Floating Glass Controls */}
        <div
          data-canvas-ui="true"
          role="group"
          aria-label={t("canvasTitle")}
          className="absolute bottom-3 left-3 z-20 flex flex-wrap items-center gap-1 rounded-xl border border-border/80 bg-card/92 p-1 shadow-sm backdrop-blur-md"
        >
          <Button type="button" variant="ghost" size="icon-sm" onClick={() => zoomBy(1 / 1.2)} aria-label={t("zoomOut")} title={t("zoomOut")}>
            <Minus className="size-3.5" />
          </Button>
          <span className="min-w-[2.8rem] text-center text-[11px] font-semibold tabular-nums text-foreground">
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
            size="icon-sm"
            aria-pressed={focusConnections}
            aria-label={workspace(focusConnections ? "showAllConnections" : "focusConnections")}
            title={workspace(focusConnections ? "showAllConnections" : "focusConnections")}
            onClick={() => setFocusConnections((current) => !current)}
          >
            <ScanSearch className="size-3.5" />
          </Button>
          <Button
            type="button"
            variant={minimapOpen ? "secondary" : "ghost"}
            size="icon-sm"
            aria-pressed={minimapOpen}
            aria-label={t("minimapToggle")}
            title={t(minimapOpen ? "minimapHide" : "minimapShow")}
            onClick={() => setMinimapOpen((current) => !current)}
            className="hidden sm:inline-flex"
          >
            <MapIcon className="size-3.5" />
          </Button>
        </div>

        <TreeMinimap
          open={minimapOpen}
          members={members}
          positions={positions}
          canvasWidth={canvasWidth}
          canvasHeight={canvasHeight}
          connections={connections}
          selectedId={selectedId}
          selfId={selfId}
          hasPathHighlight={hasPathHighlight}
          pathSet={pathSet}
          transform={transform}
          viewportSize={viewportSize}
          onPanToCanvasPoint={panToCanvasPoint}
        />
      </div>
    </section>
  );
}
