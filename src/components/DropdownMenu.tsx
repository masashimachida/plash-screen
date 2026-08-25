import { useEffect, useRef, useState, type ReactNode } from "react"

interface Prop {
    trigger?: ReactNode
    triggerClassName?: string
    direction?: 'down' | 'up'
    closeOnContentClick?: boolean
    children: ReactNode
}

export default function DropdownMenu({
    trigger = '⋮',
    triggerClassName = 'w-6 h-6 flex items-center justify-center text-slate-600 hover:bg-slate-300 leading-none',
    direction = 'down',
    closeOnContentClick = true,
    children,
}: Prop) {
    const [isOpen, setIsOpen] = useState(false)
    const menuRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        if (!isOpen) return
        const handleClickOutside = (e: PointerEvent) => {
            if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
                setIsOpen(false)
            }
        }
        document.addEventListener('pointerdown', handleClickOutside)
        return () => document.removeEventListener('pointerdown', handleClickOutside)
    }, [isOpen])

    const handleToggle = () => {
        setIsOpen(prev => !prev)
    }

    const handleContentClick = () => {
        if (closeOnContentClick) setIsOpen(false)
    }

    return <div className="relative shrink-0" ref={menuRef}>
        <button
            type="button"
            className={triggerClassName}
            onClick={handleToggle}
        >
            {trigger}
        </button>
        {isOpen && (
            <div
                className={`absolute right-0 ${direction === 'down' ? 'top-full' : 'bottom-full mb-1'} z-10 min-w-40 bg-white shadow-lg border border-slate-200 rounded text-left text-sm`}
                onClick={handleContentClick}
            >
                {children}
            </div>
        )}
    </div>
}
