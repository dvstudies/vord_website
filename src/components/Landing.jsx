import Grid from "./Grid/Grid.jsx";
import Brand from "./Brand.jsx";
import Dropdown from "./ui/Dropdown.jsx";
import GridFitBox from "./ui/GridFitBox.jsx";
import { inline } from "../utils/parseMarkdown.js";
import { loadNews } from "../utils/content.js";

import "./Landing.css";

const news = loadNews();

export default function Landing({
    artwork,
    visible = true,
    active = true,
    loaded = false,
    setLoaded,
}) {
    return (
        <>
            <Grid
                artwork={artwork}
                enabled={visible}
                animate={active}
                onLoaded={() => setLoaded(true)}
            />
            <Brand />
            {loaded && artwork && <Credits artwork={artwork} />}
            {loaded && <News />}
        </>
    );
}

function Credits({ artwork }) {
    return (
        <GridFitBox className="credits cell scrollable enter-in">
            <p className="t-code">
                {artwork.meta?.title}
                <br /> CREDITS: {artwork.meta?.artist}, Wikipedia
            </p>
        </GridFitBox>
    );
}

function News() {
    return (
        <Dropdown
            label="News"
            className="news enter-in"
            panelClassName="news__list"
            fit
        >
            {news.map((item, k) => (
                <div
                    key={k}
                    className="news__item agenda"
                >
                    <span className="agenda__time t-mono">{item.date}</span>
                    <p
                        className="agenda__text link"
                        dangerouslySetInnerHTML={{ __html: inline(item.text) }}
                    />
                </div>
            ))}
        </Dropdown>
    );
}
