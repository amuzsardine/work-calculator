import { toHourMinuteText, toMinuteText } from '../utils/time';

function StatusCard({ summary }) {
  const statusClass = summary.diffMinutes < 0 ? 'status-negative' : 'status-positive';
  const isShort = summary.diffMinutes < 0;
  const absDiff = Math.abs(summary.diffMinutes);

  return (
    <section className={`status-card ${statusClass}`}>
      <p>남은 근무일: {summary.remainingDays}일</p>
      <p>
        {isShort ? '남은(부족) 시간' : '남는 시간'}: {toMinuteText(absDiff)} ({toHourMinuteText(absDiff)})
      </p>
      {summary.remainingDays > 0 && (
        <p>
          {isShort ? '하루에 추가로 채워야 할 시간' : '하루에 일찍 퇴근 가능한 시간'}:{' '}
          {toMinuteText(summary.adjustmentPerDayMinutes)} ({toHourMinuteText(summary.adjustmentPerDayMinutes)})
        </p>
      )}
      {summary.remainingDays === 0 && (
        <p>{isShort ? '남은 근무일이 없어 부족시간이 확정되었습니다.' : '남은 근무일이 없어 초과시간이 확정되었습니다.'}</p>
      )}
    </section>
  );
}

export default StatusCard;
