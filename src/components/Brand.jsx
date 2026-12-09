import "./Brand.css";

export function BrandAttribution() {
    return (
        <div className="brand-attribution">
            <img
                src={`${import.meta.env.BASE_URL}dvs-svg-uz_bright.png`}
                alt="Digital Visual Studies — University of Zurich"
            />
        </div>
    );
}

export default function Brand() {
    return (
        <header
            className="brand"
            aria-label="VORD"
        >
            <h1>VORD</h1>
            <p>Visual Open Research Data</p>
        </header>
    );
}
