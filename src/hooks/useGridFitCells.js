import { useLayoutEffect, useState } from "react";

export function useGridFitCells(ref, { extraCells = 0.5, min = 1, max = Infinity, fallback = 15 } = {}) {
    const [cells, setCells] = useState(fallback);

    useLayoutEffect(() => {
        const el = ref.current;
        if (!el) return;

        function measure() {
            const grid = parseFloat(
                getComputedStyle(document.documentElement).getPropertyValue("--grid-size"),
            );
            if (!grid) return;
            const needed = el.scrollWidth / grid + extraCells;

            const n = Math.min(max, Math.max(min, Math.ceil(needed - 0.02)));
            setCells((prev) => (prev === n ? prev : n));
        }

        measure();
        const ro = new ResizeObserver(measure);
        ro.observe(el);
        window.addEventListener("resize", measure);
        document.fonts?.ready.then(measure);
        return () => {
            ro.disconnect();
            window.removeEventListener("resize", measure);
        };
    }, [ref, extraCells, min, max]);

    return cells;
}
