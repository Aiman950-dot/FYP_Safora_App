import { useState, useEffect, useRef, useCallback } from 'react'

export interface Track {
  id: string
  title: string
  artist: string
  src: string
  duration?: number // will be set when audio loads
}

export const PLAYLIST: Track[] = [
  { id: '1', title: 'Heavy Silence', artist: 'SAFORA Dark Ambient', src: '/audio/heavy-silence.wav' },
  { id: '2', title: 'Sunrise Highway', artist: 'SAFORA Uplifting', src: '/audio/sunrise-highway.wav' },
  { id: '3', title: 'Mountain Pass', artist: 'SAFORA Epic', src: '/audio/mountain-pass.wav' },
  // Cinematic deep-space sleep drones (original, royalty-free)
  { id: '4', title: 'Endurance', artist: 'SAFORA · Deep Space', src: '/audio/endurance.wav' },
  { id: '5', title: 'Gargantua', artist: 'SAFORA · Event Horizon', src: '/audio/gargantua.wav' },
  { id: '6', title: 'Stay', artist: 'SAFORA · Cinematic', src: '/audio/stay.wav' },
  { id: '7', title: 'Cooper Station', artist: 'SAFORA · Stardrift', src: '/audio/cooper-station.wav' },
  { id: '8', title: 'No Time for Caution', artist: 'SAFORA · Docking', src: '/audio/no-time-for-caution.wav' },
]

export function useAudioPlayer() {
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [volume, setVolume] = useState(0.7)

  const track = PLAYLIST[currentIndex]

  // Initialize audio element
  useEffect(() => {
    const audio = new Audio()
    audio.preload = 'metadata'
    audioRef.current = audio

    return () => {
      audio.pause()
      audio.src = ''
    }
  }, [])

  // Load track when index changes
  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return

    const wasPlaying = playing
    audio.pause()
    audio.src = track.src
    audio.volume = volume
    audio.load()

    const onLoaded = () => setDuration(audio.duration)
    const onTimeUpdate = () => setCurrentTime(audio.currentTime)
    const onEnded = () => {
      // Auto-play next track
      setCurrentIndex(prev => (prev + 1) % PLAYLIST.length)
    }

    audio.addEventListener('loadedmetadata', onLoaded)
    audio.addEventListener('timeupdate', onTimeUpdate)
    audio.addEventListener('ended', onEnded)

    if (wasPlaying) {
      audio.play().catch(() => {})
    }

    return () => {
      audio.removeEventListener('loadedmetadata', onLoaded)
      audio.removeEventListener('timeupdate', onTimeUpdate)
      audio.removeEventListener('ended', onEnded)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentIndex])

  // Sync volume
  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = volume
  }, [volume])

  const togglePlay = useCallback(() => {
    const audio = audioRef.current
    if (!audio) return

    if (playing) {
      audio.pause()
      setPlaying(false)
    } else {
      audio.play().then(() => setPlaying(true)).catch(() => {})
    }
  }, [playing])

  const skipNext = useCallback(() => {
    setCurrentIndex(prev => (prev + 1) % PLAYLIST.length)
    setPlaying(true)
  }, [])

  const skipPrev = useCallback(() => {
    const audio = audioRef.current
    // If more than 3 seconds in, restart current track
    if (audio && audio.currentTime > 3) {
      audio.currentTime = 0
      return
    }
    setCurrentIndex(prev => (prev - 1 + PLAYLIST.length) % PLAYLIST.length)
    setPlaying(true)
  }, [])

  const seekTo = useCallback((percent: number) => {
    const audio = audioRef.current
    if (!audio || !duration) return
    audio.currentTime = (percent / 100) * duration
    setCurrentTime(audio.currentTime)
  }, [duration])

  const playTrack = useCallback((index: number) => {
    if (index === currentIndex) {
      togglePlay()
      return
    }
    setCurrentIndex(index)
    setPlaying(true)
  }, [currentIndex, togglePlay])

  const progress = duration > 0 ? (currentTime / duration) * 100 : 0

  return {
    track,
    playing,
    currentTime,
    duration,
    progress,
    volume,
    currentIndex,
    totalTracks: PLAYLIST.length,
    togglePlay,
    skipNext,
    skipPrev,
    seekTo,
    setVolume,
    playTrack,
  }
}

export function formatTime(seconds: number): string {
  if (!seconds || !isFinite(seconds)) return '0:00'
  const m = Math.floor(seconds / 60)
  const s = Math.floor(seconds % 60)
  return `${m}:${s.toString().padStart(2, '0')}`
}
