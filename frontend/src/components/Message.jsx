import React, { useState, useEffect } from 'react';
import { Ghost, Pencil, Trash2, Check, X } from 'lucide-react';
import { formatDistanceToNow, format } from 'date-fns';

export default function Message({ msg, isMe, session, onEdit, onDelete, onToggleReaction }) {
  const [timeLeftPercentage, setTimeLeftPercentage] = useState(100);
  const [isEditing, setIsEditing] = useState(false);
  const [editVal, setEditVal] = useState(msg.text);
  const [showReactions, setShowReactions] = useState(false);
  
  const EMOJIS = ['❤️', '👍', '😂', '😮', '🔥', '👎'];
  const audioSrc = msg.audioId ? `http://localhost:3001/audio/${msg.audioId}` : null;

  const handleSaveEdit = () => {
    if (editVal.trim() && editVal.trim() !== msg.text) {
      onEdit(editVal.trim());
    }
    setIsEditing(false);
  };

  useEffect(() => {
    const TTL = 5 * 60 * 1000; // 5 mins

    const updateTimer = () => {
      const remaining = msg.expiresAt - Date.now();
      if (remaining <= 0) {
        setTimeLeftPercentage(0);
      } else {
        setTimeLeftPercentage((remaining / TTL) * 100);
      }
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [msg.expiresAt]);

  if (msg.type === 'system' || msg.type === 'system_error') {
    return (
      <div className={`message-wrapper ${msg.type === 'system_error' ? 'sys-error' : 'sys-message'}`}>
        {msg.text}
      </div>
    );
  }

  return (
    <div
      className={`message-wrapper ${isMe ? 'me' : 'other'}`}
      onMouseEnter={() => setShowReactions(true)}
      onMouseLeave={() => setShowReactions(false)}
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: isMe ? 'flex-end' : 'flex-start',
        position: 'relative',
        marginBottom: '0.5rem',
        maxWidth: '85%'
      }}
    >
      {/* ── Reaction Picker Popover ── */}
      {showReactions && (
        <div style={{
          position: 'absolute',
          top: '-32px',
          [isMe ? 'right' : 'left']: '10px',
          zIndex: 10,
          background: 'rgba(15, 15, 30, 0.9)',
          backdropFilter: 'blur(12px)',
          border: '1px solid rgba(139, 92, 246, 0.3)',
          borderRadius: '20px',
          padding: '4px 8px',
          display: 'flex',
          gap: '4px',
          boxShadow: '0 8px 16px rgba(0,0,0,0.5)',
          animation: 'fadeIn 0.2s ease-out'
        }}>
          {EMOJIS.map(e => (
            <button
              key={e}
              onClick={() => onToggleReaction(e)}
              style={{
                background: 'transparent',
                border: 'none',
                fontSize: '1.1rem',
                cursor: 'pointer',
                padding: '4px',
                borderRadius: '50%',
                transition: 'transform 0.2s',
              }}
              onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.4)'}
              onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'}
            >
              {e}
            </button>
          ))}
        </div>
      )}

      {/* ── Message Meta (Top) ── */}
      {!isMe && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.2rem', marginLeft: '0.4rem' }}>
          <div style={{ width: '18px', height: '18px', borderRadius: '50%', background: 'rgba(139, 92, 246, 0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Ghost size={10} color="#a78bfa" />
          </div>
          <span style={{ fontSize: '0.72rem', color: '#4b5563', fontWeight: 600, letterSpacing: '0.3px' }}>{msg.senderId}</span>
        </div>
      )}

      {/* ── Message Bubble ── */}
      <div style={{
        position: 'relative',
        padding: '0.85rem 1.1rem',
        borderRadius: isMe ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
        background: isMe 
          ? 'linear-gradient(135deg, rgba(124, 58, 237, 0.25) 0%, rgba(109, 40, 217, 0.15) 100%)'
          : 'rgba(22, 22, 40, 0.85)',
        border: `1px solid ${isMe ? 'rgba(139, 92, 246, 0.3)' : 'rgba(255, 255, 255, 0.06)'}`,
        boxShadow: '0 4px 12px rgba(0,0,0,0.25)',
        backdropFilter: 'blur(10px)',
        color: '#f0f0ff',
        fontSize: '0.94rem',
        lineHeight: '1.5',
        wordBreak: 'break-word',
        minWidth: '60px',
        maxWidth: '100%',
        overflow: 'hidden'
      }}>
        {msg.imageData && (
          <img 
            src={msg.imageData} 
            alt="attachment" 
            style={{ 
              maxWidth: '100%', 
              borderRadius: '10px', 
              marginBottom: msg.text || isEditing ? '0.75rem' : '0',
              display: 'block'
            }} 
          />
        )}
        
        {audioSrc && (
          <div style={{ marginBottom: msg.text ? '0.75rem' : '0', width: '220px' }}>
            <audio
              controls
              src={audioSrc}
              style={{ width: '100%', height: '36px', borderRadius: '8px' }}
            />
          </div>
        )}

        {isEditing ? (
          <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center', margin: '0.2rem 0' }}>
            <input 
              type="text" 
              value={editVal} 
              onChange={(e) => setEditVal(e.target.value)} 
              style={{ 
                background: 'rgba(0,0,0,0.2)', 
                border: '1px solid rgba(139,92,246,0.4)', 
                color: '#fff', 
                padding: '0.3rem 0.6rem', 
                fontSize: '0.9rem', 
                borderRadius: '6px', 
                outline: 'none',
                width: '100%'
              }}
              autoFocus
              onKeyDown={(e) => {
                 if (e.key === 'Enter') handleSaveEdit();
                 if (e.key === 'Escape') { setEditVal(msg.text); setIsEditing(false); }
              }}
            />
            <button onClick={handleSaveEdit} style={{ background: '#22c55e', border: 'none', borderRadius: '4px', color: '#fff', padding: '0.3rem', cursor: 'pointer' }}><Check size={14}/></button>
            <button onClick={() => { setEditVal(msg.text); setIsEditing(false); }} style={{ background: '#374151', border: 'none', borderRadius: '4px', color: '#fff', padding: '0.3rem', cursor: 'pointer' }}><X size={14}/></button>
          </div>
        ) : (
          <span style={{ whiteSpace: 'pre-wrap' }}>{msg.text}</span>
        )}

        {/* ── Reactions ── */}
        {msg.reactions && Object.keys(msg.reactions).length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginTop: '0.6rem' }}>
            {Object.entries(msg.reactions).map(([emoji, users]) => {
              const hasReacted = users.includes(session.id);
              return (
                <button 
                  key={emoji} 
                  onClick={() => onToggleReaction(emoji)}
                  style={{
                    background: hasReacted ? 'rgba(139, 92, 246, 0.25)' : 'rgba(255, 255, 255, 0.05)',
                    border: `1px solid ${hasReacted ? 'rgba(139, 92, 246, 0.4)' : 'rgba(255, 255, 255, 0.08)'}`,
                    borderRadius: '8px',
                    padding: '2px 6px',
                    fontSize: '0.75rem',
                    color: '#fff',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    transition: 'all 0.2s'
                  }}
                >
                  {emoji} <span style={{ fontWeight: 700, opacity: 0.8 }}>{users.length}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* ── TTL Progress (Bottom Bar) ── */}
        <div style={{ 
          position: 'absolute', 
          bottom: 0, left: 0, right: 0, 
          height: '2px', 
          background: 'rgba(255, 255, 255, 0.05)',
          overflow: 'hidden'
        }}>
          <div style={{ 
            height: '100%', 
            width: `${timeLeftPercentage}%`, 
            background: 'linear-gradient(90deg, #8b5cf6, #ec4899)', 
            transition: 'width 1s linear',
            boxShadow: '0 0 4px rgba(139, 92, 246, 0.6)'
          }} />
        </div>
      </div>

      {/* ── Message Footer (Time + Actions) ── */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginTop: '0.25rem', padding: '0 0.4rem' }}>
        <span style={{ fontSize: '0.65rem', color: '#374151', fontWeight: 500 }}>
          {format(msg.timestamp, 'h:mm a')}
        </span>
        {isMe && (
          <div style={{ display: 'flex', gap: '8px', opacity: showReactions ? 1 : 0.4, transition: 'opacity 0.2s' }}>
            <button 
              onClick={() => setIsEditing(true)} 
              style={{ background: 'transparent', border: 'none', color: '#4b5563', cursor: 'pointer', padding: 0 }}
              onMouseEnter={e => e.currentTarget.style.color = '#a78bfa'}
              onMouseLeave={e => e.currentTarget.style.color = '#4b5563'}
            >
              <Pencil size={12} />
            </button>
            <button 
              onClick={onDelete} 
              style={{ background: 'transparent', border: 'none', color: '#4b5563', cursor: 'pointer', padding: 0 }}
              onMouseEnter={e => e.currentTarget.style.color = '#ef4444'}
              onMouseLeave={e => e.currentTarget.style.color = '#4b5563'}
            >
              <Trash2 size={12} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
