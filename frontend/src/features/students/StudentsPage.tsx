import { PageBackLink } from '../../shared/PageBackLink';

export function StudentsPage() {
  return (
    <main className="students-page">
      <div className="page-container">
        <header className="page-title"><h1>Class Divisions</h1></header>
        <div className="division-list">
          {Array.from({ length: 7 }, (_, index) => {
            const division = index + 1;
            return (
              <a href={`/documents/Div-${division}_Students_List.pdf`} key={division}>
                <span>{String(division).padStart(2, '0')}</span><span>Division {division}</span>
              </a>
            );
          })}
        </div>
        <PageBackLink />
      </div>
    </main>
  );
}
