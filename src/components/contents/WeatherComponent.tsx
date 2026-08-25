import { useEffect, useState } from "react"
import { v4 as uuidv4 } from "uuid"
import type { IconType } from "react-icons"
import { IoSunnyOutline, IoPartlySunnyOutline, IoCloudyOutline, IoRainyOutline, IoSnowOutline, IoThunderstormOutline } from "react-icons/io5"
import DraggableResizableBox, { type FullscreenMode, type Rect } from "../DraggableResizableBox"
import DropdownMenu from "../DropdownMenu"
import { togglePinPatch, type WindowTypeDef } from "../../hooks/useWindowStorage"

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
    showIcon: boolean
    showCityName: boolean
    showMinMax: boolean
    showHumidity: boolean
    showFeelsLike: boolean
}

type WeatherSettings = Pick<WeatherItem, 'cityName' | 'latitude' | 'longitude' | 'showIcon' | 'showCityName' | 'showMinMax' | 'showHumidity' | 'showFeelsLike'>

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
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code&daily=temperature_2m_max,temperature_2m_min&timezone=auto`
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
    const Icon = snapshot ? weatherCodeToIcon(snapshot.weatherCode) : null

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

                    <label className="flex items-center gap-2 text-sm cursor-pointer">
                        <input
                            type="checkbox"
                            checked={weather.showIcon}
                            onChange={e => handleSettingsChange({ showIcon: e.target.checked })}
                        />
                        天気アイコン
                    </label>
                    <label className="flex items-center gap-2 text-sm cursor-pointer">
                        <input
                            type="checkbox"
                            checked={weather.showCityName}
                            onChange={e => handleSettingsChange({ showCityName: e.target.checked })}
                        />
                        都市名
                    </label>
                    <label className="flex items-center gap-2 text-sm cursor-pointer">
                        <input
                            type="checkbox"
                            checked={weather.showMinMax}
                            onChange={e => handleSettingsChange({ showMinMax: e.target.checked })}
                        />
                        最高/最低気温
                    </label>
                    <label className="flex items-center gap-2 text-sm cursor-pointer">
                        <input
                            type="checkbox"
                            checked={weather.showHumidity}
                            onChange={e => handleSettingsChange({ showHumidity: e.target.checked })}
                        />
                        湿度
                    </label>
                    <label className="flex items-center gap-2 text-sm cursor-pointer">
                        <input
                            type="checkbox"
                            checked={weather.showFeelsLike}
                            onChange={e => handleSettingsChange({ showFeelsLike: e.target.checked })}
                        />
                        体感温度
                    </label>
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
                    {weather.showCityName && (
                        <div className="text-slate-200" style={{ fontSize: mainFontSize * 0.4 }}>{weather.cityName}</div>
                    )}
                    <div className="flex items-center gap-2">
                        {weather.showIcon && Icon && <Icon size={mainFontSize} />}
                        <span className="font-bold tabular-nums" style={{ fontSize: mainFontSize }}>{Math.round(snapshot.temperature)}°C</span>
                    </div>
                    {weather.showMinMax && (
                        <div className="text-slate-300" style={{ fontSize: mainFontSize * 0.35 }}>
                            最高 {Math.round(snapshot.tempMax)}° / 最低 {Math.round(snapshot.tempMin)}°
                        </div>
                    )}
                    {weather.showHumidity && (
                        <div className="text-slate-300" style={{ fontSize: mainFontSize * 0.35 }}>湿度 {Math.round(snapshot.humidity)}%</div>
                    )}
                    {weather.showFeelsLike && (
                        <div className="text-slate-300" style={{ fontSize: mainFontSize * 0.35 }}>体感 {Math.round(snapshot.feelsLike)}°</div>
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
            showIcon: true,
            showCityName: true,
            showMinMax: true,
            showHumidity: false,
            showFeelsLike: false,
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
