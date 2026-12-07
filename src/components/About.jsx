import about1Md from "../content/about_1.md?raw";
import about2Md from "../content/about_2.md?raw";
import { parseFrontmatter, parseMarkdown } from "../utils/parseMarkdown.js";
import { useSlideEntered } from "../hooks/SlideEnteredContext.jsx";
import { useLatchedTrue } from "../hooks/useLatchedTrue.js";
import SlidingY from "./SlidingY.jsx";
import Colophon from "./Colophon.jsx";
import "./About.css";

export default function About() {
    const { meta, body: body1 } = parseFrontmatter(about1Md);
    const { body: body2 } = parseFrontmatter(about2Md);
    const html1 = parseMarkdown(body1);
    const html2 = parseMarkdown(body2);
    const entered = useSlideEntered();
    const isOpen = useLatchedTrue(entered);

    return (
        <div>
            <div className={`header`}>
                <div className={`sliding-x${isOpen ? " is-visible" : ""}`}>
                    <h1>{meta.title}</h1>
                </div>
            </div>
            {/* Two columns on the grid, see .about-columns in About.css:
                about_1 (prose) 9 cells | 1-cell gutter | about_2 (team,
                contact, acknowledgements) 9 cells. Both are direct children
                of SlidingY so each keeps the slide-in + scroll-when-settled
                behaviour from animations.css. */}
            <SlidingY open={entered} className="about-columns">
                <div
                    className="content-body b shorter about-col about-col--main"
                    dangerouslySetInnerHTML={{ __html: html1 }}
                />
                <div
                    className="content-body b shorter about-col about-col--side"
                    dangerouslySetInnerHTML={{ __html: html2 }}
                />
            </SlidingY>

            <Colophon />
        </div>
    );
}
