import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import AppHeader from '../components/AppHeader';
import AppFooter from '../components/AppFooter';

interface Feature {
  icon: string;
  title: string;
  desc: string;
  tag: string;
  accent: string;
}

const features: Feature[] = [
  {
    icon: 'bi-calendar2-range',
    title: 'Un año, una sala',
    desc: 'Recorre las salas de 1990 a 2009 y encuentra la década que más va contigo.',
    tag: '1990 – 2009',
    accent: 'var(--accent-cyan)',
  },
  {
    icon: 'bi-chat-dots',
    title: 'Conversaciones en vivo',
    desc: 'Habla con otras personas en salas públicas y sigue la conversación al instante.',
    tag: 'Chat en tiempo real',
    accent: 'var(--accent-pink)',
  },
  {
    icon: 'bi-chat-heart',
    title: 'Mensajes privados',
    desc: 'Continúa la conversación en privado y comparte fotos.',
    tag: 'Conversaciones 1 a 1',
    accent: 'var(--accent-purple)',
  },
  {
    icon: 'bi-people',
    title: 'Haz nuevos amigos',
    desc: 'Envía y acepta solicitudes para tener tus contactos a mano.',
    tag: 'Solicitudes y contactos',
    accent: 'var(--accent-yellow)',
  },
  {
    icon: 'bi-music-note-beamed',
    title: 'Música de cada época',
    desc: 'Algunas salas anuales tienen una selección musical inspirada en su año.',
    tag: 'Dale al play',
    accent: 'var(--accent-green)',
  },
  {
    icon: 'bi-stars',
    title: 'Salas especiales',
    desc: 'Fiestas y salas de temporada que abren en fechas y horarios determinados.',
    tag: 'Eventos temporales',
    accent: 'var(--accent-green)',
  },
];

// TODOS los años del 1990 al 2009
const allYears: number[] = [];
for (let y = 1990; y <= 2009; y++) {
  allYears.push(y);
}

export default function LandingPage(): JSX.Element {
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (isAuthenticated && user?.rol === 'admin') {
      navigate('/admin', { replace: true });
    }
  }, [isAuthenticated, user, navigate]);
  
  return (
    <div className="rs-landing">

      {/* ── Grid de fondo ── */}
      <div className="rs-grid" />

      <AppHeader />

      {/* ── Hero ── */}
      <section className="rs-hero">
        <div className="rs-hero__content">
          <span className="rs-hero__badge"><span className="rs-hero__badge-dot" /> Una comunidad con espíritu retro</span>
          <h1 className="rs-hero__title">
            <span className="glitch-text" data-text="RetroChat">RetroChat</span>
          </h1>
          <p className="rs-hero__sub">
            Salas, música y conversaciones inspiradas en el internet que nos unió.
            Elige un año y vuelve a entrar.
          </p>
          <div className="rs-hero__actions">
            <button className="rs-btn rs-btn--hero rs-btn--primary" onClick={() => navigate('/salas')}>
              <i className="bi bi-door-open" /> <span>Explorar las salas</span>
              <i className="bi bi-arrow-up-right rs-hero__action-arrow" />
            </button>
            <span className="rs-hero__hint"><i className="bi bi-calendar3" /> De 1990 a 2009</span>
          </div>
          <p className="rs-hero__notice">
            <i className="bi bi-hourglass-split" aria-hidden="true" />
            <span>La demo puede tardar unos segundos en cargar la primera vez. Es normal, el servidor está despertando. ¡Gracias por la paciencia!</span>
          </p>
        </div>
        <div className="rs-hero__visual" aria-hidden="true">
          <div className="rs-hero__orbit rs-hero__orbit--outer" />
          <div className="rs-hero__orbit rs-hero__orbit--inner" />
          <div className="rs-retro-window">
            <div className="rs-retro-window__bar">
              <span className="rs-retro-window__lights"><i /><i /><i /></span>
              <span>retrochat.exe</span>
              <i className="bi bi-three-dots" />
            </div>
            <div className="rs-retro-window__body">
              <div className="rs-retro-window__room">
                <span className="rs-retro-window__room-icon"><i className="bi bi-disc-fill" /></span>
                <span><small>SALA DESTACADA</small><strong>Los 90</strong></span>
                <span className="rs-retro-window__live"><i /> EN VIVO</span>
              </div>
              <div className="rs-retro-window__divider" />
              <div className="rs-retro-window__message">
                <span className="rs-retro-window__avatar rs-retro-window__avatar--pink">M</span>
                <span><strong>Marina</strong><small>¿Alguien más echaba de menos esto?</small></span>
                <small className="rs-retro-window__time">ahora</small>
              </div>
              <div className="rs-retro-window__message">
                <span className="rs-retro-window__avatar rs-retro-window__avatar--cyan">J</span>
                <span><strong>javi_94</strong><small>Yo ya estoy en mi época favorita ✦</small></span>
                <small className="rs-retro-window__time">ahora</small>
              </div>
              <div className="rs-retro-window__composer">
                <span>Escribe un mensaje...</span><i className="bi bi-send-fill" />
              </div>
            </div>
          </div>
          <span className="rs-hero__sticker rs-hero__sticker--top">DIAL-UP<br />FEELING</span>
          <span className="rs-hero__sticker rs-hero__sticker--bottom"><i className="bi bi-heart-fill" /> hecho para recordar</span>
        </div>
      </section>

      {/* ── Stats rápidos ── */}
      <section className="rs-stats">
        <div className="rs-stats__grid">
          <div className="rs-stat">
            <span className="rs-stat__number">20</span>
            <span className="rs-stat__label">Salas por año</span>
          </div>
          <div className="rs-stat">
            <span className="rs-stat__number">4</span>
            <span className="rs-stat__label">Salas especiales</span>
          </div>
          <div className="rs-stat">
            <span className="rs-stat__number">2</span>
            <span className="rs-stat__label">Décadas de nostalgia</span>
          </div>
        </div>
      </section>

      {/* ── Features ── */}
      <section className="rs-features" id="funciones">
        <div className="rs-features__header">
          <span className="rs-features__label">✦ Lo que puedes hacer</span>
          <h2>El internet de antes.<br /><span>Las conexiones de ahora.</span></h2>
          <p>Todo lo que necesitas para encontrar tu sitio en la conversación.</p>
        </div>
        <div className="rs-features__grid">
          {features.map((f, i) => (
            <div
              className="rs-feature-card"
              key={f.title}
              data-index={`0${i + 1}`}
              style={{ '--accent': f.accent } as React.CSSProperties}
            >
              <div className="rs-feature-card__glow" />
              <div className="rs-feature-card__icon">
                <i className={`bi ${f.icon}`} />
              </div>
              <h3>{f.title}</h3>
              <p>{f.desc}</p>
              <span className="rs-feature-card__tag">{f.tag}</span>
            </div>
          ))}
        </div>
      </section>

      {/* ── Línea de tiempo ── */}
      <section className="rs-timeline">
        <div className="rs-timeline__inner">
          <span className="rs-timeline__label">
            <i className="bi bi-clock-history" /> Línea de tiempo
          </span>
          <h2>Todos los años del 1990 al 2009</h2>
          <div className="rs-timeline__scroll-wrapper">
            <div className="rs-timeline__bar">
              {allYears.map((year) => (
                <span key={year} className="rs-timeline__year">{year}</span>
              ))}
            </div>
          </div>
          <p className="rs-timeline__desc">
            Cada año tiene su propia sala con una identidad visual única.
            Desliza para explorar toda la línea de tiempo.
          </p>
        </div>
      </section>

      {/* ── CTA final ── */}
      <section className="rs-cta">
        <div className="rs-cta__inner">
          <h2>¿Listo para el viaje?</h2>
          <p>Únete a la comunidad y revive la mejor época del internet</p>
          <button className="rs-btn rs-btn--cta rs-btn--primary" onClick={() => navigate('/registro')}>
            <i className="bi bi-person-plus" /> <span>Crear cuenta gratis</span>
          </button>
        </div>
      </section>

      <AppFooter />

    </div>
  );
}