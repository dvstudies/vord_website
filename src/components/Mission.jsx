import missionMd from "../content/mission.md?raw";
import { parseFrontmatter, parseMarkdown } from "../utils/parseMarkdown.js";
import { useSlideEntered } from "../hooks/SlideEnteredContext.jsx";
import { useLatchedTrue } from "../hooks/useLatchedTrue.js";
import SlidingY from "./SlidingY.jsx";
import TitleBox from "./TitleBox.jsx";

import "./Mission.css";

export default function Mission() {
    const { meta, body } = parseFrontmatter(missionMd);
    const html = parseMarkdown(body);
    const entered = useSlideEntered();
    const isOpen = useLatchedTrue(entered);

    return (
        <div>
            <TitleBox title={meta.title} isOpen={isOpen} />
            <SlidingY open={isOpen} className="content-sliding-y">
                <div
                    className="content-body w"
                    dangerouslySetInnerHTML={{ __html: html }}
                />
            </SlidingY>
        </div>
    );
}
