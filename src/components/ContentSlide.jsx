import { useSlideEntered } from "../hooks/SlideEnteredContext.js";
import { useLatchedTrue } from "../hooks/useLatchedTrue.js";
import SlidingY from "./ui/SlidingY.jsx";
import TitleBox from "./ui/TitleBox.jsx";
import GridFitBox from "./ui/GridFitBox.jsx";

export default function ContentSlide({
    title,
    subtitle,
    columns = [],
    children,
}) {
    const entered = useSlideEntered();
    const isOpen = useLatchedTrue(entered);

    return (
        <article className="content-slide fill">
            <TitleBox
                title={title}
                isOpen={isOpen}
            />
            {subtitle && (
                <div className="subtitle-box">
                    <p className="t-code">
                        <em>{subtitle}</em>
                    </p>
                </div>
            )}
            <SlidingY
                open={isOpen}
                className="content-columns"
                style={{ "--columns": columns.length }}
            >
                {columns.map((col, i) => (
                    <div
                        key={i}
                        className="sliding-y__slot link"
                    >
                        {Array.isArray(col) ? (
                            <div className="titled-stack">
                                {col.map(({ heading, html }, k) => (
                                    <div
                                        key={k}
                                        className="titled"
                                    >
                                        <div className="cell titled__head">
                                            <h2>{heading}</h2>
                                        </div>
                                        {html && (
                                            <GridFitBox
                                                className="content-body titled__body"
                                                html={html}
                                            />
                                        )}
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <GridFitBox
                                className="content-body"
                                html={col}
                            />
                        )}
                    </div>
                ))}
            </SlidingY>
            {typeof children === "function" ? children(isOpen) : children}
        </article>
    );
}
