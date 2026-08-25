import DropdownMenu from "./DropdownMenu"

export interface AddButtonItem {
    label: string
    onClick: () => void
}

interface Prop {
    items: AddButtonItem[]
}

export default function AddButton({ items }: Prop) {
    return <div className="fixed bottom-24 right-6 z-50">
        <DropdownMenu
            direction="up"
            trigger="+"
            triggerClassName="w-12 h-12 rounded-full bg-slate-800 text-white text-2xl leading-none shadow-lg hover:bg-slate-700 flex items-center justify-center"
        >
            {items.map(item => (
                <button
                    key={item.label}
                    type="button"
                    className="w-full text-left px-3 py-1.5 hover:bg-slate-100"
                    onClick={item.onClick}
                >
                    {item.label}
                </button>
            ))}
        </DropdownMenu>
    </div>
}
