import { useCallback, useEffect, useRef, useState } from "react";

const SNAP_IDLE_MS = 140;

const SNAP_EPSILON = 0.06;

const SNAP_SETTLE_MS = 500;

const ENTER_THRESHOLD = 0.1;

export function useStackScroll(slides, { onActiveChange } = {}) {
    const stageRef = useRef(null);
    const slideRefs = useRef([]);
    const lastNavId = useRef(undefined);
    const lastEnteredId = useRef(null);
    const [enteredId, setEnteredId] = useState(null);
    const lastCoverIdx = useRef(0);
    const [coverIdx, setCoverIdx] = useState(0);

    useEffect(() => {
        const stage = stageRef.current;
        if (!stage || slides.length === 0) return;

        const segments = Math.max(1, slides.length - 1);
        let raf = 0;
        let settleTimer = 0;
        let snapping = false;

        function getProgress() {
            const vh = window.innerHeight;
            const rect = stage.getBoundingClientRect();
            const scrollable = rect.height - vh;
            const progress =
                scrollable > 0
                    ? Math.min(1, Math.max(0, -rect.top / scrollable))
                    : 0;
            return { rect, scrollable, progress };
        }

        function update() {
            raf = 0;
            const { rect, progress } = getProgress();
            const vh = window.innerHeight;
            const vw = window.innerWidth;

            let activeIdx = 0;
            let settledIdx = 0;
            let fullyCoveredIdx = 0;
            slideRefs.current.forEach((el, i) => {
                if (!el || i === 0) return;
                const segProgress = Math.min(
                    1,
                    Math.max(0, progress * segments - (i - 1)),
                );
                if (segProgress > 0) activeIdx = i;
                if (segProgress >= ENTER_THRESHOLD) settledIdx = i;
                if (segProgress >= 1) fullyCoveredIdx = i;
                const offset = 1 - segProgress;
                const axis = slides[i].axis;
                el.style.transform =
                    axis === "horizontal"
                        ? `translate3d(${offset * vw}px, 0, 0)`
                        : `translate3d(0, ${offset * vh}px, 0)`;
            });

            const engaged = rect.top <= vh * 0.45;
            const navId = engaged ? (slides[activeIdx]?.id ?? null) : null;
            if (navId !== lastNavId.current) {
                lastNavId.current = navId;
                onActiveChange?.(navId);
            }

            if (fullyCoveredIdx !== lastCoverIdx.current) {
                lastCoverIdx.current = fullyCoveredIdx;
                setCoverIdx(fullyCoveredIdx);
            }

            const nextEnteredId = engaged
                ? (slides[settledIdx]?.id ?? null)
                : null;
            if (nextEnteredId !== lastEnteredId.current) {
                lastEnteredId.current = nextEnteredId;
                setEnteredId(nextEnteredId);
            }
        }

        function trySnap() {
            if (snapping) return;
            const { rect, scrollable, progress } = getProgress();
            if (scrollable <= 0 || progress <= 0 || progress >= 1) return;

            const step = progress * segments;
            const nearest = Math.round(step);
            if (Math.abs(step - nearest) < SNAP_EPSILON) return;

            const docTop = rect.top + window.scrollY;
            const targetY = docTop + (nearest / segments) * scrollable;

            snapping = true;
            window.scrollTo({ top: targetY, behavior: "smooth" });
            setTimeout(() => {
                snapping = false;
            }, SNAP_SETTLE_MS);
        }

        function scheduleSnap() {
            clearTimeout(settleTimer);
            settleTimer = setTimeout(trySnap, SNAP_IDLE_MS);
        }

        function onScroll() {
            if (!raf) raf = requestAnimationFrame(update);
            scheduleSnap();
        }

        function onResize() {
            if (!raf) raf = requestAnimationFrame(update);
        }

        update();
        window.addEventListener("scroll", onScroll, { passive: true });
        window.addEventListener("resize", onResize);
        return () => {
            if (raf) cancelAnimationFrame(raf);
            clearTimeout(settleTimer);
            window.removeEventListener("scroll", onScroll);
            window.removeEventListener("resize", onResize);
        };

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [slides]);

    const scrollToId = useCallback(
        (navId, { instant = false } = {}) => {
            const stage = stageRef.current;
            if (!stage) return;
            const slideList = slides;
            const index = slideList.findIndex((s) => s.id === navId);
            if (index === -1) return;

            const segments = Math.max(1, slideList.length - 1);
            const vh = window.innerHeight;
            const docTop = stage.getBoundingClientRect().top + window.scrollY;
            const stageHeight = stage.offsetHeight;
            const targetProgress = index / segments;
            const targetY = docTop + targetProgress * (stageHeight - vh);

            window.scrollTo({
                top: targetY,
                behavior: instant ? "instant" : "smooth",
            });
        },
        [slides],
    );

    return { stageRef, slideRefs, scrollToId, enteredId, coverIdx };
}
