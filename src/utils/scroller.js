// On touch devices the page scrolls inside `.sections` instead of the window,
// so the browser's address bar never collapses and the viewport height stays
// stable. Keep this query in sync with the matching block in global.css.
export const SCROLLER_QUERY = "(hover: none) and (pointer: coarse)";

const mql =
    typeof window !== "undefined" && window.matchMedia
        ? window.matchMedia(SCROLLER_QUERY)
        : null;

function containerEl() {
    return mql?.matches ? document.querySelector(".sections") : null;
}

export function getScrollTop() {
    const el = containerEl();
    return el ? el.scrollTop : window.scrollY;
}

export function getViewportHeight() {
    const el = containerEl();
    return el ? el.clientHeight : window.innerHeight;
}

// Viewport-relative top of the scrolling area (0 for the window).
export function getScrollerTop() {
    const el = containerEl();
    return el ? el.getBoundingClientRect().top : 0;
}

export function scrollToY(top, behavior = "smooth") {
    (containerEl() ?? window).scrollTo({ top, behavior });
}

// Listens on both targets: element scroll events don't reach the window, and
// the active mode can change (e.g. devtools device emulation).
export function onScroll(handler) {
    const el = document.querySelector(".sections");
    const opts = { passive: true };
    window.addEventListener("scroll", handler, opts);
    el?.addEventListener("scroll", handler, opts);
    mql?.addEventListener?.("change", handler);
    return () => {
        window.removeEventListener("scroll", handler, opts);
        el?.removeEventListener("scroll", handler, opts);
        mql?.removeEventListener?.("change", handler);
    };
}
