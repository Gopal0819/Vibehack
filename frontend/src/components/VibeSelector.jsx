import React, { useState } from 'react';
import { BookOpen, Moon, HeartHandshake, Coffee, Ghost, ArrowRight } from 'lucide-react';

const vibes = [
  { id: 'exam-stress', label: 'Exam Stress', desc: 'Last-minute panic? Vent here.', icon: BookOpen, color: '#f87171', glow: 'rgba(248,113,113,0.18)' },
  { id: 'late-night', label: 'Late Night', desc: 'Insomnia and random thoughts.', icon: Moon, color: '#a78bfa', glow: 'rgba(167,139,250,0.18)' },
  { id: 'need-advice', label: 'Need Advice', desc: 'Seek honest anonymous advice.', icon: HeartHandshake, color: '#34d399', glow: 'rgba(52,211,153,0.18)' },
  { id: 'chill', label: 'Just Chilling', desc: 'No agenda, just vibes.', icon: Coffee, color: '#fbbf24', glow: 'rgba(251,191,36,0.18)' }
];

export default function VibeSelector({ onSelectVibe }) {
  const [hovered, setHovered] = useState(null);

  return (
    <div style={{
      width: '100%', height: '100vh', display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center',
      background: 'linear-gradient(135deg, #06060f 0%, #0a0918 50%, #080812 100%)',
      fontFamily: "'Inter', sans-serif", padding: '2rem',
      position: 'relative', overflow: 'hidden',
    }}>
      {/* Ambient orbs */}
      <div style={{ position: 'absolute', top: '20%', left: '10%', width: '300px', height: '300px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(124,58,237,0.05) 0%, transparent 70%)', pointerEvents: 'none' }} />
      <div style={{ position: 'absolute', bottom: '20%', right: '10%', width: '250px', height: '250px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,51,85,0.04) 0%, transparent 70%)', pointerEvents: 'none' }} />

      <div style={{ maxWidth: '860px', width: '100%', textAlign: 'center', zIndex: 1 }}>
        {/* Brand */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.6rem', marginBottom: '2rem' }}>
          <Ghost size={22} color="#8b5cf6" />
          <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 800, fontSize: '1.1rem', color: '#f0f0ff', letterSpacing: '-0.5px' }}>Chatrix</span>
        </div>

        <h1 style={{
          fontFamily: "'Space Grotesk', sans-serif", fontWeight: 900,
          fontSize: 'clamp(2rem, 5vw, 3.2rem)', letterSpacing: '-2px',
          color: '#f8fafc', margin: '0 0 0.75rem',
        }}>Choose your vibe</h1>

        <p style={{ color: '#64748b', fontSize: '0.95rem', margin: '0 0 3rem', lineHeight: 1.6, maxWidth: '480px', marginInline: 'auto' }}>
          You'll be placed in an anonymous room with others feeling the same way. No names. No trace.
        </p>

        {/* Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '1rem' }}>
          {vibes.map((vibe) => {
            const Icon = vibe.icon;
            const isHov = hovered === vibe.id;
            return (
              <button
                key={vibe.id}
                onClick={() => onSelectVibe(vibe.id)}
                onMouseEnter={() => setHovered(vibe.id)}
                onMouseLeave={() => setHovered(null)}
                style={{
                  background: isHov ? `linear-gradient(135deg, ${vibe.glow}, rgba(255,255,255,0.02))` : 'rgba(14,14,24,0.9)',
                  border: `1px solid ${isHov ? vibe.color + '44' : 'rgba(255,255,255,0.06)'}`,
                  borderRadius: '20px', padding: '2.25rem 1.5rem',
                  cursor: 'pointer', transition: 'all 0.3s cubic-bezier(0.16,1,0.3,1)',
                  display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem',
                  textAlign: 'center', fontFamily: 'inherit',
                  transform: isHov ? 'translateY(-6px)' : 'none',
                  boxShadow: isHov ? `0 20px 40px rgba(0,0,0,0.5), 0 0 20px ${vibe.color}22` : '0 4px 16px rgba(0,0,0,0.3)',
                  backdropFilter: 'blur(20px)',
                }}
              >
                <div style={{
                  width: '52px', height: '52px', borderRadius: '14px',
                  background: isHov ? vibe.glow : 'rgba(255,255,255,0.04)',
                  border: `1px solid ${isHov ? vibe.color + '55' : 'rgba(255,255,255,0.08)'}`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  transition: 'all 0.3s',
                }}>
                  <Icon size={24} color={vibe.color} />
                </div>
                <div>
                  <div style={{ color: '#f0f0ff', fontWeight: 700, fontSize: '1rem', fontFamily: "'Space Grotesk', sans-serif", marginBottom: '0.3rem', letterSpacing: '-0.3px' }}>{vibe.label}</div>
                  <div style={{ color: '#64748b', fontSize: '0.8rem', lineHeight: 1.4 }}>{vibe.desc}</div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.78rem', color: isHov ? vibe.color : '#374151', fontWeight: 600, transition: 'color 0.2s' }}>
                  Join room <ArrowRight size={13} />
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
