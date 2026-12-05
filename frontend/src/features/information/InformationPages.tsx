import { SiteNav } from '../../shared/SiteNav';
import { PageBackLink } from '../../shared/PageBackLink';

export function AboutPage() {
  return (
    <div className="about-react">
      <SiteNav active="about" showProfile={false} />
      <main className="about-page">
        <section className="about-card">
          <div className="text-column">
            <h1>About DPNITI</h1>
            <p className="intro">
              DPNITI is a centralized digital academic platform that provides students and faculty with seamless access to essential institutional information.
              Powered by an AI-driven chatbot, DPNITI enables users to access academic information through natural-language queries, making information retrieval faster, simpler, and more efficient.
              Our platform brings key academic resources together in one secure, accessible, and user-friendly environment, supporting a smarter and more connected campus.
            </p>
            <div className="about-sections">
              <article className="info-section">
                <h2>Our Mission</h2>
                <p>Our mission is to simplify access to academic information through intelligent technology. We aim to provide students and faculty with a reliable, centralized platform that reduces the effort required to find institutional information and enables faster, more convenient interaction with academic resources.</p>
              </article>
              <article className="info-section">
                <h2>Our Vision</h2>
                <p>Our vision is to create a smart, connected, and digitally enabled academic ecosystem where information is organized, accessible, and available when it is needed. Through the integration of artificial intelligence, structured institutional data, and modern digital technologies, DPNITI aims to support a more efficient and user-centric academic experience.</p>
              </article>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

const coordinators = [
  { name: 'Diya Gor', role: 'CSE Student', email: '23bcp278@sot.pdpu.ac.in', photo: '/images/extra/diya.jpeg', className: 'diya-photo' },
  { name: 'Prachi Makwana', role: 'CSE Student', email: '23bcp282@sot.pdpu.ac.in', photo: '/images/extra/prachi.jpeg', className: 'prachi-photo' },
  { name: 'Dr. Azriel Henry', role: 'Faculty Mentor @ CSE', email: 'Azriel.Henry@sot.pdpu.ac.in', photo: '/images/extra/azrielhenry.jpeg', className: 'azriel-photo' },
];

export function ContactPage() {
  return (
    <div className="contact-react">
      <SiteNav active="contact" showProfile={false} />
      <header className="contact-heading">
        <h1>Contact Us</h1>
        <p>meet the coordinators</p>
      </header>
      <main className="contact-grid-react">
        {coordinators.map((person) => (
          <article className="contact-card-react" key={person.email}>
            <div className="contact-image-frame">
              <img className={person.className} src={person.photo} alt={person.name} />
            </div>
            <h2>{person.name}</h2>
            <p>{person.role}</p>
            <div className="contact-details-react">
              <strong>Email</strong>
              <a href={`mailto:${person.email}`}>{person.email}</a>
            </div>
          </article>
        ))}
      </main>
      <div className="contact-back"><PageBackLink /></div>
    </div>
  );
}
