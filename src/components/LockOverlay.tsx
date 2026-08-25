import { useEffect, useState } from "react"
import { IoLockClosedOutline } from "react-icons/io5"

const OVERLAY_Z_INDEX = 2_000_000_000
const HOVER_ZONE_SIZE = 80

interface Prop {
    onUnlock: () => void
}

export default function LockOverlay({ onUnlock }: Prop) {
    const [showButton, setShowButton] = useState(false)

    useEffect(() => {
        const handlePointerMove = (e: PointerEvent) => {
            const inZone = e.clientX > window.innerWidth - HOVER_ZONE_SIZE && e.clientY > window.innerHeight - HOVER_ZONE_SIZE
            setShowButton(inZone)
        }
        document.addEventListener('pointermove', handlePointerMove)
        return () => document.removeEventListener('pointermove', handlePointerMove)
    }, [])

    return <div className="fixed inset-0" style={{ zIndex: OVERLAY_Z_INDEX }}>
        {showButton && (
            <button
                type="button"
                onClick={onUnlock}
                title="ロック解除"
                className="fixed bottom-6 right-6 w-12 h-12 rounded-full bg-slate-800 text-white shadow-lg hover:bg-slate-700 flex items-center justify-center"
            >
                <IoLockClosedOutline size={20} />
            </button>
        )}
    </div>
}
