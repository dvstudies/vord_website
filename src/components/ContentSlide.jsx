import { useSlideEntered } from "../hooks/SlideEnteredContext.js";
import { useLatchedTrue } from "../hooks/useLatchedTrue.js";
import SlidingY from "./ui/SlidingY.jsx";
import TitleBox from "./ui/TitleBox.jsx";
import GridFitBox from "./ui/GridFitBox.jsx";

export default function ContentSlide({ title, subtitle, columns = [], children }) {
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
                {columns.map((html, i) => (
                    <div
                        key={i}
                        className="sliding-y__slot"
                    >
                        <GridFitBox
                            className="content-body"
                            html={html}
                        />
                    </div>
                ))}
            </SlidingY>
            {typeof children === "function" ? children(isOpen) : children}
        </article>
    );
}
