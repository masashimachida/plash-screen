import type { WindowLike, WindowTypeDef } from "./hooks/useWindowStorage"
import { memoWindowType } from "./components/contents/MemoComponent"
import { videoWindowType } from "./components/contents/VideoComponent"
import { clockWindowType } from "./components/contents/ClockComponent"
import { weatherWindowType } from "./components/contents/WeatherComponent"

export const WINDOW_TYPES = [memoWindowType, videoWindowType, clockWindowType, weatherWindowType] as unknown as WindowTypeDef<WindowLike>[]
