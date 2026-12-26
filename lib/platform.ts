"use client";
import * as React from "react";

/** The key of the shortcuts on this computer: "⌘" on a Mac, "Ctrl" elsewhere (and until the page has loaded). */
export function useModKey() {
  const [mod, setMod] = React.useState("Ctrl");
  React.useEffect(() => {
    if (/mac|iphone|ipad/i.test(navigator.userAgent)) setMod("⌘");
  }, []);
  return mod;
}
