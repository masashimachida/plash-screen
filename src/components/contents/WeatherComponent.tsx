import { useEffect, useState } from "react"
import { v4 as uuidv4 } from "uuid"
import type { IconType } from "react-icons"
import {
    IoSunnyOutline, IoPartlySunnyOutline, IoCloudyOutline, IoRainyOutline, IoSnowOutline, IoThunderstormOutline,
    IoArrowUpOutline, IoArrowDownOutline, IoWaterOutline, IoThermometerOutline,
} from "react-icons/io5"
import DraggableResizableBox, { type FullscreenMode, type Rect } from "../DraggableResizableBox"
import DropdownMenu from "../DropdownMenu"
import { togglePinPatch, type WindowTypeDef } from "../../hooks/useWindowStorage"
import { COLOR_PRESETS } from "../../colorPresets"

export type WeatherDetailLevel = 'minimal' | 'normal' | 'full'

export interface WeatherItem {
    uuid: string
    x: number
    y: number
    width: number
    height: number
    zIndex: number
    pinned?: boolean
    fullscreenMode?: FullscreenMode
    cityName: string
    latitude?: number
    longitude?: number
    color: string
    dropShadow: boolean
    detailLevel: WeatherDetailLevel
}

type WeatherSettings = Pick<WeatherItem, 'cityName' | 'latitude' | 'longitude' | 'color' | 'dropShadow' | 'detailLevel'>

interface WeatherSnapshot {
    temperature: number
    humidity: number
    feelsLike: number
    weatherCode: number
    tempMax: number
    tempMin: number
}

interface Prop {
    weather: WeatherItem
    onPositionChange: (uuid: string, x: number, y: number) => void
    onResize: (uuid: string, rect: Rect) => void
    onDelete: (uuid: string) => void
    onBringToFront: (uuid: string) => void
    onSettingsChange: (uuid: string, patch: Partial<WeatherSettings>) => void
    onTogglePin: (uuid: string) => void
    onFullscreenModeChange: (uuid: string, mode: FullscreenMode) => void
}

const REFRESH_INTERVAL_MS = 10 * 60 * 1000
const HEADER_HEIGHT = 24

const DETAIL_LEVELS: { key: WeatherDetailLevel; label: string }[] = [
    { key: 'minimal', label: 'ミニマル' },
    { key: 'normal', label: 'ノーマル' },
    { key: 'full', label: 'フル' },
]

function calcMainFontSize(width: number, height: number): number {
    const availableWidth = Math.max(width - 16, 40)
    const availableHeight = Math.max(height - 16, 30)
    return Math.max(14, Math.min(availableWidth / 5, availableHeight / 2.5))
}

function weatherCodeToIcon(code: number): IconType {
    if (code === 0) return IoSunnyOutline
    if (code <= 2) return IoPartlySunnyOutline
    if (code === 3) return IoCloudyOutline
    if (code === 45 || code === 48) return IoCloudyOutline
    if (code >= 51 && code <= 67) return IoRainyOutline
    if (code >= 71 && code <= 77) return IoSnowOutline
    if (code >= 80 && code <= 82) return IoRainyOutline
    if (code >= 85 && code <= 86) return IoSnowOutline
    if (code >= 95) return IoThunderstormOutline
    return IoCloudyOutline
}

async function geocodeCity(name: string): Promise<{ latitude: number; longitude: number; label: string } | null> {
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=1&language=ja&format=json`
    const res = await fetch(url)
    if (!res.ok) return null
    const data = await res.json()
    const first = data.results?.[0]
    if (!first) return null
    return { latitude: first.latitude, longitude: first.longitude, label: first.name }
}

async function fetchWeather(latitude: number, longitude: number): Promise<WeatherSnapshot | null> {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code&daily=temperature_2m_max,temperature_2m_min&timezone=auto&models=jma_seamless`
    const res = await fetch(url)
    if (!res.ok) return null
    const data = await res.json()
    return {
        temperature: data.current.temperature_2m,
        humidity: data.current.relative_humidity_2m,
        feelsLike: data.current.apparent_temperature,
        weatherCode: data.current.weather_code,
        tempMax: data.daily.temperature_2m_max[0],
        tempMin: data.daily.temperature_2m_min[0],
    }
}

export default function WeatherComponent({ weather, onPositionChange, onResize, onDelete, onBringToFront, onSettingsChange, onTogglePin, onFullscreenModeChange }: Prop) {
    const [snapshot, setSnapshot] = useState<WeatherSnapshot | null>(null)
    const [status, setStatus] = useState<'idle' | 'loading' | 'error'>('idle')
    const [cityInput, setCityInput] = useState(weather.cityName)

    useEffect(() => {
        if (weather.latitude == null || weather.longitude == null) return

        let cancelled = false
        const load = async () => {
            setStatus('loading')
            const result = await fetchWeather(weather.latitude!, weather.longitude!)
            if (cancelled) return
            if (result) {
                setSnapshot(result)
                setStatus('idle')
            } else {
                setStatus('error')
            }
        }

        load()
        const timer = setInterval(load, REFRESH_INTERVAL_MS)
        return () => {
            cancelled = true
            clearInterval(timer)
        }
    }, [weather.latitude, weather.longitude])

    const handleDeleteClick = () => {
        onDelete(weather.uuid)
    }

    const handleSettingsChange = (patch: Partial<WeatherSettings>) => {
        onSettingsChange(weather.uuid, patch)
    }

    const mainFontSize = calcMainFontSize(weather.width, weather.height - HEADER_HEIGHT)
    const subFontSize = mainFontSize * 0.4
    const Icon = snapshot ? weatherCodeToIcon(snapshot.weatherCode) : null
    const color = weather.color ?? '#ffffff'
    const dropShadow = weather.dropShadow ?? true
    const detailLevel = weather.detailLevel ?? 'normal'
    const shadowClass = dropShadow ? 'drop-shadow-lg' : ''

    const handleCitySubmit = async (e: React.SubmitEvent<HTMLFormElement>) => {
        e.preventDefault()
        const trimmed = cityInput.trim()
        if (!trimmed) return
        setStatus('loading')
        const geo = await geocodeCity(trimmed)
        if (geo) {
            setCityInput(geo.label)
            handleSettingsChange({ cityName: geo.label, latitude: geo.latitude, longitude: geo.longitude })
        } else {
            setStatus('error')
        }
    }

    return <DraggableResizableBox
        x={weather.x}
        y={weather.y}
        width={weather.width}
        height={weather.height}
        zIndex={weather.zIndex}
        pinned={weather.pinned}
        onPositionChange={(x, y) => onPositionChange(weather.uuid, x, y)}
        onResize={(rect) => onResize(weather.uuid, rect)}
        onBringToFront={() => onBringToFront(weather.uuid)}
        onTogglePin={() => onTogglePin(weather.uuid)}
        headerClassName="bg-sky-800"
        bodyClassName="bg-sky-900 text-white"
        transparentWhenIdle
        fullscreenToggle
        fullscreenMode={weather.fullscreenMode}
        onFullscreenModeChange={mode => onFullscreenModeChange(weather.uuid, mode)}
        headerExtra={
            <DropdownMenu closeOnContentClick={false}>
                <div className="p-3 space-y-3 w-56 text-slate-800">
                    <div>
                        <div className="text-xs text-slate-500 mb-1">都市</div>
                        <form onSubmit={handleCitySubmit} className="flex gap-1.5">
                            <input
                                type="text"
                                value={cityInput}
                                onChange={e => setCityInput(e.target.value)}
                                placeholder="例: Tokyo"
                                className="flex-1 px-2 py-1 text-sm border border-slate-300 rounded"
                            />
                            <button type="submit" className="px-2 py-1 text-sm rounded bg-slate-800 text-white">
                                設定
                            </button>
                        </form>
                    </div>

                    <div>
                        <div className="text-xs text-slate-500 mb-1">文字色</div>
                        <div className="flex flex-wrap gap-1.5 mb-2">
                            {COLOR_PRESETS.map(c => (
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

                    <div>
                        <div className="text-xs text-slate-500 mb-1">表示レベル</div>
                        <div className="flex gap-1.5">
                            {DETAIL_LEVELS.map(level => (
                                <button
                                    key={level.key}
                                    type="button"
                                    className={`flex-1 px-2 py-1 rounded border text-sm ${detailLevel === level.key ? 'bg-slate-800 text-white border-slate-800' : 'border-slate-300 hover:bg-slate-100'}`}
                                    onClick={() => handleSettingsChange({ detailLevel: level.key })}
                                >
                                    {level.label}
                                </button>
                            ))}
                        </div>
                    </div>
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
        <div className="w-full h-full flex flex-col items-center justify-center gap-1 p-2 select-none overflow-hidden">
            {weather.latitude == null || weather.longitude == null ? (
                <div className="text-sm text-slate-300">ヘッダーのメニューから都市を設定</div>
            ) : status === 'error' && !snapshot ? (
                <div className="text-sm text-red-300">取得エラー</div>
            ) : snapshot ? (
                <>
                    <div className="flex items-center gap-2">
                        {Icon && <Icon size={mainFontSize} color={color} className={shadowClass} />}
                        <span className={`font-bold tabular-nums ${shadowClass}`} style={{ fontSize: mainFontSize, color }}>
                            {Math.round(snapshot.temperature)}°C
                        </span>
                    </div>
                    {(detailLevel === 'normal' || detailLevel === 'full') && (
                        <div className={`flex items-center gap-2 ${shadowClass}`} style={{ fontSize: subFontSize, color }}>
                            <span>{weather.cityName}</span>
                            <span className="flex items-center gap-0.5">
                                <IoArrowUpOutline size={subFontSize} />{Math.round(snapshot.tempMax)}°
                            </span>
                            <span className="flex items-center gap-0.5">
                                <IoArrowDownOutline size={subFontSize} />{Math.round(snapshot.tempMin)}°
                            </span>
                        </div>
                    )}
                    {detailLevel === 'full' && (
                        <div className={`flex items-center gap-2 ${shadowClass}`} style={{ fontSize: subFontSize, color }}>
                            <span className="flex items-center gap-0.5">
                                <IoWaterOutline size={subFontSize} />{Math.round(snapshot.humidity)}%
                            </span>
                            <span className="flex items-center gap-0.5">
                                <IoThermometerOutline size={subFontSize} />{Math.round(snapshot.feelsLike)}°
                            </span>
                        </div>
                    )}
                </>
            ) : (
                <div className="text-sm text-slate-300">読込中...</div>
            )}
        </div>
    </DraggableResizableBox>
}

export const weatherWindowType: WindowTypeDef<WeatherItem> = {
    key: 'weather',
    label: '天気',
    storageKey: 'plash-screen-weathers',
    createItem: (zIndex, index) => {
        const offset = (index % 5) * 24
        return {
            uuid: uuidv4(),
            x: 280 + offset,
            y: 280 + offset,
            width: 220,
            height: 160,
            zIndex,
            cityName: '',
            color: '#ffffff',
            dropShadow: true,
            detailLevel: 'normal',
        }
    },
    render: (weather, state) => (
        <WeatherComponent
            weather={weather}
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
