import { useLayoutEffect, useState } from "react";

/**
 * How many whole grid cells a box needs to hold `ref`'s text on one line.
 *
 * Measures the element's scrollWidth (its full single-line text width,
 * even while a .sliding-x reveal still has it collapsed to 0), adds the
 * box's horizontal padding + border (`extraCells`, in cells), and rounds
 * UP to the current --grid-size. Re-measures when the element resizes
 * (the grid / font scale changes with the viewport) and once webfonts
 * have loaded, since Gambarino's metrics differ from the fallback's.
 *
 * Returns `fallback` until the first measurement, so SSR / first paint
 * still lands on the grid.
 */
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
            // small epsilon so an exact fit doesn't round up a whole cell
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
