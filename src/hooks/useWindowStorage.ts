import { useEffect, useState, type ReactElement } from "react"
import type { Rect } from "../components/DraggableResizableBox"

export interface WindowLike {
    uuid: string
    x: number
    y: number
    width: number
    height: number
    zIndex: number
}

export interface WindowGroupState<T extends WindowLike> {
    items: T[]
    addItem: () => void
    handlePositionChange: (uuid: string, x: number, y: number) => void
    handleResize: (uuid: string, rect: Rect) => void
    handleDelete: (uuid: string) => void
    handleBringToFront: (uuid: string) => void
    updateItem: (uuid: string, patch: Partial<T> | ((prev: T) => Partial<T>)) => void
}

export interface WindowTypeDef<T extends WindowLike> {
    key: string
    label: string
    storageKey: string
    createItem: (zIndex: number, index: number) => T
    render: (item: T, state: WindowGroupState<T>) => ReactElement
}

export type WindowGroup<T extends WindowLike = WindowLike> = WindowGroupState<T> & { def: WindowTypeDef<T> }

export function togglePinPatch<T extends { pinned?: boolean }>(prev: T) {
    return { pinned: !prev.pinned }
}

function loadAll(defs: WindowTypeDef<WindowLike>[]): Record<string, WindowLike[]> {
    const result: Record<string, WindowLike[]> = {}
    for (const def of defs) {
        try {
            const raw = localStorage.getItem(def.storageKey)
            result[def.key] = raw ? JSON.parse(raw) as WindowLike[] : []
        } catch {
            result[def.key] = []
        }
    }
    return result
}

export function useWindowStorage(
    defs: WindowTypeDef<WindowLike>[],
    getNextZIndex: () => number,
    registerZIndex: (value: number) => void,
): WindowGroup[] {
    const [itemsByKey, setItemsByKey] = useState<Record<string, WindowLike[]>>(() => loadAll(defs))

    useEffect(() => {
        Object.values(itemsByKey).forEach(items => items.forEach(item => registerZIndex(item.zIndex)))
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    useEffect(() => {
        for (const def of defs) {
            localStorage.setItem(def.storageKey, JSON.stringify(itemsByKey[def.key] ?? []))
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [itemsByKey])

    const updateGroupItems = (key: string, updater: (prev: WindowLike[]) => WindowLike[]) => {
        setItemsByKey(prev => ({ ...prev, [key]: updater(prev[key] ?? []) }))
    }

    return defs.map((def): WindowGroup => ({
        def,
        items: itemsByKey[def.key] ?? [],
        addItem: () => {
            const items = itemsByKey[def.key] ?? []
            updateGroupItems(def.key, prev => [...prev, def.createItem(getNextZIndex(), items.length)])
        },
        handlePositionChange: (uuid, x, y) => {
            updateGroupItems(def.key, prev => prev.map(item => item.uuid === uuid ? { ...item, x, y } : item))
        },
        handleResize: (uuid, rect) => {
            updateGroupItems(def.key, prev => prev.map(item => item.uuid === uuid ? { ...item, ...rect } : item))
        },
        handleDelete: uuid => {
            updateGroupItems(def.key, prev => prev.filter(item => item.uuid !== uuid))
        },
        handleBringToFront: uuid => {
            const zIndex = getNextZIndex()
            updateGroupItems(def.key, prev => prev.map(item => item.uuid === uuid ? { ...item, zIndex } : item))
        },
        updateItem: (uuid, patch) => {
            updateGroupItems(def.key, prev => prev.map(item => {
                if (item.uuid !== uuid) return item
                const resolved = typeof patch === 'function' ? (patch as (prev: WindowLike) => Partial<WindowLike>)(item) : patch
                return { ...item, ...resolved }
            }))
        },
    }))
}
