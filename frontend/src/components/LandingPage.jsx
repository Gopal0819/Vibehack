import React, { useEffect, useRef } from 'react';
import { Ghost, ShieldCheck, Zap, Eye, Clock } from 'lucide-react';

export default function LandingPage({ onEnter }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const resize = () => { canvas.width = window.innerWidth; canvas.height = window.innerHeight; };
    resize();
    window.addEventListener('resize', resize);

    const stars = Array.from({ length: 140 }, () => ({
      x: Math.random() * canvas.width, y: Math.random() * canvas.height,
      r: Math.random() * 1.2 + 0.2, alpha: Math.random() * 0.5 + 0.1,
      speed: Math.random() * 0.004 + 0.001, phase: Math.random() * Math.PI * 2,
    }));

    let raf;
    const draw = (t) => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      stars.forEach(s => {
        const a = s.alpha * (0.6 + 0.4 * Math.sin(t * s.speed + s.phase));
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(200,210,255,${a})`;
        ctx.fill();
      });
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', resize); };
  }, []);

  const badges = [
    { icon: <ShieldCheck size={13} />, label: 'Zero logs' },
    { icon: <Eye size={13} />, label: 'Anonymous' },
    { icon: <Clock size={13} />, label: 'Auto-deletes' },
    { icon: <Zap size={13} />, label: 'No database' },
  ];

  return (
    <div style={{
      width: '100%', height: '100vh', display: 'flex', flexDirection: 'column',
      background: 'linear-gradient(135deg, #06060f 0%, #0a0918 50%, #080812 100%)',
      overflow: 'hidden', position: 'relative', fontFamily: "'Inter', sans-serif",
    }}>
      <canvas ref={canvasRef} style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 0 }} />

      {/* Ambient glow orbs */}
      <div style={{ position: 'absolute', top: '10%', left: '15%', width: '400px', height: '400px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(124,58,237,0.06) 0%, transparent 70%)', pointerEvents: 'none' }} />
      <div style={{ position: 'absolute', bottom: '15%', right: '10%', width: '350px', height: '350px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,51,85,0.05) 0%, transparent 70%)', pointerEvents: 'none' }} />

      {/* Header */}
      <header style={{
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        padding: '1.25rem 2.5rem', borderBottom: '1px solid rgba(255,255,255,0.04)',
        position: 'relative', zIndex: 1,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', fontWeight: 800, fontSize: '1.15rem', fontFamily: "'Space Grotesk', sans-serif", letterSpacing: '-0.5px', color: '#f0f0ff' }}>
          <Ghost size={20} color="#8b5cf6" />
          Chatrix
        </div>
        <div style={{ fontSize: '0.72rem', color: '#4b5563', letterSpacing: '1.5px', textTransform: 'uppercase', fontWeight: 600 }}>
          Private · Ephemeral · Free
        </div>
      </header>

      {/* Main */}
      <main style={{
        flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center',
        justifyContent: 'center', padding: '2rem', textAlign: 'center', position: 'relative', zIndex: 1, gap: '2rem',
      }}>
        {/* Eyebrow */}
        <div style={{
          display: 'inline-flex', alignItems: 'center', gap: '0.5rem',
          padding: '0.35rem 1rem', borderRadius: '20px',
          background: 'rgba(139,92,246,0.1)', border: '1px solid rgba(139,92,246,0.2)',
          fontSize: '0.75rem', color: '#a78bfa', fontWeight: 600, letterSpacing: '0.5px',
        }}>
          <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#22c55e', boxShadow: '0 0 6px #22c55e', display: 'inline-block' }} />
          Anonymous Chat · Live Now
        </div>

        {/* Title */}
        <h1 style={{
          fontFamily: "'Space Grotesk', sans-serif",
          fontSize: 'clamp(3.5rem, 8vw, 6rem)',
          fontWeight: 900, letterSpacing: '-4px', lineHeight: 1, margin: 0,
        }}>
          <span style={{
            background: 'linear-gradient(135deg, #8b5cf6, #6366f1)',
            WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
          }}>Chatrix</span>
        </h1>

        <p style={{ color: '#64748b', fontSize: '1rem', maxWidth: '400px', lineHeight: 1.7, margin: 0, fontWeight: 400 }}>
          Privacy-first anonymous messaging for students.<br />
          <span style={{ color: '#475569' }}>No accounts. No history. Messages vanish in 5 minutes.</span>
        </p>

        {/* CTA */}
        <button onClick={onEnter} style={{
          background: 'linear-gradient(135deg, #7c3aed 0%, #6d28d9 100%)',
          color: '#fff', border: 'none', borderRadius: '14px',
          padding: '1rem 2.75rem', fontSize: '0.95rem', fontWeight: 700,
          cursor: 'pointer', fontFamily: "'Space Grotesk', sans-serif",
          letterSpacing: '0.2px', transition: 'all 0.25s cubic-bezier(0.16,1,0.3,1)',
          boxShadow: '0 6px 30px rgba(124,58,237,0.4), 0 0 0 1px rgba(124,58,237,0.3)',
          position: 'relative', overflow: 'hidden',
        }}
          onMouseEnter={e => { e.target.style.transform = 'translateY(-2px) scale(1.02)'; e.target.style.boxShadow = '0 10px 40px rgba(124,58,237,0.55), 0 0 0 1px rgba(124,58,237,0.4)'; }}
          onMouseLeave={e => { e.target.style.transform = ''; e.target.style.boxShadow = '0 6px 30px rgba(124,58,237,0.4), 0 0 0 1px rgba(124,58,237,0.3)'; }}
        >
          Enter Anonymously →
        </button>

        {/* Trust badges */}
        <div style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap', justifyContent: 'center' }}>
          {badges.map(({ icon, label }) => (
            <div key={label} style={{
              display: 'flex', alignItems: 'center', gap: '0.4rem',
              fontSize: '0.78rem', color: '#374151', fontWeight: 500,
            }}>
              <span style={{ color: '#4b5563' }}>{icon}</span> {label}
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
