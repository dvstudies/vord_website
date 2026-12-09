import { useRef } from "react";
import { useGridFitCells } from "../../hooks/useGridFitCells.js";

export default function TitleBox({ title, isOpen, max, className = "", style }) {
    const boxRef = useRef(null);
    const h1Ref = useRef(null);
    const cells = useGridFitCells(h1Ref, { max });
    // whole-cell height for wrapped titles (only applied in the mobile CSS)
    const rows = useGridFitCells(h1Ref, { axis: "height", boxRef, min: 2 });

    return (
        <div
            ref={boxRef}
            className={`title-box${className ? ` ${className}` : ""}`}
            style={{ "--title-cells": cells, "--title-rows": rows, ...style }}
        >
            <div className={`sliding-x${isOpen ? " is-visible" : ""}`}>
                <h1 ref={h1Ref}>{title}</h1>
            </div>
        </div>
    );
}
