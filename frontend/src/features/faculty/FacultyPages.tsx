import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router-dom';
import { DetailRow } from '../../shared/DetailRow';
import { PageBackLink } from '../../shared/PageBackLink';

interface Faculty {
  id: number;
  name: string;
  designation?: string;
  department?: string;
  email?: string;
  photo?: string;
  qualification?: string;
  phdSubject?: string;
  college?: string;
  researchInterest?: string;
  phone?: string;
  cabin?: string;
  timetable?: string;
}

async function loadFaculty(): Promise<Faculty[]> {
  const response = await fetch('/faculty-data.json', { credentials: 'include' });
  if (!response.ok) throw new Error('Unable to load faculty information.');
  return response.json() as Promise<Faculty[]>;
}

export function FacultyPage() {
  const faculty = useQuery({ queryKey: ['faculty'], queryFn: loadFaculty });
  const people = useMemo(() => [...(faculty.data ?? [])].sort((a, b) => a.id - b.id), [faculty.data]);

  return (
    <main className="faculty-page">
      <div className="page-container">
        <header className="page-title"><h1>Faculty Members</h1></header>
        {faculty.isLoading && <p role="status">Loading faculty…</p>}
        {faculty.isError && <p className="form-error" role="alert">{faculty.error.message}</p>}
        <div className="faculty-grid-react">
          {people.map((person) => (
            <Link className="faculty-card-react" key={person.id} to={`/faculty-detail.html?id=${person.id}`}>
              {person.photo
                ? <img src={`/${person.photo.replace(/^\/+/, '')}`} alt={person.name} />
                : <div className="faculty-photo-react">{person.name.split(' ').map((part) => part[0]).join('')}</div>}
              <strong>{person.name}</strong>
            </Link>
          ))}
        </div>
        <PageBackLink />
      </div>
    </main>
  );
}

export function FacultyDetailPage() {
  const [searchParams] = useSearchParams();
  const id = Number.parseInt(searchParams.get('id') || '1', 10);
  const faculty = useQuery({ queryKey: ['faculty'], queryFn: loadFaculty });
  const person = faculty.data?.find((item) => item.id === id);
  const initials = person?.name.split(' ').map((part) => part[0]).join('');

  return (
    <main className="faculty-detail-page">
      <div className="page-container">
        <section className="detail-card-react">
          {faculty.isLoading && <p role="status">Loading faculty details…</p>}
          {faculty.isError && <p className="form-error" role="alert">{faculty.error.message}</p>}
          {person ? (
            <>
              <div className="faculty-detail-top">
                {person.photo
                  ? <img className="faculty-detail-photo" src={`/${person.photo.replace(/^\/+/, '')}`} alt={person.name} />
                  : <div className="faculty-detail-photo">{initials}</div>}
                <div>
                  <h1>{person.name}</h1>
                  <DetailRow label="Designation" value={person.designation} />
                  <DetailRow label="Department" value={person.department} />
                  {person.email && <DetailRow label="Email" value={<a href={`mailto:${person.email}`}>{person.email}</a>} />}
                  {person.phone && <DetailRow label="Phone" value={<a href={`tel:${person.phone.replace(/\s/g, '')}`}>{person.phone}</a>} />}
                  {person.cabin && person.cabin !== 'Not Mentioned' && <DetailRow label="Cabin No." value={person.cabin} />}
                  {person.timetable && <DetailRow label="Timetable" value={<a href={`/${person.timetable.replace(/^\/+/, '')}`}>View Timetable</a>} />}
                </div>
              </div>
              {[person.qualification, person.phdSubject, person.college, person.researchInterest].some(Boolean) && (
                <section className="faculty-additional">
                  <h2>Additional Information</h2>
                  {person.qualification && <DetailRow label="Qualification" value={person.qualification} />}
                  {person.phdSubject && <DetailRow label="PhD Subject" value={person.phdSubject} />}
                  {person.college && <DetailRow label="College" value={person.college} />}
                  {person.researchInterest && <DetailRow label="Research Interest" value={person.researchInterest} />}
                </section>
              )}
            </>
          ) : !faculty.isLoading && !faculty.isError ? <p>Faculty not found</p> : null}
          <PageBackLink to="/faculty.html" />
        </section>
      </div>
    </main>
  );
}
