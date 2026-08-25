import { Fragment, type ReactElement } from "react"

interface Prop<T extends { uuid: string }> {
    items: T[]
    children: (item: T) => ReactElement
}

export default function WindowLayer<T extends { uuid: string }>({ items, children }: Prop<T>) {
    return <div className="relative">
        {items.map(item => (
            <Fragment key={item.uuid}>{children(item)}</Fragment>
        ))}
    </div>
}
