export default function Figure({ src, alt }) {
    if (!src) return null;

    return (
        <figure className="figure">
            <img
                src={src}
                alt={alt}
            />
        </figure>
    );
}
