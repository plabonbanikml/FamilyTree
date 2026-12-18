"use client";

import { useEffect, useRef, useState } from "react";
import { MIN_ZOOM, clampZoom, fitTransform } from "@/features/family-tree/utils/familyTree";

export function useTreeCanvasViewport({ members, selectedId, focusId, canvasWidth, canvasHeight, positions }) {
  const viewportRef = useRef(null);
  const pointersRef = useRef(new Map());
  const pinchRef = useRef(null);
  const lastTapRef = useRef(0);
  const velocityRef = useRef({ vx: 0, vy: 0, lastTime: 0 });
  const inertiaRafRef = useRef(null);
  const initialFocusId = useRef(selectedId);

  const [transform, setTransform] = useState({ x: 0, y: 0, scale: 1 });
  const [dragging, setDragging] = useState(false);
  const [viewportSize, setViewportSize] = useState({ width: 0, height: 0 });

  function stopInertia() {
    if (inertiaRafRef.current) {
      cancelAnimationFrame(inertiaRafRef.current);
      inertiaRafRef.current = null;
    }
  }

  useEffect(() => () => stopInertia(), []);

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return undefined;

    const observer = new ResizeObserver(() => {
      const nextWidth = viewport.clientWidth;
      const nextHeight = viewport.clientHeight;
      setViewportSize({ width: nextWidth, height: nextHeight });

      const focused = positions.get(focusId);
      if (focused) {
        setTransform((current) => {
          const scale = Math.max(current.scale, 0.85);
          return { scale, x: nextWidth / 2 - focused.x * scale, y: nextHeight / 2 - focused.y * scale };
        });
        return;
      }

      if (window.matchMedia("(max-width: 639px)").matches) {
        const position = positions.get(initialFocusId.current);
        if (position) {
          const scale = 0.72;
          setTransform({ scale, x: nextWidth / 2 - position.x * scale, y: nextHeight / 2 - position.y * scale });
          return;
        }
      }

      const fitted = fitTransform(nextWidth, nextHeight - 56, canvasWidth, canvasHeight);
      setTransform({ ...fitted, y: fitted.y + 28 });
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
    if (!viewport || focusId) return undefined;
    const timer = setTimeout(() => {
      const fitted = fitTransform(viewport.clientWidth, viewport.clientHeight - 56, canvasWidth, canvasHeight);
      setTransform({ ...fitted, y: fitted.y + 28 });
    }, 0);
    return () => clearTimeout(timer);
  }, [members.length, canvasWidth, canvasHeight, focusId]);

  useEffect(() => {
    if (!focusId) return undefined;
    const viewport = viewportRef.current;
    const position = positions.get(focusId);
    if (!viewport || !position) return undefined;
    const timer = setTimeout(() => {
      setTransform((current) => {
        const scale = Math.max(current.scale, 0.88);
        return { scale, x: viewport.clientWidth / 2 - position.x * scale, y: viewport.clientHeight / 2 - position.y * scale };
      });
    }, 0);
    return () => clearTimeout(timer);
  }, [focusId, positions]);

  function fitView() {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const fitted = fitTransform(viewport.clientWidth, viewport.clientHeight - 56, canvasWidth, canvasHeight);
    setTransform({ ...fitted, y: fitted.y + 28 });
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
      const minimum = viewport
        ? Math.min(MIN_ZOOM, fitTransform(viewport.clientWidth, viewport.clientHeight, canvasWidth, canvasHeight).scale)
        : MIN_ZOOM;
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
    if (!viewport) return;
    const pointX = viewport.clientWidth / 2;
    const pointY = viewport.clientHeight / 2;
    setTransform((current) => {
      const minimum = Math.min(MIN_ZOOM, fitTransform(viewport.clientWidth, viewport.clientHeight, canvasWidth, canvasHeight).scale);
      const scale = clampZoom(current.scale * factor, minimum);
      const ratio = scale / current.scale;
      return { scale, x: pointX - (pointX - current.x) * ratio, y: pointY - (pointY - current.y) * ratio };
    });
  }

  function handlePointerDown(event) {
    if (event.target.closest("button, input, select, [data-canvas-ui='true']")) return;
    stopInertia();
    velocityRef.current = { vx: 0, vy: 0, lastTime: performance.now() };
    event.currentTarget.setPointerCapture(event.pointerId);
    pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });

    if (pointersRef.current.size === 1) {
      const now = Date.now();
      if (event.pointerType === "touch" && now - lastTapRef.current < 300) {
        const rect = event.currentTarget.getBoundingClientRect();
        const pointX = event.clientX - rect.left;
        const pointY = event.clientY - rect.top;
        if (transform.scale > 0.95) fitView();
        else zoomTo(1.05, pointX, pointY);
        lastTapRef.current = 0;
      } else if (event.pointerType === "touch") {
        lastTapRef.current = now;
      }
      pinchRef.current = null;
      setDragging(true);
    } else if (pointersRef.current.size === 2) {
      const [first, second] = [...pointersRef.current.values()];
      const distance = Math.hypot(second.x - first.x, second.y - first.y);
      const midpointX = (first.x + second.x) / 2;
      const midpointY = (first.y + second.y) / 2;
      pinchRef.current = { distance: Math.max(distance, 1), midpointX, midpointY };
      setDragging(true);
    }
  }

  function handlePointerMove(event) {
    if (!pointersRef.current.has(event.pointerId)) return;
    const previous = pointersRef.current.get(event.pointerId);
    pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });

    if (pointersRef.current.size === 2 && pinchRef.current) {
      const viewport = viewportRef.current;
      if (!viewport) return;
      const rect = viewport.getBoundingClientRect();
      const [first, second] = [...pointersRef.current.values()];
      const distance = Math.max(Math.hypot(second.x - first.x, second.y - first.y), 1);
      const midpointX = (first.x + second.x) / 2;
      const midpointY = (first.y + second.y) / 2;
      const scaleFactor = distance / pinchRef.current.distance;
      const panDx = midpointX - pinchRef.current.midpointX;
      const panDy = midpointY - pinchRef.current.midpointY;
      const localX = midpointX - rect.left;
      const localY = midpointY - rect.top;

      pinchRef.current = { distance, midpointX, midpointY };
      setTransform((current) => {
        const minimum = Math.min(MIN_ZOOM, fitTransform(viewport.clientWidth, viewport.clientHeight, canvasWidth, canvasHeight).scale);
        const nextScale = clampZoom(current.scale * scaleFactor, minimum);
        const ratio = nextScale / current.scale;
        return {
          scale: nextScale,
          x: localX - (localX - (current.x + panDx)) * ratio,
          y: localY - (localY - (current.y + panDy)) * ratio,
        };
      });
      return;
    }

    if (pointersRef.current.size === 1 && previous) {
      const dx = event.clientX - previous.x;
      const dy = event.clientY - previous.y;
      const now = performance.now();
      const dt = Math.max(8, now - velocityRef.current.lastTime);
      const scaleToFrame = 16 / dt;
      velocityRef.current = {
        vx: Math.max(-45, Math.min(45, velocityRef.current.vx * 0.35 + dx * scaleToFrame * 0.65)),
        vy: Math.max(-45, Math.min(45, velocityRef.current.vy * 0.35 + dy * scaleToFrame * 0.65)),
        lastTime: now,
      };
      setTransform((current) => ({ ...current, x: current.x + dx, y: current.y + dy }));
    }
  }

  function handlePointerUp(event) {
    const wasSingleDrag = pointersRef.current.size === 1;
    pointersRef.current.delete(event.pointerId);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    if (pointersRef.current.size < 2) pinchRef.current = null;

    if (pointersRef.current.size === 0) {
      setDragging(false);
      const { vx, vy, lastTime } = velocityRef.current;
      const speed = Math.hypot(vx, vy);
      if (wasSingleDrag && speed > 1.4 && performance.now() - lastTime < 90) {
        let currentVx = vx;
        let currentVy = vy;
        const step = () => {
          currentVx *= 0.9;
          currentVy *= 0.9;
          if (Math.hypot(currentVx, currentVy) < 0.35) {
            inertiaRafRef.current = null;
            return;
          }
          setTransform((current) => ({ ...current, x: current.x + currentVx, y: current.y + currentVy }));
          inertiaRafRef.current = requestAnimationFrame(step);
        };
        inertiaRafRef.current = requestAnimationFrame(step);
      }
    }
  }

  function pan(dx, dy) {
    setTransform((current) => ({ ...current, x: current.x + dx, y: current.y + dy }));
  }

  function panToCanvasPoint(canvasX, canvasY) {
    const viewport = viewportRef.current;
    if (!viewport) return;
    setTransform((current) => ({
      ...current,
      x: viewport.clientWidth / 2 - canvasX * current.scale,
      y: viewport.clientHeight / 2 - canvasY * current.scale,
    }));
  }

  return {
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
  };
}
