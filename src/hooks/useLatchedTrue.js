import { useState } from "react";

export function useLatchedTrue(value) {
    const [latched, setLatched] = useState(false);
    if (value && !latched) {
        setLatched(true);
    }
    return latched;
}
