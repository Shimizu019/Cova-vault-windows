import { useLayoutEffect } from "react";
import { defaults, accents, type Appearance } from "@/lib/appearance";
import { useUIStore } from "@/store";

export function useAppearance(preferences: Appearance = defaults) {
  const { theme, accent, font, size, compact, badges, contrast } = preferences;
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    root.dataset.contrast = String(contrast);
    root.dataset.badges = String(badges);
    root.style.setProperty("--ui-primary", accents[accent] ?? accents.Violet);
    root.style.fontFamily = `"${font}", system-ui, sans-serif`;
    root.style.fontSize = `${[15,16,17,18][size] ?? 16}px`;
    return () => {
      delete root.dataset.theme;
      delete root.dataset.contrast;
      delete root.dataset.badges;
      for (const property of ["--ui-primary", "font-family", "font-size"]) root.style.removeProperty(property);
    };
  }, [theme, accent, font, size, badges, contrast]);

  useLayoutEffect(() => {
    useUIStore.getState().setSidebarCollapsed(compact);
  }, [compact]);
}
