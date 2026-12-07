import { useLayoutEffect, useMemo, useRef, useState } from "react";

// used for news and participants button-cell
const SPEED_PX_PER_SEC = 70;
const MAX_REPEATS = 60;

export default function LoopXButton({
    text,
    separator = " // ",
    speed = SPEED_PX_PER_SEC,
    as: Tag = "h2",
    className = "",
    onClick,
    ...rest
}) {
    const containerRef = useRef(null);
    const unitRef = useRef(null);
    const [unitWidth, setUnitWidth] = useState(0);
    const [repeats, setRepeats] = useState(2);

    const unit = `${text}${separator}`;
    const clickable = typeof onClick === "function";

    useLayoutEffect(() => {
        const container = containerRef.current;
        const unitEl = unitRef.current;
        if (!container || !unitEl) return;

        function measure() {
            const uw = unitEl.getBoundingClientRect().width;
            const cw = container.getBoundingClientRect().width;
            if (uw <= 0) return;
            setUnitWidth(uw);
            setRepeats(
                Math.min(
                    MAX_REPEATS,
                    Math.max(2, Math.ceil((cw * 2) / uw) + 1),
                ),
            );
        }

        measure();

        const ro = new ResizeObserver(measure);
        ro.observe(container);
        ro.observe(unitEl);
        return () => ro.disconnect();
    }, [text, separator]);

    const duration = unitWidth > 0 ? unitWidth / speed : 0;
    const items = useMemo(() => Array.from({ length: repeats }), [repeats]);

    function handleKeyDown(e) {
        if (!clickable) return;
        if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onClick(e);
        }
    }

    return (
        <div
            ref={containerRef}
            className={`loop-x${clickable ? " clickable" : ""}${className ? ` ${className}` : ""}`}
            onClick={onClick}
            role={clickable ? "button" : undefined}
            tabIndex={clickable ? 0 : undefined}
            onKeyDown={clickable ? handleKeyDown : undefined}
            {...rest}
        >
            <Tag className="sr-only">{text}</Tag>

            <div
                className="loop-x-track"
                aria-hidden="true"
                style={{
                    "--loop-x-unit-width": `${unitWidth}px`,
                    "--loop-x-duration": `${duration}s`,
                }}
            >
                {items.map((_, i) => (
                    <Tag
                        key={i}
                        ref={i === 0 ? unitRef : undefined}
                        className="loop-x-unit"
                    >
                        {unit}
                    </Tag>
                ))}
            </div>
        </div>
    );
}
