import './App.css'
import WindowLayer from './components/WindowLayer'
import AddButton from './components/AddButton'
import { useWindowStack } from './hooks/useWindowStack'
import { useWindowStorage } from './hooks/useWindowStorage'
import { WINDOW_TYPES } from './windowTypes'

function App() {
    const { getNextZIndex, registerZIndex } = useWindowStack()
    const groups = useWindowStorage(WINDOW_TYPES, getNextZIndex, registerZIndex)

    return (
        <>
            {groups.map(group => (
                <WindowLayer key={group.def.key} items={group.items}>
                    {item => group.def.render(item, group)}
                </WindowLayer>
            ))}
            <AddButton items={groups.map(group => ({ label: group.def.label, onClick: group.addItem }))} />
        </>
    )
}

export default App
