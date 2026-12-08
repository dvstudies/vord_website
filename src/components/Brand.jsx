import "./Brand.css";

// Top-left DVS / UZH attribution. Rendered by App *outside* the Stack
// (not inside the Landing slide) so it keeps floating above every
// slide, as it did when the Landing was a separate fixed layer.
export function BrandAttribution({ opacity = 1 }) {
    const logoUrl = `${import.meta.env.BASE_URL}dvs-svg-uz_bright.png`;

    return (
        <div
            className="brand-attribution"
            style={{ opacity }}
        >
            <img
                src={logoUrl}
                alt="Digital Visual Studies — University of Zurich"
            />
        </div>
    );
}

export default function Brand({ opacity = 1 }) {
    return (
        <>
            {/* Centred wordmark */}
            <header
                className="brand"
                style={{ opacity }}
                aria-label="VORD"
            >
                <h1>VORD</h1>
                <p>Visual Open Research Data</p>
            </header>
        </>
    );
}
