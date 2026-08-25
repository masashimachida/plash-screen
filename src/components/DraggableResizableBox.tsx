import { useEffect, useRef, useState, type ReactNode } from "react"

const MIN_WIDTH = 100
const MIN_HEIGHT = 60
const PIN_LAYER_BASE = 1000000000
const FULLSCREEN_BOOST = 1000000
const BACKGROUND_LAYER_BASE = -1000000000
const HEADER_OFFSET_PX = 40
const HEADER_HEIGHT_PX = 24
const TOP_HOVER_THRESHOLD = HEADER_OFFSET_PX + HEADER_HEIGHT_PX
const FULLSCREEN_HEADER_OFFSET = 'top-10'

export type FullscreenMode = 'none' | 'front' | 'back'

type ResizeDirection = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw'

export interface Rect {
    x: number
    y: number
    width: number
    height: number
}

interface Prop extends Rect {
    zIndex: number
    pinned?: boolean
    onPositionChange: (x: number, y: number) => void
    onResize: (rect: Rect) => void
    onBringToFront: () => void
    onTogglePin?: () => void
    headerClassName?: string
    bodyClassName?: string
    headerExtra?: ReactNode
    fullscreenToggle?: boolean
    fullscreenMode?: FullscreenMode
    onFullscreenModeChange?: (mode: FullscreenMode) => void
    transparentWhenIdle?: boolean
    children: ReactNode
}

interface DragOrigin {
    pointerX: number
    pointerY: number
    originX: number
    originY: number
}

interface ResizeOrigin extends Rect {
    pointerX: number
    pointerY: number
    direction: ResizeDirection
}

const RESIZE_HANDLES: { direction: ResizeDirection; className: string }[] = [
    { direction: 'n', className: 'top-0 left-1.5 right-1.5 h-1.5 cursor-n-resize' },
    { direction: 's', className: 'bottom-0 left-1.5 right-1.5 h-1.5 cursor-s-resize' },
    { direction: 'w', className: 'left-0 top-1.5 bottom-1.5 w-1.5 cursor-w-resize' },
    { direction: 'e', className: 'right-0 top-1.5 bottom-1.5 w-1.5 cursor-e-resize' },
    { direction: 'nw', className: 'top-0 left-0 w-3 h-3 cursor-nw-resize' },
    { direction: 'ne', className: 'top-0 right-0 w-3 h-3 cursor-ne-resize' },
    { direction: 'sw', className: 'bottom-0 left-0 w-3 h-3 cursor-sw-resize' },
    { direction: 'se', className: 'bottom-0 right-0 w-3 h-3 cursor-se-resize' },
]

export default function DraggableResizableBox({
    x, y, width, height, zIndex,
    pinned = false,
    onPositionChange, onResize, onBringToFront, onTogglePin,
    headerClassName = 'bg-slate-200',
    bodyClassName = 'bg-slate-100',
    headerExtra,
    fullscreenToggle = false,
    fullscreenMode = 'none',
    onFullscreenModeChange,
    transparentWhenIdle = false,
    children,
}: Prop) {
    const dragOrigin = useRef<DragOrigin | null>(null)
    const resizeOrigin = useRef<ResizeOrigin | null>(null)
    const [isHoveringTop, setIsHoveringTop] = useState(false)
    const [isActive, setIsActive] = useState(!transparentWhenIdle)
    const rootRef = useRef<HTMLDivElement>(null)
    const isFullscreen = fullscreenMode !== 'none'

    useEffect(() => {
        if (!transparentWhenIdle || !isActive) return
        const handleClickOutside = (e: PointerEvent) => {
            if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
                setIsActive(false)
            }
        }
        document.addEventListener('pointerdown', handleClickOutside)
        return () => document.removeEventListener('pointerdown', handleClickOutside)
    }, [transparentWhenIdle, isActive])

    useEffect(() => {
        const handlePointerMove = (e: PointerEvent) => {
            setIsHoveringTop(e.clientY <= TOP_HOVER_THRESHOLD)
        }
        document.addEventListener('pointermove', handlePointerMove)
        return () => document.removeEventListener('pointermove', handlePointerMove)
    }, [])

    const handleActivate = () => {
        if (transparentWhenIdle) setIsActive(true)
    }

    const handleToggleFullscreen = () => {
        const next = fullscreenMode === 'none' ? 'front' : fullscreenMode === 'front' ? 'back' : 'none'
        onFullscreenModeChange?.(next)
    }

    const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
        e.preventDefault()
        onBringToFront()
        e.currentTarget.setPointerCapture(e.pointerId)
        dragOrigin.current = { pointerX: e.clientX, pointerY: e.clientY, originX: x, originY: y }
    }

    const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
        if (!dragOrigin.current) return
        const { pointerX, pointerY, originX, originY } = dragOrigin.current
        onPositionChange(originX + (e.clientX - pointerX), originY + (e.clientY - pointerY))
    }

    const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
        dragOrigin.current = null
        e.currentTarget.releasePointerCapture(e.pointerId)
    }

    const handleResizePointerDown = (direction: ResizeDirection) => (e: React.PointerEvent<HTMLDivElement>) => {
        e.stopPropagation()
        e.preventDefault()
        onBringToFront()
        e.currentTarget.setPointerCapture(e.pointerId)
        resizeOrigin.current = { pointerX: e.clientX, pointerY: e.clientY, x, y, width, height, direction }
    }

    const handleResizePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
        e.stopPropagation()
        const origin = resizeOrigin.current
        if (!origin) return
        const dx = e.clientX - origin.pointerX
        const dy = e.clientY - origin.pointerY

        let nextX = origin.x
        let nextY = origin.y
        let nextWidth = origin.width
        let nextHeight = origin.height
        if (origin.direction.includes('e')) nextWidth = Math.max(MIN_WIDTH, origin.width + dx)
        if (origin.direction.includes('s')) nextHeight = Math.max(MIN_HEIGHT, origin.height + dy)
        if (origin.direction.includes('w')) {
            nextWidth = Math.max(MIN_WIDTH, origin.width - dx)
            nextX = origin.x + (origin.width - nextWidth)
        }
        if (origin.direction.includes('n')) {
            nextHeight = Math.max(MIN_HEIGHT, origin.height - dy)
            nextY = origin.y + (origin.height - nextHeight)
        }

        onResize({ x: nextX, y: nextY, width: nextWidth, height: nextHeight })
    }

    const handleResizePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
        e.stopPropagation()
        resizeOrigin.current = null
        e.currentTarget.releasePointerCapture(e.pointerId)
    }

    const chromeVisible = fullscreenMode === 'back'
        ? isHoveringTop
        : isFullscreen || !transparentWhenIdle || isActive
    const effectiveZIndex = fullscreenMode === 'back'
        ? BACKGROUND_LAYER_BASE + zIndex
        : (pinned ? PIN_LAYER_BASE : 0) + (fullscreenMode === 'front' ? FULLSCREEN_BOOST : 0) + zIndex

    return <div
        ref={rootRef}
        className={`${chromeVisible ? `${bodyClassName} shadow-lg` : ''} text-sm flex flex-col`}
        style={isFullscreen
            ? { position: 'fixed', left: 0, top: 0, width: '100vw', height: '100vh', zIndex: effectiveZIndex }
            : { position: 'absolute', left: x, top: y, width, height, zIndex: effectiveZIndex }}
        onPointerDownCapture={handleActivate}
    >
        <div className={`h-6 shrink-0 flex items-stretch select-none ${chromeVisible ? headerClassName : ''} ${isFullscreen ? `absolute ${FULLSCREEN_HEADER_OFFSET} left-0 right-0 z-10` : ''}`}>
            {!isFullscreen && (
                <div
                    className="flex-1 cursor-grab active:cursor-grabbing touch-none"
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                />
            )}
            {isFullscreen && <div className="flex-1" />}
            {chromeVisible && onTogglePin && (
                <button
                    type="button"
                    className={`w-6 h-6 shrink-0 flex items-center justify-center leading-none ${pinned ? 'text-amber-500' : 'text-slate-600 hover:bg-slate-300'}`}
                    onClick={onTogglePin}
                    title={pinned ? '固定を解除' : '常に手前に固定'}
                >
                    <svg viewBox="0 0 24 24" fill="currentColor" width="14" height="14">
                        <path d="M16 9V4h1V2H7v2h1v5l-2 2v2h5.2v7h1.6v-7H18v-2l-2-2z" />
                    </svg>
                </button>
            )}
            {chromeVisible && fullscreenToggle && (
                <button
                    type="button"
                    className="w-6 h-6 shrink-0 flex items-center justify-center text-slate-600 hover:bg-slate-300 leading-none"
                    onClick={handleToggleFullscreen}
                    title={fullscreenMode === 'none' ? 'フルスクリーン' : fullscreenMode === 'front' ? '背面フルスクリーンへ' : 'フルスクリーン解除'}
                >
                    {fullscreenMode === 'none' ? '⛶' : fullscreenMode === 'front' ? '⤢' : '⧉'}
                </button>
            )}
            {chromeVisible && headerExtra}
        </div>
        <div className="flex-1 w-full overflow-hidden relative">
            {children}
        </div>
        {!isFullscreen && chromeVisible && RESIZE_HANDLES.map(({ direction, className }) => (
            <div
                key={direction}
                className={`absolute touch-none ${className}`}
                onPointerDown={handleResizePointerDown(direction)}
                onPointerMove={handleResizePointerMove}
                onPointerUp={handleResizePointerUp}
            />
        ))}
    </div>
}
