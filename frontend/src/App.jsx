import { useState, useEffect } from 'react'
import { io } from 'socket.io-client'
import LandingPage from './components/LandingPage.jsx'
import VibeSelector from './components/VibeSelector.jsx'
import ChatRoom from './components/ChatRoom.jsx'

// In a real app we'd use env vars
const socket = io('http://localhost:3001', { autoConnect: true })

function App() {
  const [session, setSession] = useState(null)
  const [chillMode, setChillMode] = useState(false)
  const [hasEntered, setHasEntered] = useState(false)

  useEffect(() => {
    socket.on('session_created', (user) => {
      setSession(user)
    })

    socket.on('chill_mode', ({ duration }) => {
      setChillMode(true)
      setTimeout(() => {
        setChillMode(false)
      }, duration)
    })

    return () => {
      socket.off('session_created')
      socket.off('chill_mode')
    }
  }, [])

  const handleJoinVibe = (vibe) => {
    socket.emit('join_vibe', { vibe })
  }

  const handleLeave = () => {
    // A primitive disconnect and reconnect to clear session
    socket.disconnect()
    setSession(null)
    setTimeout(() => {
      socket.connect()
    }, 100)
  }

  return (
    <div className="app-container">
      {chillMode && (
        <div className="chill-overlay">
          <div className="breathe-circle"></div>
          <h2>Breathe...</h2>
          <p>Taking a moment to pause.</p>
        </div>
      )}
      
      {!hasEntered ? (
        <LandingPage onEnter={() => setHasEntered(true)} />
      ) : !session ? (
        <VibeSelector onSelectVibe={handleJoinVibe} />
      ) : (
        <ChatRoom socket={socket} session={session} onLeave={handleLeave} />
      )}
    </div>
  )
}

export default App
