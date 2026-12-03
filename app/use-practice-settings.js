"use client";

import { useEffect, useState } from "react";

export function usePracticeSettings(tool, defaults, validators) {
  const key = `musico:settings:${tool}`;
  const [state, setState] = useState(null);

  useEffect(() => {
    let stored;
    try {
      stored = JSON.parse(window.localStorage.getItem(key));
    } catch {
      // Storage can be unavailable or contain invalid data.
    }

    const restored = { ...defaults };
    for (const [name, isValid] of Object.entries(validators)) {
      const value = stored?.[name];
      if (isValid(value)) restored[name] = value;
    }
    setState((current) => current ?? { settings: restored, changed: false });
  }, [key, defaults, validators]);

  useEffect(() => {
    if (!state?.changed) return;
    try {
      window.localStorage.setItem(key, JSON.stringify(state.settings));
    } catch {
      // Keep settings usable in memory when storage is unavailable.
    }
  }, [key, state]);

  function update(name, value) {
    setState((current) => {
      const settings = current?.settings ?? defaults;
      const next = typeof value === "function" ? value(settings[name]) : value;
      return { settings: { ...settings, [name]: next }, changed: true };
    });
  }

  return [state?.settings ?? defaults, update];
}
