import React, { useState, useEffect } from 'react'

export default function App() {
  const [songs, setSongs] = useState([])
  const [playlist, setPlaylist] = useState([])
  const [searchTerm, setSearchTerm] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const saved = localStorage.getItem('musiclist_playlist_v2')
    if (saved) {
      try { setPlaylist(JSON.parse(saved)) } catch {}
    }
    const params = new URLSearchParams(window.location.search)
    const listParam = params.get('list')
    if (listParam) {
      const ids = listParam.split(',').filter(Boolean)
      if (ids.length) fetchSongsByIds(ids)
    }
  }, [])

  useEffect(() => {
    localStorage.setItem('musiclist_playlist_v2', JSON.stringify(playlist))
  }, [playlist])

  const fetchSongsByIds = async (ids) => {
    setLoading(true)
    const fetched = []
    for (const id of ids) {
      try {
        const res = await fetch(`https://itunes.apple.com/lookup?id=${id}`)
        const json = await res.json()
        if (json.results && json.results.length) fetched.push(json.results[0])
      } catch (e) {}
    }
    setPlaylist(fetched)
    setLoading(false)
  }

  // search with paging to get more results
  const searchSongs = async (term) => {
    if (!term) return
    setLoading(true)
    let all = []
    const limit = 50
    const pages = 4
    for (let i=0;i<pages;i++){
      try {
        const offset = i*limit
        const res = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(term)}&entity=song&limit=${limit}&offset=${offset}`)
        const json = await res.json()
        if (json.results && json.results.length) {
          all = all.concat(json.results)
          if (json.results.length < limit) break
        } else break
      } catch (e) { break }
    }
    setSongs(all)
    setLoading(false)
  }

  const addToPlaylist = (song) => {
    if (!playlist.find(s => s.trackId === song.trackId)) {
      setPlaylist(p => [...p, song])
    }
  }

  const removeFromPlaylist = (id) => {
    setPlaylist(p => p.filter(s => s.trackId !== id))
  }

  const move = (index, dir) => {
    setPlaylist(p => {
      const copy = [...p]
      const to = index + dir
      if (to < 0 || to >= copy.length) return copy
      const [item] = copy.splice(index,1)
      copy.splice(to,0,item)
      return copy
    })
  }

  const share = () => {
    if (!playlist.length) { alert('歌单为空，无法分享。'); return }
    const ids = playlist.map(s => s.trackId).join(',')
    const url = `${window.location.origin}${window.location.pathname}?list=${ids}`
    navigator.clipboard.writeText(url).then(()=> alert('分享链接已复制到剪贴板！'))
  }

  return (
    <div className="wrap">
      <header className="topbar">
        <div className="logoWrap">
          <div className="logoCircle">🎵</div>
          <div className="title">你的专属歌单中心</div>
        </div>
      </header>

      <div className="content">
        <main className="left">
          <div className="searchRow">
            <input
              placeholder="搜索歌手或歌曲..."
              value={searchTerm}
              onChange={e=>setSearchTerm(e.target.value)}
              onKeyDown={e=>{ if (e.key==='Enter') searchSongs(searchTerm) }}
            />
            <button onClick={()=>searchSongs(searchTerm)}>搜索</button>
          </div>

          <div className="results">
            {loading && <div className="loading">加载中…</div>}
            {!loading && songs.length===0 && <div className="hint">搜索歌曲或歌手，结果显示在这里。</div>}
            <div className="listGrid">
              {songs.map(s=>(
                <div className="card" key={s.trackId}>
                  <img src={s.artworkUrl100} alt={s.trackName} />
                  <div className="meta">
                    <div className="t">{s.trackName}</div>
                    <div className="a">{s.artistName}</div>
                    <div className="actions">
                      <button className="addBtn" onClick={()=>addToPlaylist(s)}>＋ 加入歌单</button>
                      {s.previewUrl && <audio className="preview" controls src={s.previewUrl}></audio>}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </main>

        <aside className="right">
          <div className="playlistHeader">
            <h3>我的歌单</h3>
            <div className="playlistActions">
              <button onClick={share}>🔗 分享</button>
              <button onClick={()=>{ if (confirm('确认清空歌单？')) setPlaylist([]) }}>清空</button>
            </div>
          </div>

          <div className="playlistList">
            {playlist.length===0 && <div className="hint">歌单为空 — 点击“＋加入歌单”把歌曲放进来</div>}
            {playlist.map((p,i)=>(
              <div className="plItem" key={p.trackId}>
                <div className="plMeta">
                  <img src={p.artworkUrl100} alt="" />
                  <div className="plText">
                    <div className="t">{p.trackName}</div>
                    <div className="a">{p.artistName}</div>
                  </div>
                </div>
                <div className="plBtns">
                  <button onClick={()=>move(i,-1)}>↑</button>
                  <button onClick={()=>move(i,1)}>↓</button>
                  <button onClick={()=>removeFromPlaylist(p.trackId)}>🗑️</button>
                </div>
              </div>
            ))}
          </div>
        </aside>
      </div>
    </div>
  )
}
