"use client";

import { useState } from "react";

export function useEventCalendar() {
  const [view, setView] = useState("month");
  const [month, setMonth] = useState(() => {
    const today = new Date();
    return new Date(today.getFullYear(), today.getMonth(), 1);
  });
  const [weekStart, setWeekStart] = useState(() => {
    const day = new Date();
    day.setDate(day.getDate() - day.getDay());
    day.setHours(0, 0, 0, 0);
    return day;
  });

  function goToToday() {
    const today = new Date();
    setMonth(new Date(today.getFullYear(), today.getMonth(), 1));
    const start = new Date(today);
    start.setDate(start.getDate() - start.getDay());
    start.setHours(0, 0, 0, 0);
    setWeekStart(start);
  }

  function stepCalendar(delta) {
    if (view === "week") {
      setWeekStart((current) => {
        const next = new Date(current);
        next.setDate(next.getDate() + delta * 7);
        return next;
      });
      return;
    }
    setMonth((current) => new Date(current.getFullYear(), current.getMonth() + delta, 1));
  }

  return { view, setView, month, weekStart, goToToday, stepCalendar };
}
