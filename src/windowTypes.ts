import type { WindowLike, WindowTypeDef } from "./hooks/useWindowStorage"
import { memoWindowType } from "./components/contents/MemoComponent"
import { videoWindowType } from "./components/contents/VideoComponent"
import { clockWindowType } from "./components/contents/ClockComponent"

export const WINDOW_TYPES = [memoWindowType, videoWindowType, clockWindowType] as unknown as WindowTypeDef<WindowLike>[]
