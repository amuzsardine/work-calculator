export const calculateSummary = (records) => {
    if (records.length === 0) {
        return {
            totalMinutes: 0,
            targetMinutes: 0,
            diffMinutes: 0,
            remainingDays: 0,
            adjustmentPerDayMinutes: 0,
        };
    }

    const totalMinutes = records.reduce((acc, record) => acc + record.creditedMinutes, 0);
    const targetMinutes = records.reduce((acc, record) => acc + (record.requiredMinutes || 0), 0);
    const diffMinutes = totalMinutes - targetMinutes;

    const closedRecords = records.filter((record) => record.isClosedDay && !record.isWeekend);
    const latestClosedDate =
        closedRecords.length > 0
            ? closedRecords[closedRecords.length - 1].date
            : records[records.length - 1].date;
    const endOfMonth = new Date(latestClosedDate.getFullYear(), latestClosedDate.getMonth() + 1, 0);
    let remainingDays = 0;
    const cursor = new Date(latestClosedDate);
    cursor.setDate(cursor.getDate() + 1);

    while (cursor <= endOfMonth) {
        const day = cursor.getDay();
        if (day !== 0 && day !== 6) remainingDays += 1;
        cursor.setDate(cursor.getDate() + 1);
    }

    const adjustmentPerDayMinutes =
        remainingDays > 0 ? Math.floor(Math.abs(diffMinutes) / remainingDays) : 0;

    return {
        totalMinutes,
        targetMinutes,
        diffMinutes,
        remainingDays,
        adjustmentPerDayMinutes,
    };
};
