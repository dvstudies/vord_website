import { createContext, useContext } from "react";

const SlideEnteredContext = createContext(false);

export const SlideEnteredProvider = SlideEnteredContext.Provider;

export function useSlideEntered() {
    return useContext(SlideEnteredContext);
}
