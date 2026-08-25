import { useCallback, useRef } from "react"

export function useWindowStack() {
    const topZIndexRef = useRef(0)

    const getNextZIndex = useCallback(() => {
        topZIndexRef.current += 1
        return topZIndexRef.current
    }, [])

    const registerZIndex = useCallback((value: number) => {
        if (value > topZIndexRef.current) topZIndexRef.current = value
    }, [])

    return { getNextZIndex, registerZIndex }
}
