import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { strFromU8, unzipSync } from 'fflate';
import { PageBackLink } from '../../shared/PageBackLink';

interface TimetableData {
  rows: string[][];
  headers: string[];
}

function parseTimetableWorkbook(buffer: ArrayBuffer): TimetableData {
  const files = unzipSync(new Uint8Array(buffer));
  const parseXml = (path: string): Document => {
    const source = files[path];
    if (!source) throw new Error(`The timetable workbook is missing ${path}.`);
    const document = new DOMParser().parseFromString(strFromU8(source), 'application/xml');
    if (document.getElementsByTagName('parsererror').length) throw new Error(`Invalid XML in ${path}.`);
    return document;
  };
  const workbook = parseXml('xl/workbook.xml');
  const relationId = workbook.getElementsByTagNameNS('*', 'sheet').item(0)
    ?.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id');
  if (!relationId) throw new Error('The timetable workbook contains no sheets.');

  const relationships = parseXml('xl/_rels/workbook.xml.rels');
  const relation = Array.from(relationships.getElementsByTagNameNS('*', 'Relationship'))
    .find((item) => item.getAttribute('Id') === relationId);
  const target = relation?.getAttribute('Target');
  if (!target) throw new Error('The first timetable sheet could not be located.');
  const sheetPath = target.startsWith('/') ? target.slice(1) : `xl/${target.replace(/^\.?\//, '')}`;
  const worksheet = parseXml(sheetPath);
  const sharedStrings = files['xl/sharedStrings.xml']
    ? Array.from(parseXml('xl/sharedStrings.xml').getElementsByTagNameNS('*', 'si'))
      .map((item) => item.textContent || '')
    : [];
  const rows = Array.from(worksheet.getElementsByTagNameNS('*', 'row')).map((row) => {
    const values: string[] = [];
    for (const cell of Array.from(row.getElementsByTagNameNS('*', 'c'))) {
      const reference = cell.getAttribute('r') || '';
      const letters = reference.match(/^[A-Z]+/)?.[0] || '';
      const column = [...letters].reduce((number, letter) => number * 26 + letter.charCodeAt(0) - 64, 0) - 1;
      const value = cell.getElementsByTagNameNS('*', 'v').item(0)?.textContent || '';
      const type = cell.getAttribute('t');
      values[column] = type === 's' ? sharedStrings[Number(value)] || '' : type === 'inlineStr'
        ? cell.getElementsByTagNameNS('*', 'is').item(0)?.textContent || ''
        : value;
    }
    return values.map((value) => value || '-');
  });
  return { headers: rows[0] || [], rows: rows.slice(1) };
}

export function TimetablePage() {
  const [searchParams] = useSearchParams();
  const division = searchParams.get('div') || '1';
  const timetable = useQuery({
    queryKey: ['timetable', division],
    queryFn: async (): Promise<TimetableData> => {
      const fileName = `/documents/Div${encodeURIComponent(division)}.xlsx`;
      const response = await fetch(fileName, { credentials: 'include' });
      if (!response.ok) throw new Error(`Failed to load file: ${fileName}`);
      return parseTimetableWorkbook(await response.arrayBuffer());
    },
  });

  return (
    <main className="timetable-page">
      <div className="page-container timetable-container">
        <PageBackLink />
        <h1 className="page-title">Division {division} Timetable</h1>
        <p className="timetable-info">Class Schedule for Division {division}</p>
        {timetable.isLoading && <p role="status">Loading timetable…</p>}
        {timetable.isError && <div className="timetable-error" role="alert"><strong>Error:</strong> {timetable.error.message}<br />Please ensure the file exists and try again.</div>}
        {timetable.data && (
          <table className="data-table">
            <thead><tr>{timetable.data.headers.map((cell, index) => <th key={index}>{String(cell || 'Time')}</th>)}</tr></thead>
            <tbody>{timetable.data.rows.map((row, rowIndex) => (
              <tr key={rowIndex}>{row.map((cell, cellIndex) => <td key={cellIndex}>{String(cell || '-')}</td>)}</tr>
            ))}</tbody>
          </table>
        )}
      </div>
    </main>
  );
}
