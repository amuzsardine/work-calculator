import { toMinuteText } from '../utils/time';

function DailyRecordsTable({ records }) {
  return (
    <section>
      <h2>일별 반영 내역</h2>
      <table>
        <thead>
          <tr>
            <th>일자</th>
            <th>근태</th>
            <th>원본 근무시간(분)</th>
            <th>최종 반영시간(분)</th>
          </tr>
        </thead>
        <tbody>
          {records.map((record) => (
            <tr key={`${record.dateText}-${record.typeText}`}>
              <td>{record.dateText}</td>
              <td>{record.typeText || '-'}</td>
              <td>{toMinuteText(record.rawMinutes)}</td>
              <td>{toMinuteText(record.creditedMinutes)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

export default DailyRecordsTable;
