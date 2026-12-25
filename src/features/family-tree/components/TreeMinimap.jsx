"use client";

import { useRef } from "react";
import { useTranslations } from "next-intl";

const MINIMAP_WIDTH = 176;
const MINIMAP_HEIGHT = 112;

export function TreeMinimap({
  open,
  members,
  positions,
  canvasWidth,
  canvasHeight,
  connections,
  selectedId,
  selfId,
  hasPathHighlight,
  pathSet,
  transform,
  viewportSize,
  onPanToCanvasPoint,
}) {
  const t = useTranslations("FamilyTree");
  const minimapDragRef = useRef(false);
  const minimapScale = Math.min((MINIMAP_WIDTH - 16) / canvasWidth, (MINIMAP_HEIGHT - 16) / canvasHeight);
  const minimapOffsetX = (MINIMAP_WIDTH - canvasWidth * minimapScale) / 2;
  const minimapOffsetY = (MINIMAP_HEIGHT - canvasHeight * minimapScale) / 2;

  function handleMinimapInteract(event) {
    const rect = event.currentTarget.getBoundingClientRect();
    const targetX = (event.clientX - rect.left - minimapOffsetX) / minimapScale;
    const targetY = (event.clientY - rect.top - minimapOffsetY) / minimapScale;
    onPanToCanvasPoint(targetX, targetY);
  }

  const viewportRect = viewportSize.width && viewportSize.height
    ? {
        x: minimapOffsetX + (-transform.x / transform.scale) * minimapScale,
        y: minimapOffsetY + (-transform.y / transform.scale) * minimapScale,
        width: Math.max(12, (viewportSize.width / transform.scale) * minimapScale),
        height: Math.max(10, (viewportSize.height / transform.scale) * minimapScale),
      }
    : null;

  return (
    <div data-canvas-ui="true" className="absolute bottom-3 right-3 z-20 hidden flex-col items-end gap-2 sm:flex">
      {open && members.length > 0 && (
        <div role="region" aria-label={t("minimapTitle")} className="overflow-hidden rounded-xl border border-border/80 bg-white/94 p-1.5 shadow-md backdrop-blur-md">
          <div className="mb-1 flex items-center justify-between px-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            <span>{t("minimapTitle")}</span>
            <span className="tabular-nums text-primary">{Math.round(transform.scale * 100)}%</span>
          </div>
          <svg
            width={MINIMAP_WIDTH}
            height={MINIMAP_HEIGHT}
            viewBox={`0 0 ${MINIMAP_WIDTH} ${MINIMAP_HEIGHT}`}
            className="block cursor-crosshair rounded-lg bg-[#FAF7F2] ring-1 ring-border/60"
            onPointerDown={(event) => {
              event.stopPropagation();
              minimapDragRef.current = true;
              event.currentTarget.setPointerCapture(event.pointerId);
              handleMinimapInteract(event);
            }}
            onPointerMove={(event) => {
              if (!minimapDragRef.current) return;
              event.stopPropagation();
              handleMinimapInteract(event);
            }}
            onPointerUp={(event) => {
              event.stopPropagation();
              minimapDragRef.current = false;
              if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
            }}
            onPointerCancel={() => { minimapDragRef.current = false; }}
          >
            {connections.map(({ key, from, to, type }) => (
              <line
                key={`mm-${key}`}
                x1={minimapOffsetX + from.x * minimapScale}
                y1={minimapOffsetY + from.y * minimapScale}
                x2={minimapOffsetX + to.x * minimapScale}
                y2={minimapOffsetY + to.y * minimapScale}
                stroke={type === "partner" ? "#D4B692" : "#C9BEB4"}
                strokeWidth={1}
              />
            ))}
            {members.map((member) => {
              const position = positions.get(member.id);
              if (!position) return null;
              const isSelected = member.id === selectedId;
              const isSelf = selfId && member.id === selfId;
              const isOnPath = hasPathHighlight && pathSet.has(member.id);
              return (
                <circle
                  key={`mm-node-${member.id}`}
                  cx={minimapOffsetX + position.x * minimapScale}
                  cy={minimapOffsetY + position.y * minimapScale}
                  r={isSelected || isOnPath ? 4.2 : 3}
                  fill={isOnPath ? "#C49A6C" : isSelected ? "#67466F" : isSelf ? "#B8844E" : "#8E7A94"}
                  stroke={isSelected || isSelf ? "#FFFFFF" : "none"}
                  strokeWidth={1.2}
                />
              );
            })}
            {viewportRect && (
              <rect
                x={viewportRect.x}
                y={viewportRect.y}
                width={viewportRect.width}
                height={viewportRect.height}
                rx={3}
                fill="rgba(103, 70, 111, 0.12)"
                stroke="#67466F"
                strokeWidth={1.5}
              />
            )}
          </svg>
        </div>
      )}

      <div className="pointer-events-none hidden items-center gap-3 rounded-xl border border-border/70 bg-white/88 px-3 py-1.5 text-[11px] text-muted-foreground shadow-2xs backdrop-blur-md md:flex">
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
  );
}
