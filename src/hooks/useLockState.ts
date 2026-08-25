import { useEffect, useState } from "react"

const STORAGE_KEY = 'plash-screen-locked'

export function useLockState() {
    const [locked, setLocked] = useState(() => localStorage.getItem(STORAGE_KEY) === 'true')

    useEffect(() => {
        localStorage.setItem(STORAGE_KEY, String(locked))
    }, [locked])

    return {
        locked,
        lock: () => setLocked(true),
        unlock: () => setLocked(false),
    }
}
