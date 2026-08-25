import { IoLockOpenOutline } from "react-icons/io5"

interface Prop {
    onClick: () => void
}

export default function LockButton({ onClick }: Prop) {
    return <button
        type="button"
        onClick={onClick}
        title="ロック"
        className="fixed bottom-6 right-6 z-50 w-12 h-12 rounded-full bg-slate-800 text-white shadow-lg hover:bg-slate-700 flex items-center justify-center"
    >
        <IoLockOpenOutline size={20} />
    </button>
}
