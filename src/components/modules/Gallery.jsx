import { useState } from "react";

export default function Gallery({ items, isOpen }) {
    const [frontCard, setFrontCard] = useState(null);

    if (!items?.length) return null;

    return (
        <div
            className={`gallery${isOpen ? " is-revealed" : ""}`}
            style={{ "--count": items.length }}
        >
            {items.map((item, i) => (
                <figure
                    key={item.src}
                    className="gallery__card reveal"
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
    );
}
