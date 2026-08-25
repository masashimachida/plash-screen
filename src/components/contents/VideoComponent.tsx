import { useState } from "react"
import { v4 as uuidv4 } from "uuid"
import YouTubeVideo from "../YouTubeVideo"
import DraggableResizableBox, { type FullscreenMode, type Rect } from "../DraggableResizableBox"
import DropdownMenu from "../DropdownMenu"
import { togglePinPatch, type WindowTypeDef } from "../../hooks/useWindowStorage"

export interface VideoItem {
    uuid: string
    videoId: string
    playListId?: string
    x: number
    y: number
    width: number
    height: number
    zIndex: number
    pinned?: boolean
    fullscreenMode?: FullscreenMode
}

interface Prop {
    video: VideoItem
    onPositionChange: (uuid: string, x: number, y: number) => void
    onResize: (uuid: string, rect: Rect) => void
    onDelete: (uuid: string) => void
    onBringToFront: (uuid: string) => void
    onVideoInfoChange: (uuid: string, info: { videoId: string; playListId?: string }) => void
    onTogglePin: (uuid: string) => void
    onFullscreenModeChange: (uuid: string, mode: FullscreenMode) => void
}

function extractVideoInfo(input: string): { videoId: string; playListId?: string } {
    const trimmed = input.trim()
    try {
        const url = new URL(trimmed)
        const playListId = url.searchParams.get('list') ?? undefined
        if (url.hostname.includes('youtu.be')) {
            return { videoId: url.pathname.slice(1), playListId }
        }
        const v = url.searchParams.get('v')
        if (v) return { videoId: v, playListId }
        const embedMatch = url.pathname.match(/\/embed\/([^/]+)/)
        if (embedMatch) return { videoId: embedMatch[1], playListId }
    } catch {
        // URLとして解釈できない場合は入力値をそのままIDとして扱う
    }
    return { videoId: trimmed }
}

export default function VideoComponent({ video, onPositionChange, onResize, onDelete, onBringToFront, onVideoInfoChange, onTogglePin, onFullscreenModeChange }: Prop) {
    const [urlInput, setUrlInput] = useState('')
    const [isEditingUrl, setIsEditingUrl] = useState(false)

    const handleSubmit = (e: React.SubmitEvent<HTMLFormElement>) => {
        e.preventDefault()
        const info = extractVideoInfo(urlInput)
        if (info.videoId) {
            onVideoInfoChange(video.uuid, info)
            setIsEditingUrl(false)
            setUrlInput('')
        }
    }

    const handleDeleteClick = () => {
        onDelete(video.uuid)
    }

    const handleChangeUrlClick = () => {
        setUrlInput('')
        setIsEditingUrl(true)
    }

    return <DraggableResizableBox
        x={video.x}
        y={video.y}
        width={video.width}
        height={video.height}
        zIndex={video.zIndex}
        pinned={video.pinned}
        onPositionChange={(x, y) => onPositionChange(video.uuid, x, y)}
        onResize={(rect) => onResize(video.uuid, rect)}
        onBringToFront={() => onBringToFront(video.uuid)}
        onTogglePin={() => onTogglePin(video.uuid)}
        bodyClassName="bg-black"
        fullscreenToggle
        fullscreenMode={video.fullscreenMode}
        onFullscreenModeChange={mode => onFullscreenModeChange(video.uuid, mode)}
        headerExtra={
            <DropdownMenu>
                {video.videoId && (
                    <button
                        type="button"
                        className="w-full text-left px-3 py-1.5 hover:bg-slate-100"
                        onClick={handleChangeUrlClick}
                    >
                        URLを差し替え
                    </button>
                )}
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
        {video.videoId && !isEditingUrl ? (
            <YouTubeVideo videoId={video.videoId} playListId={video.playListId} />
        ) : (
            <form onSubmit={handleSubmit} className="w-full h-full flex items-center justify-center p-3">
                <input
                    type="text"
                    className="w-full px-2 py-1 text-sm rounded border border-slate-400 bg-white text-black"
                    placeholder="YouTubeのURLを入力してEnter"
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                    autoFocus
                />
            </form>
        )}
    </DraggableResizableBox>
}

export const videoWindowType: WindowTypeDef<VideoItem> = {
    key: 'video',
    label: 'YouTube',
    storageKey: 'plash-screen-videos',
    createItem: (zIndex, index) => {
        const offset = (index % 5) * 24
        return { uuid: uuidv4(), videoId: '', x: 120 + offset, y: 120 + offset, width: 480, height: 270, zIndex }
    },
    render: (video, state) => (
        <VideoComponent
            video={video}
            onPositionChange={state.handlePositionChange}
            onResize={state.handleResize}
            onDelete={state.handleDelete}
            onBringToFront={state.handleBringToFront}
            onVideoInfoChange={(uuid, info) => state.updateItem(uuid, info)}
            onTogglePin={uuid => state.updateItem(uuid, togglePinPatch)}
            onFullscreenModeChange={(uuid, mode) => state.updateItem(uuid, { fullscreenMode: mode })}
        />
    ),
}
