"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Maximize } from "lucide-react";

/** Lama petunjuk tampil setelah halaman dibuka atau remote/mouse dipakai. */
const HINT_MS = 8000;
/** Tombol OK remote: Enter di kebanyakan TV, "Select"/"Accept" di sebagian browser TV. */
const OK_KEYS = new Set(["Enter", "NumpadEnter", "Select", "Accept"]);
/** Sebagian remote lama hanya mengirim keyCode: 13 = Enter, 23 = DPAD_CENTER Android TV. */
const OK_CODES = new Set([13, 23]);

type WebkitDocument = Document & { webkitFullscreenElement?: Element | null };
type WebkitElement = HTMLElement & { webkitRequestFullscreen?: () => void };

function fullscreenElement(): Element | null {
  return document.fullscreenElement ?? (document as WebkitDocument).webkitFullscreenElement ?? null;
}

/** Sudah memenuhi layar: mode layar penuh halaman, F11, atau browser kiosk. */
function fillsScreen(): boolean {
  return (
    !!fullscreenElement() ||
    window.matchMedia("(display-mode: fullscreen)").matches ||
    (window.innerWidth >= screen.width && window.innerHeight >= screen.height)
  );
}

function enterFullscreen() {
  if (fullscreenElement()) return;
  const root = document.documentElement as WebkitElement;
  if (root.requestFullscreen) root.requestFullscreen({ navigationUI: "hide" }).catch(() => {});
  else root.webkitRequestFullscreen?.();
}

const subscribeNothing = () => () => {};
/** Pratinjau di panel memuat layar ini di dalam iframe; di sana petunjuk tidak perlu. */
const isTopWindow = () => window.self === window.top;

function isOkKey(e: KeyboardEvent): boolean {
  return OK_KEYS.has(e.key) || OK_CODES.has(e.keyCode);
}

/**
 * Tombol OK pada remote TV (atau Enter) membuat layar penuh. Selama layar belum penuh, petunjuk muncul beberapa
 * detik saat halaman dibuka dan setiap kali remote atau mouse dipakai. Tidak tampil di pratinjau panel (iframe).
 */
export function FullscreenHint() {
  const enabled = useSyncExternalStore(subscribeNothing, isTopWindow, () => false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const show = () => {
      clearTimeout(timer);
      if (fillsScreen()) return setVisible(false);
      setVisible(true);
      timer = setTimeout(() => setVisible(false), HINT_MS);
    };
    const onKey = (e: KeyboardEvent) => {
      // Enter pada tombol petunjuk sudah memicu klik tombol itu.
      if (isOkKey(e) && !(e.target instanceof Element && e.target.closest(".fs-hint"))) enterFullscreen();
      show();
    };
    const onResize = () => {
      if (fillsScreen()) setVisible(false);
    };
    show();
    document.addEventListener("fullscreenchange", show);
    document.addEventListener("webkitfullscreenchange", show);
    window.addEventListener("resize", onResize);
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", show);
    window.addEventListener("pointermove", show);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("fullscreenchange", show);
      document.removeEventListener("webkitfullscreenchange", show);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", show);
      window.removeEventListener("pointermove", show);
    };
  }, [enabled]);

  if (!enabled) return null;
  return (
    <button type="button" className="fs-hint" data-visible={visible} tabIndex={visible ? 0 : -1} onClick={enterFullscreen}>
      <Maximize aria-hidden="true" />
      <span>
        Tekan <kbd>OK</kbd> pada remote untuk layar penuh
      </span>
    </button>
  );
}
