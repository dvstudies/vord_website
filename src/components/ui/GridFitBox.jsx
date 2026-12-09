import { useRef } from "react";
import { useGridFitCells } from "../../hooks/useGridFitCells.js";

// A box whose height snaps to whole grid cells based on its text content.
// Cap it in CSS with `--fit-max` (in cells); past the cap the box scrolls.
export default function GridFitBox({
    as: Tag = "div",
    className = "",
    style,
    html,
    children,
    ...rest
}) {
    const boxRef = useRef(null);
    const innerRef = useRef(null);
    const rows = useGridFitCells(innerRef, { axis: "height", boxRef });

    return (
        <Tag
            ref={boxRef}
            className={`grid-fit${className ? ` ${className}` : ""}`}
            style={{ "--fit-rows": rows, ...style }}
            {...rest}
        >
            {html != null ? (
                <div
                    ref={innerRef}
                    className="grid-fit__inner"
                    dangerouslySetInnerHTML={{ __html: html }}
                />
            ) : (
                <div
                    ref={innerRef}
                    className="grid-fit__inner"
                >
                    {children}
                </div>
            )}
        </Tag>
    );
}
