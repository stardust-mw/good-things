"use client";

import * as React from "react";

import styles from "./ThemeToggle.module.css";

const STORAGE_KEY = "good-things-theme";
type ThemeMode = "light" | "dark";

const listeners = new Set<() => void>();

function getThemeClass(mode: ThemeMode) {
  return mode === "dark" ? "theme-dark" : "theme-light";
}

function getStoredMode(): ThemeMode {
  if (typeof window === "undefined") return "light";
  return window.localStorage.getItem(STORAGE_KEY) === "dark" ? "dark" : "light";
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);

  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function notifyThemeChange() {
  listeners.forEach((listener) => listener());
}

function applyTheme(mode: ThemeMode) {
  document.body.classList.remove("theme-light", "theme-dark");
  document.body.classList.add(getThemeClass(mode));
}

function setStoredMode(mode: ThemeMode) {
  window.localStorage.setItem(STORAGE_KEY, mode);
  applyTheme(mode);
  notifyThemeChange();
}

function ThemeToggle() {
  const mode = React.useSyncExternalStore<ThemeMode>(subscribe, getStoredMode, () => "light");

  React.useEffect(() => {
    applyTheme(mode);
  }, [mode]);

  const toggleMode = () => {
    setStoredMode(mode === "dark" ? "light" : "dark");
  };

  return (
    <button
      aria-label={mode === "dark" ? "Switch to light mode" : "Switch to dark mode"}
      className={styles.root}
      data-mode={mode}
      onClick={toggleMode}
      title={mode === "dark" ? "Light mode" : "Dark mode"}
      type="button"
    >
      <span className={styles.swatch} aria-hidden="true" />
    </button>
  );
}

export default ThemeToggle;
