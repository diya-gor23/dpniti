import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthProvider';
import { SiteFooter, SiteNav } from '../../shared/SiteNav';

interface SlideItem {
  image?: string;
  caption: string;
  content?: 'calendar';
}

const academicSlides: SlideItem[] = [
  { image: '/images/academic/movingacad_cal.jpg', caption: 'Academic Calendar' },
  { image: '/images/academic/movingacad_cal.jpg', caption: 'Academic Calendar' },
  { image: '/images/academic/movingacad_cal.jpeg', caption: 'Academic Calendar' },
];
const holidaySlides: SlideItem[] = Array.from({ length: 12 }, (_, month) => ({
  caption: `${new Date(2026, month, 1).toLocaleString('en', { month: 'long' })} 2026`,
  content: 'calendar',
}));
const examSlides = [
  { image: '/images/academic/ia.jpeg', caption: 'Internal Assessment (IA)' },
  { image: '/images/academic/mids.jpeg', caption: 'Mid Semester Exam' },
  { image: '/images/academic/ends.jpeg', caption: 'End Semester Exam' },
];
const timetableSlides = Array.from({ length: 7 }, (_, index) => ({
  image: `/images/timetable/Div${index + 1}.jpeg`,
  caption: `Division ${index + 1}`,
}));

function HolidayCalendar({ month }: { month: number }) {
  const firstDay = new Date(2026, month, 1).getDay();
  const daysInMonth = new Date(2026, month + 1, 0).getDate();
  const today = new Date();
  return (
    <div className="calendar-grid">
      <div className="calendar-header">{holidaySlides[month].caption.split(' ')[0].toUpperCase()}</div>
      <div className="calendar-weekdays">
        {['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'].map((day) => <div className="calendar-weekday" key={day}>{day}</div>)}
      </div>
      <div className="calendar-days">
        {Array.from({ length: firstDay }, (_, index) => <div className="calendar-day other-month" key={`empty-${index}`} />)}
        {Array.from({ length: daysInMonth }, (_, index) => {
          const day = index + 1;
          const weekday = (firstDay + index) % 7;
          const isToday = today.getFullYear() === 2026 && today.getMonth() === month && today.getDate() === day;
          return (
            <div className={`calendar-day${weekday === 0 || weekday === 6 ? ' weekend' : ''}${isToday ? ' today' : ''}`} key={day}>
              {day}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Slider({ id, items, onOpen }: { id: string; items: SlideItem[]; onOpen: (index: number) => void }) {
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);
  const [exiting, setExiting] = useState<number | null>(null);

  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(() => {
      setCurrent((index) => (index + 1) % items.length);
    }, 2000);
    return () => window.clearInterval(timer);
  }, [items.length, paused]);

  function goTo(index: number): void {
    if (index === current) return;
    setExiting(current);
    window.setTimeout(() => {
      setCurrent(index);
      setExiting(null);
    }, 300);
  }

  return (
    <>
      <div
        className="slider clickable-slider"
        id={id}
        onClick={() => onOpen(current)}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
      >
        {items.map((item, index) => (
          <div className={`slide${index === current ? ' active' : ''}${index === exiting ? ' exiting' : ''}`} key={`${item.caption}-${index}`}>
            {item.content === 'calendar' ? (
              <div className="calendar-display"><HolidayCalendar month={index} /></div>
            ) : (
              <img alt={item.caption} onError={(event) => {
                event.currentTarget.src = 'https://via.placeholder.com/400x300/6B5E7D/F1EADA?text=Academic+Calendar+Image';
              }} src={item.image} />
            )}
            <div className="slide-caption">{item.caption}</div>
          </div>
        ))}
      </div>
      <div aria-label={`${id} slides`} className="slider-dots">
        {items.map((item, index) => (
          <button
            aria-label={`Show ${item.caption}`}
            className={`dot${index === current ? ' active' : ''}`}
            key={`dot-${index}`}
            onClick={(event) => {
              event.stopPropagation();
              goTo(index);
            }}
            type="button"
          />
        ))}
      </div>
    </>
  );
}

function openExam(index: number): void {
  const files = ['/images/academic/ia.jpeg', '/documents/mids2026.pdf', '/images/academic/ends.jpeg'];
  window.location.assign(files[index]);
}

function RevealCard({ children, className }: { children: ReactNode; className: string }) {
  const [visible, setVisible] = useState(false);
  const cardRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const card = cardRef.current;
    if (!card || !('IntersectionObserver' in window)) {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setVisible(true);
        observer.unobserve(entry.target);
      }
    }, { threshold: 0.1, rootMargin: '0px 0px -100px 0px' });
    observer.observe(card);
    return () => observer.disconnect();
  }, []);

  return <article className={`${className}${visible ? ' card-visible' : ''}`} ref={cardRef}>{children}</article>;
}

export function Dashboard() {
  const { user } = useAuth();

  return (
    <main className="dashboard-page">
      <SiteNav />
      <section className="hero" id="home">
        <div className="hero-content">
          <h1 className="hero-title">Welcome to CSE Batch</h1>
          <div className="hero-decoration">
            <div className="circle circle-1" /><div className="circle circle-2" /><div className="circle circle-3" />
          </div>
        </div>
      </section>

      <section className="tabs-section">
        <div className="container">
          <div className="tabs-grid">
            <RevealCard className="tab-card">
              <div className="tab-header"><h3>Academic Calendar</h3></div>
              <div className="slider-container">
                <Slider id="slider1" items={academicSlides} onOpen={() => window.location.assign('/documents/acad_cal.pdf')} />
              </div>
            </RevealCard>
            <RevealCard className="tab-card">
              <div className="tab-header"><h3>Holidays Calendar</h3></div>
              <div className="slider-container">
                <Slider id="slider2" items={holidaySlides} onOpen={() => window.location.assign('/documents/holiday.pdf')} />
              </div>
            </RevealCard>
            <RevealCard className="tab-card">
              <div className="tab-header"><h3>Exam Timetable</h3></div>
              <div className="slider-container"><Slider id="slider3" items={examSlides} onOpen={openExam} /></div>
            </RevealCard>
            <RevealCard className="tab-card">
              <div className="tab-header"><h3>Class Timetable</h3></div>
              <div className="slider-container">
                <Slider id="slider4" items={timetableSlides} onOpen={(index) => window.location.assign(timetableSlides[index].image!)} />
              </div>
            </RevealCard>
          </div>
        </div>
      </section>

      <section className="action-section">
        <div className="container">
          <div className="action-grid">
            <RevealCard className="action-card faculty-card">
              <div aria-hidden="true" className="action-icon">
                <svg viewBox="0 0 64 64" fill="white" stroke="white">
                  <circle cx="18" cy="20" r="8" fill="white" />
                  <path d="M 8 32 Q 8 28 18 28 Q 28 28 28 32 L 28 44 L 8 44 Z" fill="white" />
                  <path d="M 28 36 L 38 28" stroke="white" strokeWidth="4" strokeLinecap="round" fill="none" />
                  <rect x="32" y="14" width="26" height="20" rx="2" ry="2" fill="none" stroke="white" strokeWidth="3" />
                  <path d="M 48 40 L 54 36 L 60 40 L 54 44 Z" fill="white" />
                  <rect x="53" y="44" width="2" height="8" fill="white" />
                  <circle cx="54" cy="53" r="2" fill="white" />
                </svg>
              </div>
              <h3>Faculty</h3>
              <p>Meet our experienced faculty members and their profiles</p>
              <Link className="action-btn" to="/faculty.html">View Faculty</Link>
            </RevealCard>
            {user?.role !== 'student' && (
              <RevealCard className="action-card students-card">
                <div aria-hidden="true" className="action-icon">
                  <svg viewBox="0 0 64 64" fill="white">
                    <path d="M 22 18 L 32 14 L 42 18 L 32 22 Z" />
                    <polygon points="42,18 44,18 44,26 42,28" />
                    <rect x="31" y="22" width="2" height="4" />
                    <circle cx="32" cy="27" r="1.5" />
                    <circle cx="32" cy="34" r="8" />
                    <path d="M 18 48 Q 18 42 32 42 Q 46 42 46 48 L 46 54 L 18 54 Z" />
                  </svg>
                </div>
                <h3>Students</h3>
                <p>Connect with fellow students and view class directory</p>
                <Link className="action-btn" to="/students.html">View Students</Link>
              </RevealCard>
            )}
          </div>
        </div>
      </section>
      <SiteFooter />
    </main>
  );
}
