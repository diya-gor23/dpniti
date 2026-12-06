import { Link } from 'react-router-dom';
import './information.css';

function InfoNav({ active }: { active: 'about' | 'contact' }) {
  return (
    <nav className="info-navbar">
      <div className="info-nav-container">
        <Link className="info-logo" to="/dashboard"><img src="/images/extra/pdeu.png" alt="PDEU Logo" /><span>PDEU</span></Link>
        <div className="info-nav-menu">
          <Link to="/dashboard" className="info-nav-link">Home</Link>
          <Link to="/about" className={`info-nav-link${active === 'about' ? ' active' : ''}`}>About Us</Link>
          <Link to="/contact" className={`info-nav-link${active === 'contact' ? ' active' : ''}`}>Contact Us</Link>
        </div>
      </div>
    </nav>
  );
}

export function AboutPage() {
  return (
    <main className="information-page about-shell">
      <InfoNav active="about" />
      <section className="about-page">
        <article className="about-card">
          <div className="text-column">
            <h1>About DPNITI</h1>
            <p className="intro">DPNITI is a centralized digital academic platform that provides students and faculty with seamless access to essential institutional information. Powered by an AI-driven chatbot, DPNITI enables users to access academic information through natural-language queries, making information retrieval faster, simpler, and more efficient. Our platform brings key academic resources together in one secure, accessible, and user-friendly environment, supporting a smarter and more connected campus.</p>
            <div className="about-sections">
              <article className="info-section"><h2>Our Mission</h2><p>Our mission is to simplify access to academic information through intelligent technology. We aim to provide students and faculty with a reliable, centralized platform that reduces the effort required to find institutional information and enables faster, more convenient interaction with academic resources.</p></article>
              <article className="info-section"><h2>Our Vision</h2><p>Our vision is to create a smart, connected, and digitally enabled academic ecosystem where information is organized, accessible, and available when it is needed. Through the integration of artificial intelligence, structured institutional data, and modern digital technologies, DPNITI aims to support a more efficient and user-centric academic experience.</p></article>
            </div>
          </div>
        </article>
      </section>
    </main>
  );
}

const coordinators = [
  { name: 'Diya Gor', role: 'CSE Student', email: '23bcp278@sot.pdpu.ac.in', image: '/images/extra/diya.jpeg', photo: 'diya' },
  { name: 'Prachi Makwana', role: 'CSE Student', email: '23bcp282@sot.pdpu.ac.in', image: '/images/extra/prachi.jpeg', photo: 'prachi' },
  { name: 'Dr. Azriel Henry', role: 'Faculty Mentor @ CSE', email: 'Azriel.Henry@sot.pdpu.ac.in', image: '/images/extra/azrielhenry.jpeg', photo: 'azriel' },
];

export function ContactPage() {
  return (
    <main className="information-page contact-shell">
      <InfoNav active="contact" />
      <header className="contact-header"><h1>Contact Us</h1><p>meet the coordinators</p></header>
      <section className="team-grid">
        {coordinators.map((person) => <article className="team-card" key={person.email}>
          <div className={`profile-photo-frame ${person.photo}-photo-frame`}>
            <img className={`profile-photo ${person.photo}-photo`} src={person.image} alt={person.name} />
          </div>
          <h2>{person.name}</h2><p className="role">{person.role}</p>
          <div className="contact-details"><strong>Email</strong><a className="contact-link" href={`mailto:${person.email}`}>{person.email}</a></div>
        </article>)}
      </section>
      <div className="contact-back"><Link to="/dashboard" className="back-btn">Back to Dashboard</Link></div>
    </main>
  );
}
