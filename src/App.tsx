import './App.css'
import WindowLayer from './components/WindowLayer'
import AddButton from './components/AddButton'
import LockButton from './components/LockButton'
import LockOverlay from './components/LockOverlay'
import { useWindowStack } from './hooks/useWindowStack'
import { useWindowStorage } from './hooks/useWindowStorage'
import { useLockState } from './hooks/useLockState'
import { WINDOW_TYPES } from './windowTypes'

function App() {
    const { getNextZIndex, registerZIndex } = useWindowStack()
    const groups = useWindowStorage(WINDOW_TYPES, getNextZIndex, registerZIndex)
    const { locked, lock, unlock } = useLockState()

    return (
        <>
            {groups.map(group => (
                <WindowLayer key={group.def.key} items={group.items}>
                    {item => group.def.render(item, group)}
                </WindowLayer>
            ))}
            {locked ? (
                <LockOverlay onUnlock={unlock} />
            ) : (
                <>
                    <AddButton items={groups.map(group => ({ label: group.def.label, onClick: group.addItem }))} />
                    <LockButton onClick={lock} />
                </>
            )}
        </>
    )
}

export default App
