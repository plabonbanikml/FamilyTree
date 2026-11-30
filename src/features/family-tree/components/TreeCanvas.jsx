"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Maximize2, Minus, Plus } from "lucide-react";
import { clampZoom, fitTransform, getTreeConnections, getTreeLayout } from "@/features/family-tree/utils/familyTree";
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

export function TreeCanvas({ members, selectedId, onSelect }) {
  const t = useTranslations("FamilyTree");
  const viewportRef = useRef(null);
  const dragRef = useRef(null);
  const [transform, setTransform] = useState({ x: 0, y: 0, scale: 1 });
  const { width: canvasWidth, height: canvasHeight, positions } = getTreeLayout(members);
  const connections = getTreeConnections(members, positions);
  const generationRows = [...new Set(members.map((member) => member.generation))].sort((a, b) => a - b);

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return undefined;
    const observer = new ResizeObserver(() => {
      setTransform(fitTransform(viewport.clientWidth, viewport.clientHeight, canvasWidth, canvasHeight));
    });
    observer.observe(viewport);
    const wheel = (event) => {
      event.preventDefault();
      const rect = viewport.getBoundingClientRect();
      const pointX = event.clientX - rect.left;
      const pointY = event.clientY - rect.top;
      setTransform((current) => {
        const scale = clampZoom(current.scale * (event.deltaY < 0 ? 1.1 : 1 / 1.1));
        const ratio = scale / current.scale;
        return { scale, x: pointX - (pointX - current.x) * ratio, y: pointY - (pointY - current.y) * ratio };
      });
    };
    viewport.addEventListener("wheel", wheel, { passive: false });
    return () => {
      observer.disconnect();
      viewport.removeEventListener("wheel", wheel);
    };
  }, [canvasWidth, canvasHeight]);

  function fitView() {
    const viewport = viewportRef.current;
    if (viewport) setTransform(fitTransform(viewport.clientWidth, viewport.clientHeight, canvasWidth, canvasHeight));
  }

  function zoomTo(nextScale, pointX, pointY) {
    setTransform((current) => {
      const scale = clampZoom(nextScale);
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
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="tree-canvas-title" className="text-section font-semibold">{t("canvasTitle")}</h2>
        <span className="text-caption text-muted-foreground">{t("zoomPercent", { percent: Math.round(transform.scale * 100) })}</span>
      </div>
      <div className="flex flex-wrap gap-1" role="group" aria-label={t("canvasTitle")}>
        {CONTROLS.map(({ key, icon: Icon }) => (
          <Button key={key} type="button" variant="outline" size="icon" onClick={() => handleControl(key)} aria-label={t(key)} title={t(key)}>
            <Icon aria-hidden="true" className="size-4" />
          </Button>
        ))}
      </div>
      <div
        ref={viewportRef}
        role="group"
        aria-label={t("canvasTitle")}
        className="relative h-[30rem] min-w-0 overflow-hidden rounded-xl border bg-secondary-surface sm:h-[34rem] xl:h-[39rem]"
        style={{ touchAction: "none", backgroundImage: "radial-gradient(var(--border) 1px, transparent 1px)", backgroundSize: "24px 24px" }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        <div className="absolute left-0 top-0" style={{ width: canvasWidth, height: canvasHeight, transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.scale})`, transformOrigin: "top left" }}>
          <svg aria-hidden="true" className="absolute inset-0 text-primary/55" style={{ width: canvasWidth, height: canvasHeight }} viewBox={`0 0 ${canvasWidth} ${canvasHeight}`} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            {connections.map(({ key, from, to, type }) => {
              const parentEdge = type === "parent";
              const x1 = from.x;
              const y1 = from.y + (parentEdge ? 50 : 0);
              const x2 = to.x;
              const y2 = to.y - (parentEdge ? 50 : 0);
              const middleY = (y1 + y2) / 2;
              return <path key={key} d={parentEdge ? `M ${x1} ${y1} V ${middleY} H ${x2} V ${y2}` : `M ${x1} ${y1} L ${x2} ${y2}`} strokeDasharray={type === "spouse" ? undefined : "6 5"} />;
            })}
          </svg>
          {generationRows.map((generation, index) => {
            const y = positions.get(members.find((member) => member.generation === generation)?.id)?.y || 80;
            return <span key={generation} className="absolute left-3 rounded-md bg-surface/90 px-2 py-1 text-timestamp font-semibold text-muted-foreground" style={{ top: y - 58 }}>{t("generationValue", { count: index + 1 })}</span>;
          })}
          {members.map((member) => {
            const position = positions.get(member.id);
            return (
            <button
              key={member.id}
              type="button"
              aria-label={t("selectMember", { name: member.name })}
              aria-pressed={selectedId === member.id}
              onClick={() => onSelect(member.id)}
              className={`absolute flex h-[100px] w-40 flex-col items-center justify-center rounded-lg border bg-surface px-2 text-center shadow-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${selectedId === member.id ? "border-primary ring-2 ring-primary/40" : "border-border hover:border-primary"}`}
              style={{ left: position.x - 80, top: position.y - 50 }}
            >
              <Avatar aria-hidden="true" className="size-9">
                <AvatarFallback className="bg-primary-soft text-caption font-semibold text-primary">{member.initials}</AvatarFallback>
              </Avatar>
              <span lang="en" className="mt-1 text-caption font-semibold leading-tight">{member.name}</span>
              <span className="text-timestamp text-muted-foreground">{t(`roles.${member.roleKey}`)}</span>
            </button>
            );
          })}
        </div>
      </div>
      <p className="text-caption text-muted-foreground">{t("canvasHint")}</p>
    </section>
  );
}

