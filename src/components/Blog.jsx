import { Fragment, useState } from "react";
import { fmtLong } from "../utils/parseMarkdown.js";
import { useSlideEntered } from "../hooks/SlideEnteredContext.jsx";
import { useLatchedTrue } from "../hooks/useLatchedTrue.js";
import LoopXButton from "./LoopXButton.jsx";
import SlidingY from "./SlidingY.jsx";
import TitleBox from "./TitleBox.jsx";

import "./Blog.css";

export default function Blog({ post }) {
    const entered = useSlideEntered();
    const isOpen = useLatchedTrue(entered);
    const [participantsOpen, setParticipantsOpen] = useState(false);
    // Gallery card last hovered: stays on top after the pointer leaves,
    // until another card is hovered (no snap back to the stacking order).
    const [frontCard, setFrontCard] = useState(null);

    if (!post) return null;

    return (
        <article className="post">
            <TitleBox
                title={post.title}
                isOpen={isOpen}
            />
            {(post.date || post.location) && (
                <div className="header sub b">
                    <p className="t-code">
                        <em>
                            {fmtLong(post.date)}
                            {post.date && post.location ? " — " : ""}
                            {post.location}
                        </em>
                    </p>
                </div>
            )}
            <SlidingY open={isOpen} className="content-sliding-y">
                <div
                    className="content-body shorter b"
                    dangerouslySetInnerHTML={{ __html: post.html }}
                />
            </SlidingY>

            <div className="participants">
                {post.participants?.length > 0 && (
                    <>
                        <LoopXButton
                            text="Participants"
                            className="cell h1u b"
                            onClick={() => setParticipantsOpen((v) => !v)}
                            aria-expanded={participantsOpen}
                        />
                        <SlidingY open={participantsOpen}>
                            <div className="cell b scrollable">
                                <p>
                                    {post.participants.map((participant, i) => (
                                        <Fragment key={i}>
                                            {participant.name} {/* <br /> */}
                                            {" / "}
                                            <span className="t-code">
                                                {participant.affiliation}
                                            </span>
                                            <hr />
                                        </Fragment>
                                    ))}
                                </p>
                            </div>
                        </SlidingY>
                    </>
                )}
            </div>

            {post.gallery?.length > 0 && (
                <div
                    className={`gallery${isOpen ? " is-open" : ""}`}
                    style={{ "--count": post.gallery.length }}
                >
                    {post.gallery.map((item, i) => (
                        <figure
                            key={item.src}
                            className="gallery__card"
                            style={{
                                "--i": i,
                                zIndex: frontCard === i ? 10 : undefined,
                            }}
                            onPointerEnter={() => setFrontCard(i)}
                        >
                            <img
                                src={item.src}
                                alt={item.alt}
                                loading="lazy"
                            />
                        </figure>
                    ))}
                </div>
            )}

            {post.img && (
                <div className="img">
                    <img
                        src={post.img}
                        alt={post.title}
                    />
                </div>
            )}
        </article>
    );
}
