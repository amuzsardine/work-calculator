import { formatDate } from '../utils/date';
import { toMinuteText } from '../utils/time';

function WeeklySummaryTable({ weekly }) {
  return (
    <section>
      <h2>주차별 집계</h2>
      <table>
        <thead>
          <tr>
            <th>주 시작일(월)</th>
            <th>실적(분)</th>
            <th>목표(분)</th>
            <th>차이(분)</th>
          </tr>
        </thead>
        <tbody>
          {weekly.map((week) => (
            <tr key={formatDate(week.weekStart)}>
              <td>{formatDate(week.weekStart)}</td>
              <td>{toMinuteText(week.minutes)}</td>
              <td>{toMinuteText(week.targetMinutes)}</td>
              <td className={week.diffMinutes < 0 ? 'text-negative' : 'text-positive'}>{toMinuteText(week.diffMinutes)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

export default WeeklySummaryTable;
