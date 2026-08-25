import { useEffect, useState } from "react"
import { v4 as uuidv4 } from "uuid"
import DraggableResizableBox, { type FullscreenMode, type Rect } from "../DraggableResizableBox"
import DropdownMenu from "../DropdownMenu"
import { togglePinPatch, type WindowTypeDef } from "../../hooks/useWindowStorage"

export type ClockShape = 'digital' | 'analog'

export const CLOCK_FONTS = [
    { key: 'mono', label: 'モノスペース', value: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace', charWidthRatio: 0.6 },
    { key: 'sans', label: 'ゴシック', value: 'system-ui, "Segoe UI", Roboto, "Hiragino Kaku Gothic ProN", sans-serif', charWidthRatio: 0.55 },
    { key: 'serif', label: '明朝', value: 'Georgia, "Hiragino Mincho ProN", serif', charWidthRatio: 0.55 },
    { key: 'rounded', label: '丸ゴシック', value: '"Hiragino Maru Gothic ProN", "BIZ UDGothic", "Yu Gothic", sans-serif', charWidthRatio: 0.55 },
] as const

export type ClockFontKey = typeof CLOCK_FONTS[number]['key']

const CLOCK_COLOR_PRESETS = [
    '#ffffff', '#000000', '#ef4444', '#f97316', '#eab308',
    '#22c55e', '#3b82f6', '#8b5cf6', '#ec4899', '#94a3b8',
]

export interface ClockItem {
    uuid: string
    x: number
    y: number
    width: number
    height: number
    zIndex: number
    shape: ClockShape
    color: string
    dropShadow: boolean
    format: string
    font: ClockFontKey
    pinned?: boolean
    fullscreenMode?: FullscreenMode
}

type ClockSettings = Pick<ClockItem, 'shape' | 'color' | 'dropShadow' | 'format' | 'font'>

interface Prop {
    clock: ClockItem
    onPositionChange: (uuid: string, x: number, y: number) => void
    onResize: (uuid: string, rect: Rect) => void
    onDelete: (uuid: string) => void
    onBringToFront: (uuid: string) => void
    onSettingsChange: (uuid: string, patch: Partial<ClockSettings>) => void
    onTogglePin: (uuid: string) => void
    onFullscreenModeChange: (uuid: string, mode: FullscreenMode) => void
}

const HEADER_HEIGHT = 24

function formatWithPattern(date: Date, pattern: string): string {
    const pad = (n: number) => String(n).padStart(2, '0')
    const hours24 = date.getHours()
    const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12
    const weekdaysShort = ['日', '月', '火', '水', '木', '金', '土']
    const tokens: Record<string, string> = {
        Y: String(date.getFullYear()),
        y: String(date.getFullYear()).slice(-2),
        m: pad(date.getMonth() + 1),
        n: String(date.getMonth() + 1),
        d: pad(date.getDate()),
        j: String(date.getDate()),
        H: pad(hours24),
        G: String(hours24),
        h: pad(hours12),
        g: String(hours12),
        i: pad(date.getMinutes()),
        s: pad(date.getSeconds()),
        A: hours24 < 12 ? 'AM' : 'PM',
        a: hours24 < 12 ? 'am' : 'pm',
        D: weekdaysShort[date.getDay()],
    }
    return pattern.replace(/[YymndjHGhgisAaD]/g, token => tokens[token] ?? token)
}

function calcFontSize(text: string, width: number, height: number, charWidthRatio: number): number {
    const availableWidth = Math.max(width - 16, 10)
    const availableHeight = Math.max(height - 8, 10)

    let unitWidth = 0
    for (const ch of text) {
        const isFullWidth = /[^\x00-\xff]/.test(ch)
        unitWidth += isFullWidth ? 1 : charWidthRatio
    }
    unitWidth = Math.max(unitWidth, 0.1)

    const byWidth = availableWidth / unitWidth
    const byHeight = availableHeight * 0.75
    return Math.max(8, Math.min(byWidth, byHeight))
}

function DigitalClockFace({ now, color, format, dropShadow, fontFamily, charWidthRatio, width, height }: {
    now: Date
    color: string
    format: string
    dropShadow: boolean
    fontFamily: string
    charWidthRatio: number
    width: number
    height: number
}) {
    const text = formatWithPattern(now, format)
    const fontSize = calcFontSize(text, width, height, charWidthRatio)
    return <div
        className={`w-full h-full flex items-center justify-center select-none font-bold tabular-nums whitespace-nowrap ${dropShadow ? 'drop-shadow-lg' : ''}`}
        style={{ color, fontFamily, fontSize: `${fontSize}px` }}
    >
        {text}
    </div>
}

function AnalogClockFace({ now, color, dropShadow }: { now: Date; color: string; dropShadow: boolean }) {
    const hours = now.getHours() % 12
    const minutes = now.getMinutes()
    const seconds = now.getSeconds()

    const hourAngle = (hours + minutes / 60) * 30
    const minuteAngle = (minutes + seconds / 60) * 6
    const secondAngle = seconds * 6

    const point = (angle: number, length: number) => ({
        x: 50 + length * Math.sin(angle * Math.PI / 180),
        y: 50 - length * Math.cos(angle * Math.PI / 180),
    })
    const hourPoint = point(hourAngle, 25)
    const minutePoint = point(minuteAngle, 35)
    const secondPoint = point(secondAngle, 40)

    return <div className="w-full h-full flex items-center justify-center p-2">
        <svg viewBox="0 0 100 100" className={`w-full h-full ${dropShadow ? 'drop-shadow-lg' : ''}`}>
            <circle cx="50" cy="50" r="48" fill="none" stroke={color} strokeWidth="2" />
            {Array.from({ length: 12 }).map((_, i) => {
                const outer = point(i * 30, 46)
                const inner = point(i * 30, 42)
                return <line key={i} x1={inner.x} y1={inner.y} x2={outer.x} y2={outer.y} stroke={color} strokeWidth="1.5" />
            })}
            <line x1="50" y1="50" x2={hourPoint.x} y2={hourPoint.y} stroke={color} strokeWidth="3" strokeLinecap="round" />
            <line x1="50" y1="50" x2={minutePoint.x} y2={minutePoint.y} stroke={color} strokeWidth="2" strokeLinecap="round" />
            <line x1="50" y1="50" x2={secondPoint.x} y2={secondPoint.y} stroke="#f87171" strokeWidth="1" strokeLinecap="round" />
            <circle cx="50" cy="50" r="2" fill={color} />
        </svg>
    </div>
}

export default function ClockComponent({ clock, onPositionChange, onResize, onDelete, onBringToFront, onSettingsChange, onTogglePin, onFullscreenModeChange }: Prop) {
    const [now, setNow] = useState(() => new Date())
    const shape = clock.shape ?? 'digital'
    const color = clock.color ?? '#ffffff'
    const dropShadow = clock.dropShadow ?? true
    const format = clock.format ?? 'H:i:s'
    const fontKey = clock.font ?? 'mono'
    const fontConfig = CLOCK_FONTS.find(f => f.key === fontKey) ?? CLOCK_FONTS[0]

    useEffect(() => {
        const timer = setInterval(() => setNow(new Date()), 1000)
        return () => clearInterval(timer)
    }, [])

    const handleDeleteClick = () => {
        onDelete(clock.uuid)
    }

    const handleSettingsChange = (patch: Partial<ClockSettings>) => {
        onSettingsChange(clock.uuid, patch)
    }

    return <DraggableResizableBox
        x={clock.x}
        y={clock.y}
        width={clock.width}
        height={clock.height}
        zIndex={clock.zIndex}
        pinned={clock.pinned}
        onPositionChange={(x, y) => onPositionChange(clock.uuid, x, y)}
        onResize={(rect) => onResize(clock.uuid, rect)}
        onBringToFront={() => onBringToFront(clock.uuid)}
        onTogglePin={() => onTogglePin(clock.uuid)}
        headerClassName="bg-slate-800"
        bodyClassName="bg-slate-900"
        transparentWhenIdle
        fullscreenToggle
        fullscreenMode={clock.fullscreenMode}
        onFullscreenModeChange={mode => onFullscreenModeChange(clock.uuid, mode)}
        headerExtra={
            <DropdownMenu closeOnContentClick={false}>
                <div className="p-3 space-y-3 w-56 text-slate-800">
                    <div>
                        <div className="text-xs text-slate-500 mb-1">表示形式</div>
                        <div className="flex gap-1.5">
                            <button
                                type="button"
                                className={`flex-1 px-2 py-1 rounded border text-sm ${shape === 'digital' ? 'bg-slate-800 text-white border-slate-800' : 'border-slate-300 hover:bg-slate-100'}`}
                                onClick={() => handleSettingsChange({ shape: 'digital' })}
                            >
                                デジタル
                            </button>
                            <button
                                type="button"
                                className={`flex-1 px-2 py-1 rounded border text-sm ${shape === 'analog' ? 'bg-slate-800 text-white border-slate-800' : 'border-slate-300 hover:bg-slate-100'}`}
                                onClick={() => handleSettingsChange({ shape: 'analog' })}
                            >
                                アナログ
                            </button>
                        </div>
                    </div>

                    <div>
                        <div className="text-xs text-slate-500 mb-1">文字色</div>
                        <div className="flex flex-wrap gap-1.5 mb-2">
                            {CLOCK_COLOR_PRESETS.map(c => (
                                <button
                                    key={c}
                                    type="button"
                                    aria-label={c}
                                    className={`w-6 h-6 rounded-full ${color === c ? 'ring-2 ring-offset-1 ring-slate-500' : 'border border-slate-300'}`}
                                    style={{ backgroundColor: c }}
                                    onClick={() => handleSettingsChange({ color: c })}
                                />
                            ))}
                        </div>
                        <input
                            type="text"
                            value={color}
                            onChange={e => handleSettingsChange({ color: e.target.value })}
                            placeholder="#ffffff"
                            className="w-full px-2 py-1 text-sm font-mono border border-slate-300 rounded"
                        />
                    </div>

                    <label className="flex items-center gap-2 text-sm cursor-pointer">
                        <input
                            type="checkbox"
                            checked={dropShadow}
                            onChange={e => handleSettingsChange({ dropShadow: e.target.checked })}
                        />
                        ドロップシャドウ
                    </label>

                    {shape === 'digital' && (
                        <>
                            <div>
                                <div className="text-xs text-slate-500 mb-1">フォント</div>
                                <div className="flex flex-wrap gap-1.5">
                                    {CLOCK_FONTS.map(f => (
                                        <button
                                            key={f.key}
                                            type="button"
                                            className={`px-2 py-1 rounded border text-sm ${fontKey === f.key ? 'bg-slate-800 text-white border-slate-800' : 'border-slate-300 hover:bg-slate-100'}`}
                                            onClick={() => handleSettingsChange({ font: f.key })}
                                        >
                                            {f.label}
                                        </button>
                                    ))}
                                </div>
                            </div>
                            <div>
                                <div className="text-xs text-slate-500 mb-1">書式（例: H:i:s）</div>
                                <input
                                    type="text"
                                    value={format}
                                    onChange={e => handleSettingsChange({ format: e.target.value })}
                                    className="w-full px-2 py-1 text-sm border border-slate-300 rounded"
                                />
                            </div>
                        </>
                    )}
                </div>
                <div className="border-t border-slate-200" />
                <button
                    type="button"
                    className="w-full text-left px-3 py-1.5 hover:bg-slate-100 text-red-600"
                    onClick={handleDeleteClick}
                >
                    削除
                </button>
            </DropdownMenu>
        }
    >
        {shape === 'analog' ? (
            <AnalogClockFace now={now} color={color} dropShadow={dropShadow} />
        ) : (
            <DigitalClockFace
                now={now}
                color={color}
                format={format}
                dropShadow={dropShadow}
                fontFamily={fontConfig.value}
                charWidthRatio={fontConfig.charWidthRatio}
                width={clock.width}
                height={clock.height - HEADER_HEIGHT}
            />
        )}
    </DraggableResizableBox>
}

export const clockWindowType: WindowTypeDef<ClockItem> = {
    key: 'clock',
    label: '時計',
    storageKey: 'plash-screen-clocks',
    createItem: (zIndex, index) => {
        const offset = (index % 5) * 24
        return { uuid: uuidv4(), x: 200 + offset, y: 200 + offset, width: 280, height: 140, zIndex, shape: 'digital', color: '#ffffff', dropShadow: true, format: 'H:i:s', font: 'mono' }
    },
    render: (clock, state) => (
        <ClockComponent
            clock={clock}
            onPositionChange={state.handlePositionChange}
            onResize={state.handleResize}
            onDelete={state.handleDelete}
            onBringToFront={state.handleBringToFront}
            onSettingsChange={(uuid, patch) => state.updateItem(uuid, patch)}
            onTogglePin={uuid => state.updateItem(uuid, togglePinPatch)}
            onFullscreenModeChange={(uuid, mode) => state.updateItem(uuid, { fullscreenMode: mode })}
        />
    ),
}
