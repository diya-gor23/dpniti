import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useAuth } from '../auth/AuthProvider';
import '../../../dashboard.css';
import '../../../dpniti-widget.css';
import '../../../dpniti-edit.css';

type Slide = { image?: string; caption: string; calendarMonth?: number; link?: string };

const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const calendars: Slide[] = months.map((month, index) => ({ caption: `${month} 2026`, calendarMonth: index }));
const exams: Slide[] = [
  { image: '/images/academic/ia.jpeg', caption: 'Internal Assessment (IA)' },
  { image: '/images/academic/mids.jpeg', caption: 'Mid Semester Exam', link: '/documents/mids2026.pdf' },
  { image: '/images/academic/ends.jpeg', caption: 'End Semester Exam' },
];
const divisions: Slide[] = Array.from({ length: 7 }, (_, index) => ({
  image: `/images/timetable/Div${index + 1}.jpeg`,
  caption: `Division ${index + 1}`,
}));
const academic: Slide[] = [
  { image: '/images/academic/movingacad_cal.jpg', caption: 'Academic Calendar', link: '/documents/acad_cal.pdf' },
  { image: '/images/academic/movingacad_cal.jpg', caption: 'Academic Calendar', link: '/documents/acad_cal.pdf' },
  { image: '/images/academic/movingacad_cal.jpeg', caption: 'Academic Calendar', link: '/documents/acad_cal.pdf' },
];

function AnimatedCard({ className, children }: { className: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element || !('IntersectionObserver' in window)) {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setVisible(true);
        observer.disconnect();
      }
    }, { threshold: 0.1, rootMargin: '0px 0px -100px 0px' });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return <div ref={ref} className={`${className} reveal${visible ? ' visible' : ''}`}>{children}</div>;
}

function Calendar({ month }: { month: number }) {
  const firstDay = new Date(2026, month, 1).getDay();
  const days = new Date(2026, month + 1, 0).getDate();
  const today = new Date();
  return (
    <div className="calendar-grid">
      <div className="calendar-header">{months[month].toUpperCase()}</div>
      <div className="calendar-weekdays">{['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'].map((day) => <div className="calendar-weekday" key={day}>{day}</div>)}</div>
      <div className="calendar-days">
        {Array.from({ length: firstDay }, (_, index) => <div className="calendar-day other-month" key={`empty-${index}`} />)}
        {Array.from({ length: days }, (_, index) => {
          const date = index + 1;
          const weekend = (firstDay + date - 1) % 7 === 0 || (firstDay + date - 1) % 7 === 6;
          const isToday = today.getFullYear() === 2026 && today.getMonth() === month && today.getDate() === date;
          return <div key={date} className={`calendar-day${weekend ? ' weekend' : ''}${isToday ? ' today' : ''}`}>{date}</div>;
        })}
      </div>
    </div>
  );
}

function Slider({ id, items, onClick }: { id: string; items: Slide[]; onClick: (slide: Slide) => void }) {
  const [active, setActive] = useState(0);
  const [exiting, setExiting] = useState<number | null>(null);
  const [paused, setPaused] = useState(false);
  const transitionTimer = useRef<number | null>(null);
  const current = items[active];

  const goToSlide = useCallback((index: number) => {
    if (index === active) return;
    if (transitionTimer.current !== null) window.clearTimeout(transitionTimer.current);
    setExiting(active);
    transitionTimer.current = window.setTimeout(() => {
      setActive(index);
      setExiting(null);
      transitionTimer.current = null;
    }, 300);
  }, [active]);

  useEffect(() => {
    if (paused || items.length < 2) return;
    const timer = window.setInterval(() => goToSlide((active + 1) % items.length), 2000);
    return () => window.clearInterval(timer);
  }, [active, goToSlide, items.length, paused]);

  useEffect(() => () => {
    if (transitionTimer.current !== null) window.clearTimeout(transitionTimer.current);
  }, []);

  return (
    <div className="slider-container">
      <div className="slider clickable-slider" id={id} onClick={() => onClick(current)} onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} role="button" tabIndex={0} onKeyDown={(event) => event.key === 'Enter' && onClick(current)}>
        {items.map((slide, index) => (
          <div className={`slide${index === active ? ' active' : ''}${index === exiting ? ' exiting' : ''}`} key={slide.caption + index}>
            {slide.calendarMonth !== undefined
              ? <Calendar month={slide.calendarMonth} />
              : <img src={slide.image} alt={slide.caption} />}
            <div className="slide-caption">{slide.caption}</div>
          </div>
        ))}
      </div>
      <div className="slider-dots">
        {items.map((slide, index) => (
          <button key={slide.caption + index} type="button" className={`dot${index === active ? ' active' : ''}`} aria-label={`Show ${slide.caption}`} onClick={(event) => { event.stopPropagation(); goToSlide(index); }} />
        ))}
      </div>
    </div>
  );
}

function openSlide(slide: Slide, fallback: string) {
  const url = slide.link || slide.image || fallback;
  if (url) window.location.assign(url);
}

export function DashboardPage() {
  const { user } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const cards = useMemo(() => [
    { title: 'Academic Calendar', items: academic, action: (slide: Slide) => openSlide(slide, '/documents/acad_cal.pdf') },
    { title: 'Holidays Calendar', items: calendars, action: () => window.location.assign('/documents/holiday.pdf') },
    { title: 'Exam Timetable', items: exams, action: (slide: Slide) => openSlide(slide, '/images/academic/ia.jpeg') },
    { title: 'Class Timetable', items: divisions, action: (slide: Slide) => openSlide(slide, '/images/timetable/Div1.jpeg') },
  ], []);

  useEffect(() => {
    const updateScroll = () => setScrolled(window.scrollY > 100);
    window.addEventListener('scroll', updateScroll, { passive: true });
    updateScroll();
    return () => window.removeEventListener('scroll', updateScroll);
  }, []);

  return (
    <main className="dashboard-page">
      <nav className={`navbar${scrolled ? ' scrolled' : ''}`} id="navbar">
        <div className="nav-container">
          <Link className="nav-logo" to="/dashboard"><img src="/images/extra/pdeu.png" alt="PDEU Logo" /><span className="logo-text">PDEU</span></Link>
          <div className={`nav-menu${menuOpen ? ' active' : ''}`} id="navMenu">
            <a href="#home" className="nav-link" onClick={() => setMenuOpen(false)}>Home</a>
            <Link to="/about" className="nav-link" onClick={() => setMenuOpen(false)}>About Us</Link>
            <Link to="/contact" className="nav-link" onClick={() => setMenuOpen(false)}>Contact Us</Link>
            <Link to="/profile" className="nav-link profile-btn" aria-label="Open profile page" onClick={() => setMenuOpen(false)}>
              <svg className="profile-icon" viewBox="0 0 24 24" width="24" height="24" stroke="white" strokeWidth="2" fill="none"><circle cx="12" cy="8" r="5" /><path d="M 3 20 Q 3 15 12 15 Q 21 15 21 20" /></svg>
            </Link>
          </div>
          <button className={`hamburger${menuOpen ? ' active' : ''}`} onClick={() => setMenuOpen((open) => !open)} type="button" aria-label="Toggle menu" aria-expanded={menuOpen}><span /><span /><span /></button>
        </div>
      </nav>

      <section className="hero" id="home"><div className="hero-content"><h1 className="hero-title">Welcome to CSE Batch</h1><div className="hero-decoration"><div className="circle circle-1" /><div className="circle circle-2" /><div className="circle circle-3" /></div></div></section>

      <section className="tabs-section"><div className="container"><div className="tabs-grid">
        {cards.map(({ title, items, action }, index) => <AnimatedCard className="tab-card" key={title}>
          <div className="tab-header"><h3>{title}</h3></div>
          <Slider id={`slider${index + 1}`} items={items} onClick={action} />
        </AnimatedCard>)}
      </div></div></section>

      <section className="action-section"><div className="container"><div className="action-grid">
        <AnimatedCard className="action-card faculty-card">
          <div className="action-icon" style={{ background: '#2F3B22', borderRadius: '50%', width: 100, height: 100, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg viewBox="0 0 64 64" fill="white" stroke="white" style={{ width: 70, height: 70 }} aria-hidden="true">
              <circle cx="18" cy="20" r="8" /><path d="M 8 32 Q 8 28 18 28 Q 28 28 28 32 L 28 44 L 8 44 Z" />
              <path d="M 28 36 L 38 28" strokeWidth="4" strokeLinecap="round" fill="none" />
              <rect x="32" y="14" width="26" height="20" rx="2" ry="2" fill="none" strokeWidth="3" />
              <path d="M 48 40 L 54 36 L 60 40 L 54 44 Z" /><rect x="53" y="44" width="2" height="8" /><circle cx="54" cy="53" r="2" />
            </svg>
          </div>
          <h3>Faculty</h3><p>Meet our experienced faculty members and their profiles</p><Link className="action-btn" to="/faculty">View Faculty</Link>
        </AnimatedCard>
        {user?.role !== 'student' && <AnimatedCard className="action-card students-card" data-staff-only>
          <div className="action-icon" style={{ background: '#2F3B22', borderRadius: '50%', width: 100, height: 100, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg viewBox="0 0 64 64" fill="white" aria-hidden="true">
              <path d="M 22 18 L 32 14 L 42 18 L 32 22 Z" /><polygon points="42,18 44,18 44,26 42,28" />
              <rect x="31" y="22" width="2" height="4" /><circle cx="32" cy="27" r="1.5" />
              <circle cx="32" cy="34" r="8" /><path d="M 18 48 Q 18 42 32 42 Q 46 42 46 48 L 46 54 L 18 54 Z" />
            </svg>
          </div>
          <h3>Students</h3><p>Connect with fellow students and view class directory</p><Link className="action-btn" to="/students">View Students</Link>
        </AnimatedCard>}
      </div></div></section>
      <footer className="footer"><div className="container"><div className="footer-content"><p>© 2026 PDEU. All rights reserved.</p><div className="footer-links"><Link to="/about">About</Link><Link to="/contact">Contact</Link></div></div></div></footer>
    </main>
  );
}
