"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, LocateFixed, Maximize2, Minus, Plus, ScanSearch } from "lucide-react";
import { MIN_ZOOM, clampZoom, fitTransform, getTreeConnections, getTreeLayout, getTreeParentRoutes } from "@/features/family-tree/utils/familyTree";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";

const CONTROLS = [
  { key: "zoomIn", icon: Plus },
  { key: "zoomOut", icon: Minus },
  { key: "fitView", icon: Maximize2 },
  { key: "panLeft", icon: ArrowLeft },
  { key: "panRight", icon: ArrowRight },
  { key: "panUp", icon: ArrowUp },
  { key: "panDown", icon: ArrowDown },
];

export function TreeCanvas({ members, selectedId, focusId, hiddenCounts, onSelect }) {
  const t = useTranslations("FamilyTree");
  const workspace = useTranslations("FamilyWorkspace");
  const viewportRef = useRef(null);
  const dragRef = useRef(null);
  const initialFocusId = useRef(selectedId);
  const [transform, setTransform] = useState({ x: 0, y: 0, scale: 1 });
  const [focusConnections, setFocusConnections] = useState(false);
  const [viewportSize, setViewportSize] = useState({ width: 0, height: 0 });
  const { width: canvasWidth, height: canvasHeight, positions } = useMemo(() => getTreeLayout(members), [members]);
  const connections = useMemo(() => getTreeConnections(members, positions), [members, positions]);
  const parentRoutes = useMemo(() => getTreeParentRoutes(members, positions), [members, positions]);
  const focusedParentRoutes = useMemo(() => focusConnections ? getTreeParentRoutes(members, positions, selectedId) : parentRoutes, [focusConnections, members, positions, selectedId, parentRoutes]);
  const generationRows = useMemo(() => [...new Set(members.map((member) => member.generation))].sort((a, b) => a - b), [members]);
  const bounds = useMemo(() => viewportSize.width ? {
    left: -transform.x / transform.scale - 200,
    top: -transform.y / transform.scale - 200,
    right: (viewportSize.width - transform.x) / transform.scale + 200,
    bottom: (viewportSize.height - transform.y) / transform.scale + 200,
  } : null, [transform, viewportSize]);
  const visibleMembers = useMemo(() => !bounds ? members : members.filter((member) => {
    const point = positions.get(member.id);
    return point && point.x >= bounds.left && point.x <= bounds.right && point.y >= bounds.top && point.y <= bounds.bottom;
  }), [members, positions, bounds]);
  const visibleIds = useMemo(() => new Set(visibleMembers.map((member) => member.id)), [visibleMembers]);

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return undefined;
    const observer = new ResizeObserver(() => {
      setViewportSize({ width: viewport.clientWidth, height: viewport.clientHeight });
      const focused = positions.get(focusId);
      if (focused) {
        setTransform((current) => {
          const scale = Math.max(current.scale, 0.75);
          return { scale, x: viewport.clientWidth / 2 - focused.x * scale, y: viewport.clientHeight / 2 - focused.y * scale };
        });
        return;
      }
      if (window.matchMedia("(max-width: 639px)").matches) {
        const position = positions.get(initialFocusId.current);
        if (position) {
          const scale = 0.75;
          setTransform({ scale, x: viewport.clientWidth / 2 - position.x * scale, y: viewport.clientHeight / 2 - position.y * scale });
          return;
        }
      }
      setTransform(fitTransform(viewport.clientWidth, viewport.clientHeight, canvasWidth, canvasHeight));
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
    if (!focusId) return;
    const viewport = viewportRef.current;
    const position = positions.get(focusId);
    if (!viewport || !position) return;
    setTransform((current) => { const scale = Math.max(current.scale, 0.75); return { scale, x: viewport.clientWidth / 2 - position.x * scale, y: viewport.clientHeight / 2 - position.y * scale }; });
  }, [focusId, positions]);

  function fitView() {
    const viewport = viewportRef.current;
    if (viewport) setTransform(fitTransform(viewport.clientWidth, viewport.clientHeight, canvasWidth, canvasHeight));
  }

  function centerSelected() {
    const viewport = viewportRef.current;
    const position = positions.get(selectedId);
    if (!viewport || !position) return;
    setTransform((current) => {
      const scale = Math.max(current.scale, 0.75);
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
    if (event.target.closest("button")) return;
    dragRef.current = { x: event.clientX, y: event.clientY };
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
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  }

  function pan(dx, dy) {
    setTransform((current) => ({ ...current, x: current.x + dx, y: current.y + dy }));
  }

  function handleControl(key) {
    if (key === "zoomIn") zoomBy(1.2);
    else if (key === "zoomOut") zoomBy(1 / 1.2);
    else if (key === "fitView") fitView();
    else if (key === "panLeft") pan(-70, 0);
    else if (key === "panRight") pan(70, 0);
    else if (key === "panUp") pan(0, -70);
    else if (key === "panDown") pan(0, 70);
  }

  return (
    <section aria-labelledby="tree-canvas-title" className="min-w-0 space-y-3">
      <h2 id="tree-canvas-title" className="sr-only">{t("canvasTitle")}</h2>
      <div className="flex flex-wrap items-center gap-1" role="group" aria-label={t("canvasTitle")}>
        {CONTROLS.map(({ key, icon: Icon }) => (
          <Button key={key} type="button" variant="outline" size="icon" onClick={() => handleControl(key)} aria-label={t(key)} title={t(key)}>
            <Icon aria-hidden="true" className="size-4" />
          </Button>
        ))}
        <Button type="button" variant="outline" size="sm" disabled={!positions.has(selectedId)} onClick={centerSelected}><LocateFixed aria-hidden="true" className="size-4" />{t("centerSelected")}</Button>
        <Button type="button" variant={focusConnections ? "secondary" : "outline"} size="sm" aria-pressed={focusConnections} onClick={() => setFocusConnections((current) => !current)}><ScanSearch aria-hidden="true" className="size-4" />{workspace(focusConnections ? "showAllConnections" : "focusConnections")}</Button>
        <span className="ml-auto text-caption text-muted-foreground">{t("zoomPercent", { percent: Math.round(transform.scale * 100) })}</span>
      </div>
      <div
        ref={viewportRef}
        role="group"
        aria-label={t("canvasTitle")}
        tabIndex={0}
        onKeyDown={(event) => {
          if (event.target !== event.currentTarget) return;
          const key = { ArrowLeft: "panLeft", ArrowRight: "panRight", ArrowUp: "panUp", ArrowDown: "panDown", "+": "zoomIn", "-": "zoomOut", Home: "fitView" }[event.key];
          if (key) { event.preventDefault(); handleControl(key); }
        }}
        className="relative h-[30rem] min-w-0 overflow-hidden rounded-xl border bg-secondary-surface sm:h-[34rem] xl:h-[39rem]"
        style={{ touchAction: "pan-y", backgroundImage: "radial-gradient(var(--border) 1px, transparent 1px)", backgroundSize: "24px 24px" }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        <div className="absolute left-0 top-0" style={{ width: canvasWidth, height: canvasHeight, transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.scale})`, transformOrigin: "top left" }}>
          <svg aria-hidden="true" className="absolute inset-0 text-primary/55" style={{ width: canvasWidth, height: canvasHeight }} viewBox={`0 0 ${canvasWidth} ${canvasHeight}`} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            {focusedParentRoutes.filter(({ memberIds }) => memberIds.some((id) => visibleIds.has(id))).map(({ key, path, memberIds }) => <path key={key} className={memberIds.includes(selectedId) ? "text-primary" : "text-muted-foreground/45"} d={path} stroke="currentColor" strokeWidth={memberIds.includes(selectedId) ? 3.5 : 2} />)}
            {connections.filter(({ type, fromId, toId }) => type !== "parent" && (visibleIds.has(fromId) || visibleIds.has(toId)) && (!focusConnections || fromId === selectedId || toId === selectedId)).map(({ key, from, to, fromId, toId, type }) => {
              return <path key={key} className={fromId === selectedId || toId === selectedId ? "text-primary" : "text-muted-foreground/45"} d={`M ${from.x} ${from.y} L ${to.x} ${to.y}`} stroke="currentColor" strokeWidth={fromId === selectedId || toId === selectedId ? 3.5 : 2} strokeDasharray={type === "partner" ? undefined : "6 5"} />;
            })}
          </svg>
          {generationRows.map((generation, index) => {
            const y = positions.get(members.find((member) => member.generation === generation)?.id)?.y || 80;
            return <span key={generation} className="absolute left-3 rounded-md bg-surface/90 px-2 py-1 text-timestamp font-semibold text-muted-foreground" style={{ top: y - 58 }}>{workspace("layoutLevel", { count: index + 1 })}</span>;
          })}
          {visibleMembers.map((member) => {
            const position = positions.get(member.id);
            return (
            <button
              key={member.id}
              type="button"
              aria-label={hiddenCounts?.get(member.id) > 0 ? workspace("selectCollapsedMember", { name: member.name, count: hiddenCounts.get(member.id) }) : t("selectMember", { name: member.name })}
              aria-pressed={selectedId === member.id}
              onClick={() => onSelect(member.id)}
              className={`absolute flex h-[100px] w-40 flex-col items-center justify-center rounded-lg border bg-surface px-2 text-center shadow-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${selectedId === member.id ? "border-primary ring-2 ring-primary/40" : "border-border hover:border-primary"}`}
              style={{ left: position.x - 80, top: position.y - 50 }}
            >
              <Avatar aria-hidden="true" className="size-10">
                <AvatarFallback className="bg-primary-soft text-caption font-semibold text-primary">{member.initials}</AvatarFallback>
              </Avatar>
              <span lang={member.lang || "en"} className="mt-1 break-words text-nav font-semibold leading-tight">{member.name}</span>
              <span className="text-timestamp text-muted-foreground">{t(`roles.${member.roleKey}`)}</span>
              {hiddenCounts?.get(member.id) > 0 && <span className="absolute -bottom-3 rounded-full border bg-primary px-2 py-0.5 text-timestamp font-semibold text-primary-foreground">{workspace("hiddenPeople", { count: hiddenCounts.get(member.id) })}</span>}
            </button>
            );
          })}
        </div>
      </div>
      <p className="text-caption text-muted-foreground">{t("canvasHint")}</p>
      <p className="text-caption text-muted-foreground">{workspace("legend")} {workspace(focusConnections ? "focusLegend" : "selectedLegend")}</p>
    </section>
  );
}

