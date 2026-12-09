import { fmtLong } from "../utils/parseMarkdown.js";
import ContentSlide from "./ContentSlide.jsx";
import Participants from "./modules/Participants.jsx";
import Gallery from "./modules/Gallery.jsx";
import Figure from "./modules/Figure.jsx";
import "./modules/modules.css";

export default function Post({ post }) {
    const subtitle = [fmtLong(post.date), post.location]
        .filter(Boolean)
        .join(" — ");

    return (
        <ContentSlide
            title={post.title}
            subtitle={subtitle}
            columns={post.columns}
        >
            {(isOpen) => (
                <>
                    <Participants people={post.participants} />
                    <Gallery
                        items={post.gallery}
                        isOpen={isOpen}
                    />
                    <Figure
                        src={post.img}
                        alt={post.title}
                    />
                </>
            )}
        </ContentSlide>
    );
}
