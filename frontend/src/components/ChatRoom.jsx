import React, { useState, useEffect, useRef } from 'react';
import Message from './Message.jsx';
import { Ghost, Send, LogOut, Image as ImageIcon, Mic, Square } from 'lucide-react';

export default function ChatRoom({ socket, session, onLeave }) {
  const [messages, setMessages] = useState([]);
  const [showLeaveModal, setShowLeaveModal] = useState(false);
  const [inputVal, setInputVal] = useState('');
  const [selectedImage, setSelectedImage] = useState(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [onlineCount, setOnlineCount] = useState(1);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const recordingTimerRef = useRef(null);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    socket.on('sys_message', (msg) => {
      setMessages((prev) => [...prev, msg]);
    });

    socket.on('new_message', (msg) => {
      setMessages((prev) => [...prev, msg]);
    });

    socket.on('reaction_updated', ({ messageId, reactions }) => {
      setMessages(prev => prev.map(m => m.id === messageId ? { ...m, reactions } : m));
    });

    socket.on('room_user_count', ({ count }) => {
      setOnlineCount(count);
    });

    socket.on('message_edited', ({ messageId, newText }) => {
      setMessages(prev => prev.map(m => m.id === messageId ? { ...m, text: newText } : m));
    });

    socket.on('message_deleted', ({ messageId }) => {
      setMessages(prev => prev.filter(m => m.id !== messageId));
    });

    return () => {
      socket.off('sys_message');
      socket.off('new_message');
      socket.off('reaction_updated');
      socket.off('room_user_count');
      socket.off('message_edited');
      socket.off('message_deleted');
    };
  }, [socket]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    
    // Periodically remove expired messages from UI to prevent clutter
    const interval = setInterval(() => {
      const now = Date.now();
      setMessages((prev) => prev.filter(m => m.expiresAt > now));
    }, 5000); 

    return () => clearInterval(interval);
  }, [messages]);

  const handleSend = (e) => {
    e.preventDefault();
    if (!inputVal.trim() && !selectedImage) return;
    
    socket.emit('send_message', { text: inputVal.trim(), imageData: selectedImage });
    setInputVal('');
    setSelectedImage(null);
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        alert("Image must be smaller than 2MB");
        return;
      }
      const reader = new FileReader();
      reader.onload = (event) => setSelectedImage(event.target.result);
      reader.readAsDataURL(file);
    }
  };

  const handleStartRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioChunksRef.current = [];

      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : 'audio/mp4';

      const recorder = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach(t => t.stop());
        const blob = new Blob(audioChunksRef.current, { type: mimeType });
        setRecordingTime(0);

        if (blob.size === 0) {
          alert('Recording was empty. Please try again.');
          return;
        }
        if (blob.size > 8 * 1024 * 1024) {
          alert('Voice message too large. Please record a shorter clip.');
          return;
        }

        try {
          // Upload audio blob via HTTP — reliable, no binary-over-socket issues
          const res = await fetch('http://localhost:3001/upload-audio', {
            method: 'POST',
            headers: { 'Content-Type': mimeType, 'x-audio-mime': mimeType },
            body: blob,
          });
          if (!res.ok) throw new Error('Upload failed');
          const { audioId } = await res.json();
          // Socket only carries a tiny ID string, not binary data
          socket.emit('send_message', { text: '', audioId, audioMime: mimeType });
        } catch (err) {
          console.error('Audio upload error:', err);
          alert('Failed to send voice message. Please try again.');
        }
      };

      recorder.start(250); // collect chunks every 250ms
      setIsRecording(true);
      setRecordingTime(0);

      // Auto-stop after 60 seconds
      let secs = 0;
      recordingTimerRef.current = setInterval(() => {
        secs += 1;
        setRecordingTime(secs);
        if (secs >= 60) handleStopRecording();
      }, 1000);
    } catch (err) {
      console.error('Mic error:', err);
      alert('Could not access microphone. Please allow microphone permission in your browser.');
    }
  };

  const handleStopRecording = () => {
    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  };

  const handleEditMessage = (messageId, newText) => {
    socket.emit('edit_message', { messageId, newText });
  };

  const handleToggleReaction = (messageId, emoji) => {
    socket.emit('toggle_reaction', { messageId, emoji });
  };

  const handleDeleteMessage = (messageId) => {
    socket.emit('delete_message', { messageId });
  };

  const handleConfirmLeave = () => {
    setShowLeaveModal(false);
    onLeave();
  };

  return (
    <div style={{ display: 'flex', width: '100%', height: '100vh', fontFamily: "'Inter', sans-serif", background: '#06060f', overflow: 'hidden' }}>

      {/* ── Leave Confirmation Modal ── */}
      {showLeaveModal && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(10px)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ background: 'linear-gradient(135deg, #0e0e1e, #111128)', border: '1px solid rgba(139,92,246,0.25)', borderRadius: '20px', padding: '2.5rem', maxWidth: '360px', width: '90%', boxShadow: '0 25px 60px rgba(0,0,0,0.7)', textAlign: 'center' }}>
            <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>👻</div>
            <h3 style={{ margin: '0 0 0.5rem', color: '#f0f0ff', fontSize: '1.25rem', fontFamily: "'Space Grotesk',sans-serif", fontWeight: 800 }}>Leave Session?</h3>
            <p style={{ color: '#64748b', fontSize: '0.88rem', margin: '0 0 1.75rem', lineHeight: 1.65 }}>All messages vanish forever.<br/>Your ghost identity will dissolve.</p>
            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button onClick={() => setShowLeaveModal(false)} style={{ flex: 1, padding: '0.7rem', borderRadius: '12px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)', color: '#94a3b8', cursor: 'pointer', fontSize: '0.9rem', fontFamily: 'inherit', transition: 'all 0.2s' }}>Stay</button>
              <button onClick={handleConfirmLeave} style={{ flex: 1, padding: '0.7rem', borderRadius: '12px', background: 'linear-gradient(135deg,#dc2626,#b91c1c)', border: 'none', color: '#fff', cursor: 'pointer', fontSize: '0.9rem', fontWeight: 700, fontFamily: 'inherit', boxShadow: '0 4px 20px rgba(220,38,38,0.4)' }}>Leave</button>
            </div>
          </div>
        </div>
      )}

      {/* ── Sidebar ── */}
      <div style={{ width: '260px', flexShrink: 0, background: 'rgba(8,8,20,0.98)', borderRight: '1px solid rgba(255,255,255,0.04)', display: 'flex', flexDirection: 'column', padding: '1.5rem 1.25rem', gap: '0' }}>

        {/* Brand */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '2rem' }}>
          <Ghost size={22} color="#8b5cf6" />
          <span style={{ fontFamily: "'Space Grotesk',sans-serif", fontWeight: 800, fontSize: '1.1rem', color: '#f0f0ff', letterSpacing: '-0.5px' }}>Chatrix</span>
        </div>

        {/* Vibe Card */}
        <div style={{ background: 'linear-gradient(135deg, rgba(139,92,246,0.1), rgba(109,40,217,0.06))', border: '1px solid rgba(139,92,246,0.2)', borderRadius: '14px', padding: '1.1rem 1.25rem', marginBottom: '0.75rem' }}>
          <p style={{ fontSize: '0.65rem', color: '#4b5563', letterSpacing: '1.5px', textTransform: 'uppercase', fontWeight: 700, margin: '0 0 0.5rem' }}>Current Vibe</p>
          <p style={{ fontSize: '1.1rem', fontWeight: 700, fontFamily: "'Space Grotesk',sans-serif", color: '#f0f0ff', textTransform: 'capitalize', margin: '0 0 0.75rem', letterSpacing: '-0.3px' }}>
            {session.vibe.replace(/-/g, ' ')}
          </p>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#22c55e', boxShadow: '0 0 8px #22c55e', display: 'inline-block', flexShrink: 0 }} />
            <span style={{ fontSize: '0.78rem', color: '#94a3b8', fontWeight: 500 }}>{onlineCount} {onlineCount === 1 ? 'ghost' : 'ghosts'} online</span>
          </div>
        </div>

        {/* TTL info */}
        <div style={{ background: 'rgba(255,51,85,0.06)', border: '1px solid rgba(255,51,85,0.12)', borderRadius: '10px', padding: '0.65rem 0.9rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span style={{ fontSize: '0.85rem' }}>⏱️</span>
          <span style={{ fontSize: '0.75rem', color: '#f87171', fontWeight: 500 }}>Messages vanish in 5 min</span>
        </div>

        <div style={{ flex: 1 }} />

        {/* Identity */}
        <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '12px', padding: '0.85rem 1rem', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div style={{ width: '34px', height: '34px', borderRadius: '50%', background: 'linear-gradient(135deg, rgba(139,92,246,0.3), rgba(109,40,217,0.2))', border: '1px solid rgba(139,92,246,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <Ghost size={16} color="#a78bfa" />
          </div>
          <div>
            <p style={{ fontSize: '0.65rem', color: '#374151', letterSpacing: '1px', textTransform: 'uppercase', fontWeight: 600, margin: '0 0 0.15rem' }}>Your Identity</p>
            <p style={{ fontSize: '0.9rem', fontWeight: 700, color: '#c4b5fd', margin: 0, fontFamily: "'Space Grotesk',sans-serif" }}>{session.id}</p>
          </div>
        </div>

        <button onClick={() => setShowLeaveModal(true)} style={{ background: 'transparent', border: '1px solid rgba(255,51,85,0.2)', color: 'rgba(255,51,85,0.65)', padding: '0.7rem', borderRadius: '10px', cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.85rem', fontWeight: 600, width: '100%', transition: 'all 0.2s', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
          onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,51,85,0.08)'; e.currentTarget.style.color = '#ff3355'; e.currentTarget.style.borderColor = 'rgba(255,51,85,0.4)'; }}
          onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'rgba(255,51,85,0.65)'; e.currentTarget.style.borderColor = 'rgba(255,51,85,0.2)'; }}
        >
          <LogOut size={15} /> Leave Session
        </button>
      </div>

      {/* ── Chat Main ── */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', position: 'relative' }}>

        {/* Background grid */}
        <div style={{ position: 'absolute', inset: 0, backgroundImage: 'radial-gradient(rgba(139,92,246,0.07) 1px, transparent 1px)', backgroundSize: '28px 28px', pointerEvents: 'none', zIndex: 0 }} />
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to bottom, rgba(6,6,15,0.4) 0%, transparent 30%, transparent 70%, rgba(6,6,15,0.9) 100%)', pointerEvents: 'none', zIndex: 0 }} />

        {/* Top Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1rem 2rem', borderBottom: '1px solid rgba(255,255,255,0.04)', background: 'rgba(6,6,15,0.7)', backdropFilter: 'blur(20px)', zIndex: 2, flexShrink: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div style={{ background: 'rgba(139,92,246,0.15)', border: '1px solid rgba(139,92,246,0.25)', borderRadius: '8px', padding: '0.3rem 0.8rem', fontSize: '0.8rem', color: '#a78bfa', fontWeight: 600, textTransform: 'capitalize' }}>
              #{session.vibe.replace(/-/g, ' ')}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.78rem', color: '#4b5563' }}>
              <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#22c55e', boxShadow: '0 0 6px #22c55e', display: 'inline-block' }} />
              {onlineCount} online
            </div>
          </div>
          <div style={{ fontSize: '0.72rem', color: '#374151', letterSpacing: '0.5px' }}>Messages expire in 5 min · Anonymous</div>
        </div>

        {/* Messages area */}
        <div ref={messagesEndRef.current ? undefined : undefined} style={{ flex: 1, overflowY: 'auto', padding: '2rem 2.5rem', display: 'flex', flexDirection: 'column', gap: '1rem', zIndex: 1, scrollbarWidth: 'thin', scrollbarColor: 'rgba(255,255,255,0.06) transparent' }}>
          {messages.length === 0 && (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: '4rem 2rem', gap: '1rem' }}>
              <div style={{ fontSize: '3.5rem', opacity: 0.4, animation: 'float 3s ease-in-out infinite' }}>👻</div>
              <p style={{ color: '#374151', fontSize: '0.95rem', fontWeight: 600, margin: 0 }}>The room is quiet...</p>
              <p style={{ color: '#1f2937', fontSize: '0.82rem', margin: 0 }}>Be the first ghost to speak. Messages vanish in 5 minutes.</p>
            </div>
          )}
          {messages.map((msg) => (
            <Message
              key={msg.id}
              msg={msg}
              isMe={msg.senderId === session.id}
              session={session}
              onEdit={(newText) => handleEditMessage(msg.id, newText)}
              onDelete={() => handleDeleteMessage(msg.id)}
              onToggleReaction={(emoji) => handleToggleReaction(msg.id, emoji)}
            />
          ))}
          <div ref={messagesEndRef} />
        </div>

        {/* Input area */}
        <div style={{ padding: '1.25rem 2rem 1.75rem', zIndex: 2, background: 'linear-gradient(to top, rgba(6,6,15,1) 60%, transparent)' }}>
          {selectedImage && (
            <div style={{ position: 'relative', display: 'inline-block', marginBottom: '0.75rem', padding: '0.4rem', background: 'rgba(255,255,255,0.04)', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.08)' }}>
              <img src={selectedImage} alt="preview" style={{ maxHeight: '80px', borderRadius: '6px', display: 'block' }} />
              <button onClick={() => setSelectedImage(null)} style={{ position: 'absolute', top: '-8px', right: '-8px', background: '#dc2626', color: '#fff', border: 'none', borderRadius: '50%', width: '22px', height: '22px', cursor: 'pointer', fontWeight: 700, fontSize: '0.7rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>✕</button>
            </div>
          )}
          <form onSubmit={handleSend} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'rgba(15,15,28,0.95)', border: '1px solid rgba(139,92,246,0.15)', borderRadius: '16px', padding: '0.4rem 0.5rem 0.4rem 0.75rem', boxShadow: '0 4px 24px rgba(0,0,0,0.4)', backdropFilter: 'blur(20px)', transition: 'border-color 0.2s' }}
            onFocus={e => e.currentTarget.style.borderColor = 'rgba(139,92,246,0.35)'}
            onBlur={e => e.currentTarget.style.borderColor = 'rgba(139,92,246,0.15)'}
          >
            {/* Image button */}
            <label title="Attach image" style={{ cursor: 'pointer', width: '36px', height: '36px', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '10px', color: '#374151', transition: 'all 0.2s', flexShrink: 0 }}
              onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.06)'; e.currentTarget.style.color = '#9ca3af'; }}
              onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#374151'; }}
            >
              <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handleImageChange} onClick={e => e.target.value = null} />
              <ImageIcon size={18} />
            </label>

            {/* Mic button */}
            <button type="button" onClick={isRecording ? handleStopRecording : handleStartRecording}
              title={isRecording ? `Stop (${recordingTime}s)` : 'Voice message'}
              disabled={!!selectedImage}
              style={{ width: '36px', height: '36px', borderRadius: '10px', border: isRecording ? '1px solid rgba(255,51,85,0.5)' : 'none', background: isRecording ? 'rgba(255,51,85,0.15)' : 'transparent', color: isRecording ? '#f87171' : '#374151', cursor: selectedImage ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, transition: 'all 0.2s' }}
              onMouseEnter={e => { if (!isRecording) { e.currentTarget.style.background = 'rgba(255,255,255,0.06)'; e.currentTarget.style.color = '#9ca3af'; } }}
              onMouseLeave={e => { if (!isRecording) { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#374151'; } }}
            >
              {isRecording ? <Square size={15} /> : <Mic size={17} />}
            </button>

            <input
              type="text"
              value={isRecording ? `🎙️ Recording... ${recordingTime}s` : inputVal}
              onChange={e => { if (!isRecording) setInputVal(e.target.value); }}
              placeholder="Type your message..."
              maxLength={200}
              autoComplete="off"
              readOnly={isRecording}
              style={{ flex: 1, background: 'transparent', border: 'none', outline: 'none', color: '#f0f0ff', fontFamily: 'inherit', fontSize: '0.95rem', padding: '0.6rem 0.5rem', cursor: isRecording ? 'not-allowed' : 'text' }}
            />

            <button type="submit" disabled={(!inputVal.trim() && !selectedImage) || isRecording}
              style={{ background: 'linear-gradient(135deg, #7c3aed, #6d28d9)', color: '#fff', border: 'none', borderRadius: '12px', padding: '0.65rem 1.25rem', display: 'flex', alignItems: 'center', gap: '0.4rem', cursor: 'pointer', fontSize: '0.88rem', fontWeight: 700, transition: 'all 0.2s', boxShadow: '0 4px 14px rgba(124,58,237,0.35)', fontFamily: 'inherit', flexShrink: 0, opacity: (!inputVal.trim() && !selectedImage) || isRecording ? 0.35 : 1 }}
            >
              Send <Send size={15} />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
