import { useLayoutEffect, useState } from "react";

// Snaps a box to a whole number of grid cells based on its content.
// - axis "width": measures `ref`'s scrollWidth (content of the box itself).
// - axis "height": measures `ref`'s natural height (an unconstrained inner
//   wrapper) and adds the vertical padding + border of `boxRef` (the box
//   being sized, defaults to ref's parent).
export function useGridFitCells(
    ref,
    {
        axis = "width",
        boxRef = null,
        extraCells = axis === "width" ? 0.5 : 0,
        min = 1,
        max = Infinity,
        fallback = axis === "width" ? 15 : 1,
    } = {},
) {
    const [cells, setCells] = useState(fallback);

    useLayoutEffect(() => {
        const el = ref.current;
        if (!el) return;
        const box = axis === "height" ? (boxRef?.current ?? el.parentElement) : null;

        function measure() {
            const grid = parseFloat(
                getComputedStyle(document.documentElement).getPropertyValue("--grid-size"),
            );
            if (!grid) return;

            let size;
            if (axis === "height") {
                size = el.offsetHeight;
                if (box) {
                    const cs = getComputedStyle(box);
                    size +=
                        parseFloat(cs.paddingTop) +
                        parseFloat(cs.paddingBottom) +
                        parseFloat(cs.borderTopWidth) +
                        parseFloat(cs.borderBottomWidth);
                }
            } else {
                size = el.scrollWidth;
            }

            const needed = size / grid + extraCells;
            const n = Math.min(max, Math.max(min, Math.ceil(needed - 0.02)));
            setCells((prev) => (prev === n ? prev : n));
        }

        measure();
        const ro = new ResizeObserver(measure);
        ro.observe(el);
        if (box) ro.observe(box);
        window.addEventListener("resize", measure);
        document.fonts?.ready.then(measure);
        return () => {
            ro.disconnect();
            window.removeEventListener("resize", measure);
        };
    }, [ref, boxRef, axis, extraCells, min, max]);

    return cells;
}
