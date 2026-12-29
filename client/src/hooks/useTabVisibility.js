import { useEffect } from "react";

function restoreSharpDisplay() {
  const root = document.getElementById("root");
  if (!root) return;

  root.style.transform = "translateZ(0)";
  void root.offsetHeight;
  root.style.transform = "";
  window.dispatchEvent(new Event("resize"));
}

export function useTabVisibility() {
  useEffect(() => {
    const onVisible = () => {
      if (document.hidden) return;
      restoreSharpDisplay();
    };

    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("pageshow", onVisible);

    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("pageshow", onVisible);
    };
  }, []);
}
