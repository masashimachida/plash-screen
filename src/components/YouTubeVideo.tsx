
interface Prop {
    videoId: string         // 動画ID
    playListId?: string     // プレイリストID
    autoplay?: '1' | '0'        // 自動再生
    mute?: '1' | '0'            // ミュート
    controls?: '1' | '0'        // コントロール表示
    loop?: '1' | '0'            // ループ
    modestbranding?: '1' | '0'  // YouTubeロゴの表示
}

export default function YouTubeVideo({
    videoId,
    playListId,
    autoplay = '1',
    mute = '1',
    controls = '1',
    loop = '0',
    modestbranding = '0'
}: Prop) {

    const query = new URLSearchParams({
        autoplay,
        mute,
        controls,
        loop,
        modestbranding,
        cc_load_policy: '0'
    })
    if (playListId) {
        query.set('listType', 'playlist')
        query.set('list', playListId)
    }
    const url = `https://www.youtube.com/embed/${videoId}?${query.toString()}`
    return <>
        <iframe
            src={url}
            className="w-full h-full"
            title="YouTube video player"
            allow="accelerometer; autoplay;"
            allowFullScreen></iframe>
    </>
}
