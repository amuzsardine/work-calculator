export const toMinuteText = (minutes) => `${Math.round(minutes)}분`;

export const toHourMinuteText = (minutes) => {
  const total = Math.round(Math.abs(minutes));
  const hours = Math.floor(total / 60);
  const remainMinutes = total % 60;
  return `${hours}시간 ${remainMinutes}분`;
};
