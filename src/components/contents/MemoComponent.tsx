import { useState } from "react"
import { v4 as uuidv4 } from "uuid"
import ReactMarkdown from "react-markdown"
import remarkBreaks from "remark-breaks"
import DraggableResizableBox, { type FullscreenMode, type Rect } from "../DraggableResizableBox"
import DropdownMenu from "../DropdownMenu"
import { togglePinPatch, type WindowTypeDef } from "../../hooks/useWindowStorage"

interface Prop {
    memo: MemoType
    onPositionChange: (uuid: string, x: number, y: number) => void
    onResize: (uuid: string, rect: Rect) => void
    onTextChange: (uuid: string, text: string) => void
    onDelete: (uuid: string) => void
    onBringToFront: (uuid: string) => void
    onColorChange: (uuid: string, color: MemoColor) => void
    onTogglePin: (uuid: string) => void
    onFullscreenModeChange: (uuid: string, mode: FullscreenMode) => void
}

export interface MemoType {
    uuid: string
    text: string
    x: number
    y: number
    width: number
    height: number
    zIndex: number
    color: MemoColor
    pinned?: boolean
    fullscreenMode?: FullscreenMode
}

export const COLORS = [
    { key: 'slate', label: 'グレー', bg: 'bg-slate-100', toolbar: 'bg-slate-200' },
    { key: 'yellow', label: '黄', bg: 'bg-yellow-100', toolbar: 'bg-yellow-200' },
    { key: 'pink', label: 'ピンク', bg: 'bg-pink-100', toolbar: 'bg-pink-200' },
    { key: 'blue', label: '青', bg: 'bg-blue-100', toolbar: 'bg-blue-200' },
    { key: 'green', label: '緑', bg: 'bg-green-100', toolbar: 'bg-green-200' },
    { key: 'purple', label: '紫', bg: 'bg-purple-100', toolbar: 'bg-purple-200' },
] as const

export type MemoColor = typeof COLORS[number]['key']

export default function MemoComponent({ memo, onPositionChange, onResize, onTextChange, onDelete, onBringToFront, onColorChange, onTogglePin, onFullscreenModeChange }: Prop) {
    const [isEditing, setIsEditing] = useState(false)
    const colorConfig = COLORS.find(c => c.key === memo.color) ?? COLORS[0]

    const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        onTextChange(memo.uuid, e.target.value)
    }

    const handleBodyClick = () => {
        onBringToFront(memo.uuid)
    }

    const handleStartEditing = () => {
        setIsEditing(true)
    }

    const handleStopEditing = () => {
        setIsEditing(false)
    }

    const handleDeleteClick = () => {
        onDelete(memo.uuid)
    }

    const handleColorSelect = (color: MemoColor) => {
        onColorChange(memo.uuid, color)
    }

    return <DraggableResizableBox
        x={memo.x}
        y={memo.y}
        width={memo.width}
        height={memo.height}
        zIndex={memo.zIndex}
        pinned={memo.pinned}
        onPositionChange={(x, y) => onPositionChange(memo.uuid, x, y)}
        onResize={(rect) => onResize(memo.uuid, rect)}
        onBringToFront={() => onBringToFront(memo.uuid)}
        onTogglePin={() => onTogglePin(memo.uuid)}
        headerClassName={colorConfig.toolbar}
        bodyClassName={colorConfig.bg}
        fullscreenToggle
        fullscreenMode={memo.fullscreenMode}
        onFullscreenModeChange={mode => onFullscreenModeChange(memo.uuid, mode)}
        headerExtra={
            <DropdownMenu>
                <div className="flex gap-1.5 px-3 py-2">
                    {COLORS.map(c => (
                        <button
                            key={c.key}
                            type="button"
                            aria-label={c.label}
                            className={`w-5 h-5 rounded-full ${c.bg} ${memo.color === c.key ? 'ring-2 ring-offset-1 ring-slate-500' : 'border border-slate-300'}`}
                            onClick={() => handleColorSelect(c.key)}
                        />
                    ))}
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
        {isEditing ? (
            <textarea
                className="w-full h-full resize-none overflow-hidden border-none outline-none bg-transparent p-2 cursor-text select-text font-mono leading-[1.7142857]"
                value={memo.text}
                onChange={handleTextChange}
                onBlur={handleStopEditing}
                autoFocus
            />
        ) : (
            <div
                className="w-full h-full overflow-hidden p-2 select-text prose prose-sm max-w-none"
                onClick={handleBodyClick}
                onDoubleClick={handleStartEditing}
            >
                <ReactMarkdown remarkPlugins={[remarkBreaks]}>{memo.text}</ReactMarkdown>
            </div>
        )}
    </DraggableResizableBox>
}

export const memoWindowType: WindowTypeDef<MemoType> = {
    key: 'memo',
    label: 'メモ',
    storageKey: 'plash-screen-memos',
    createItem: (zIndex, index) => {
        const offset = (index % 5) * 24
        return { uuid: uuidv4(), text: '', x: 40 + offset, y: 40 + offset, width: 240, height: 120, zIndex, color: 'slate' }
    },
    render: (memo, state) => (
        <MemoComponent
            memo={memo}
            onPositionChange={state.handlePositionChange}
            onResize={state.handleResize}
            onTextChange={(uuid, text) => state.updateItem(uuid, { text })}
            onDelete={state.handleDelete}
            onBringToFront={state.handleBringToFront}
            onColorChange={(uuid, color) => state.updateItem(uuid, { color })}
            onTogglePin={uuid => state.updateItem(uuid, togglePinPatch)}
            onFullscreenModeChange={(uuid, mode) => state.updateItem(uuid, { fullscreenMode: mode })}
        />
    ),
}
