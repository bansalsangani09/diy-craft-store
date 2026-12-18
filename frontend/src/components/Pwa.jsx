"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";

export default function Pwa() {
  const path = usePathname();
  const [offline, setOffline] = useState(false);
  const [update, setUpdate] = useState(false);
  const [prompt, setPrompt] = useState(null);
  const [ios, setIos] = useState(false);
  const [help, setHelp] = useState(false);
  const [slot, setSlot] = useState(null);

  useEffect(() => {
    setSlot(document.getElementById("install-app"));
    const standalone = matchMedia("(display-mode: standalone)");
    const installed = () => {
      setPrompt(null);
      setIos(false);
      setHelp(false);
    };
    const offer = event => {
      event.preventDefault();
      if (!standalone.matches && !navigator.standalone) setPrompt(event);
    };
    const ua = navigator.userAgent;
    setIos(!standalone.matches && !navigator.standalone &&
      (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) &&
      /Version\/.+Safari/.test(ua));
    const connection = () => setOffline(!navigator.onLine);
    connection();
    window.addEventListener("offline", connection);
    window.addEventListener("online", connection);
    window.addEventListener("beforeinstallprompt", offer);
    window.addEventListener("appinstalled", installed);
    standalone.addEventListener("change", installed);

    let registration;
    let disposed = false;
    const check = () => {
      if (registration?.waiting && navigator.serviceWorker.controller) setUpdate(true);
      registration?.installing?.addEventListener("statechange", event => {
        if (event.target.state === "installed" && navigator.serviceWorker.controller) setUpdate(true);
      });
    };
    const refresh = () => registration?.update().catch(() => {});
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" })
        .then(reg => {
          if (disposed) return;
          registration = reg;
          check();
          reg.addEventListener("updatefound", check);
          window.addEventListener("focus", refresh);
        }).catch(error => console.error("Service worker registration failed", error));
    }
    return () => {
      disposed = true;
      registration?.removeEventListener("updatefound", check);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("offline", connection);
      window.removeEventListener("online", connection);
      window.removeEventListener("beforeinstallprompt", offer);
      window.removeEventListener("appinstalled", installed);
      standalone.removeEventListener("change", installed);
    };
  }, []);

  async function install() {
    if (!prompt) return setHelp(!help);
    setPrompt(null);
    await prompt.prompt();
  }

  const showUpdate = update && !/^\/(checkout|account|admin|cart)(\/|$)/.test(path);
  return <>
    {slot && (ios || prompt) && createPortal(<>
      <button type="button" onClick={install} className="mt-4 rounded-full border border-linen/40 px-5 py-2 text-sm hover:bg-linen/10">
        Install App
      </button>
      {help && <p role="status" className="mt-3 text-sm">In Safari, tap Share, then Add to Home Screen. Enable Open as Web App if shown, then tap Add.</p>}
    </>, slot)}
    {(offline || showUpdate) && <aside role="status" className="fixed inset-x-0 bottom-0 z-[60] bg-sage px-4 pt-2 text-center text-sm text-white" style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 0.5rem)" }}>
      {offline ? <>Offline · Reconnect to shop or sign in. <a className="underline" href="/offline.html">Saved reading</a></> :
        <>Update available. Close all store tabs and reopen when ready. <button className="underline" onClick={() => setUpdate(false)}>Dismiss</button></>}
    </aside>}
  </>;
}
