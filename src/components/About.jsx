import { loadAbout } from "../utils/content.js";
import ContentSlide from "./ContentSlide.jsx";
import Colophon from "./Colophon.jsx";

const about = loadAbout();

export default function About() {
    return (
        <ContentSlide
            title={about.title}
            columns={about.columns}
        >
            <Colophon />
        </ContentSlide>
    );
}
