import { Link, useParams } from 'react-router-dom';
import { facultyData } from './facultyData';
import './directory.css';

const cardColors = ['#9B9581', '#8E8A78', '#7F8469', '#6F775D', '#4C5B3E', '#768064'];

export function FacultyPage() {
  const faculty = [...facultyData].sort((a, b) => a.id - b.id);
  return (
    <main className="directory-page faculty-page">
      <div className="directory-container">
        <header className="directory-header"><h1>Faculty Members</h1></header>
        <div className="faculty-grid">
          {faculty.map((member, index) => {
            const color = cardColors[index % cardColors.length];
            const initials = member.name.split(' ').map((part) => part[0]).join('');
            return (
              <Link className="faculty-card" key={member.id} to={`/faculty/${member.id}`} style={{ background: '#BECFBB', textDecoration: 'none', color: 'inherit' }}>
                <div className="faculty-image"><div className="photo-blob" style={{ background: color }}>
                  {member.photo ? <img src={`/${member.photo}`} alt={member.name} /> : <span className="photo-initials" style={{ background: color }}>{initials}</span>}
                </div></div>
                <div className="faculty-info"><div className="faculty-name">{member.name}</div></div>
              </Link>
            );
          })}
        </div>
        <Link to="/dashboard" className="back-btn">← Back to Dashboard</Link>
      </div>
    </main>
  );
}

export function FacultyDetailPage() {
  const { id } = useParams();
  const member = facultyData.find((faculty) => faculty.id === Number(id));
  if (!member) {
    return <main className="directory-page faculty-page"><div className="not-found"><p>Faculty not found</p><Link to="/faculty">Back</Link></div></main>;
  }
  const initials = member.name.split(' ').map((part) => part[0]).join('');
  const info = ([
    ['Designation', member.designation],
    ['Department', member.department],
    ['Email', member.email],
    ['Phone', member.phone],
    ['Cabin No.', member.cabin && member.cabin !== 'Not Mentioned' ? member.cabin : undefined],
    ['Timetable', member.timetable],
  ] as [string, string | undefined][]).filter((item): item is [string, string] => Boolean(item[1]));
  const extra = ([
    ['Qualification', member.qualification],
    ['PhD Subject', member.phdSubject],
    ['College', member.college],
    ['Research Interest', member.researchInterest],
  ] as [string, string | undefined][]).filter((item): item is [string, string] => Boolean(item[1]));
  return (
    <main className="directory-page faculty-page faculty-detail-page">
      <div className="faculty-detail-container">
        <section className="detail-content">
          <div className="faculty-header">
            <div className="faculty-photo"><div className="photo-container">
              {member.photo ? <img src={`/${member.photo}`} alt={member.name} /> : <strong>{initials}</strong>}
            </div></div>
            <div className="faculty-header-info">
              <h1 className="faculty-name">{member.name}</h1>
              {info.map(([label, value]) => <div className="info-row" key={label}>
                <div className="info-label">{label}</div><div className="info-value">
                  {label === 'Email' && <a href={`mailto:${value}`}>{value}</a>}
                  {label === 'Phone' && <a href={`tel:${value?.replace(/\s/g, '') || ''}`}>{value}</a>}
                  {label === 'Timetable' && <a href={`/${value || ''}`}>View Timetable</a>}
                  {!['Email', 'Phone', 'Timetable'].includes(label) && value}
                </div>
              </div>)}
            </div>
          </div>
          {extra.length > 0 && <section className="additional-details"><h2>Additional Information</h2><div className="details-grid">
            {extra.map(([label, value]) => <div className="detail-item" key={label}><span className="info-label">{label}</span><span className="info-value">{value}</span></div>)}
          </div></section>}
        </section>
        <Link to="/faculty" className="back-btn">← Back</Link>
      </div>
    </main>
  );
}

export function StudentsPage() {
  return (
    <main className="directory-page students-page">
      <div className="students-container">
        <header className="directory-header"><h1>Class Divisions</h1></header>
        <div className="divisions-grid">
          {Array.from({ length: 7 }, (_, index) => {
            const division = index + 1;
            return <a className="division-btn" key={division} href={`/documents/Div-${division}_Students_List.pdf`}>
              <span className="div-number">{String(division).padStart(2, '0')}</span>
              <span className="div-label">Division {division}</span>
            </a>;
          })}
        </div>
        <Link to="/dashboard" className="back-btn">← Back to Dashboard</Link>
      </div>
    </main>
  );
}
