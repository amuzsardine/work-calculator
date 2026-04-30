import * as XLSX from "xlsx";
import { HEADER_KEYWORDS } from "../constants/attendance";
import { formatDate } from "./date";

const normalizeText = (value) =>
    String(value ?? "")
        .trim()
        .toLowerCase();

const toDate = (value) => {
    if (value == null || value === "") return null;
    if (value instanceof Date && !Number.isNaN(value.getTime())) return value;

    if (typeof value === "number") {
        const parsed = XLSX.SSF.parse_date_code(value);
        if (parsed) {
            return new Date(
                parsed.y,
                parsed.m - 1,
                parsed.d,
                parsed.H || 0,
                parsed.M || 0,
                parsed.S || 0,
            );
        }
        return null;
    }

    const date = new Date(value);
    if (!Number.isNaN(date.getTime())) return date;
    return null;
};

const toDateTime = (date, timeValue) => {
    if (!date || timeValue == null || timeValue === "") return null;
    if (timeValue instanceof Date && !Number.isNaN(timeValue.getTime())) {
        return new Date(
            date.getFullYear(),
            date.getMonth(),
            date.getDate(),
            timeValue.getHours(),
            timeValue.getMinutes(),
            timeValue.getSeconds(),
        );
    }

    if (typeof timeValue === "number") {
        const seconds = Math.round(timeValue * 24 * 60 * 60);
        const h = Math.floor(seconds / 3600);
        const m = Math.floor((seconds % 3600) / 60);
        const s = seconds % 60;
        return new Date(date.getFullYear(), date.getMonth(), date.getDate(), h, m, s);
    }

    const normalized = String(timeValue).trim();
    const dateTime = new Date(`${date.toDateString()} ${normalized}`);
    if (!Number.isNaN(dateTime.getTime())) return dateTime;

    const [h, m = "0"] = normalized.split(":");
    if (!Number.isNaN(Number(h)) && !Number.isNaN(Number(m))) {
        return new Date(
            date.getFullYear(),
            date.getMonth(),
            date.getDate(),
            Number(h),
            Number(m),
            0,
        );
    }
    return null;
};

const toMinuteValue = (value) => {
    if (value == null || value === "") return 0;

    if (typeof value === "number") {
        // Excel serial time(1 day = 1) or numeric hour input.
        const hours = value <= 1 ? value * 24 : value;
        return Math.round(hours * 60);
    }

    if (value instanceof Date && !Number.isNaN(value.getTime())) {
        return value.getHours() * 60 + value.getMinutes() + Math.round(value.getSeconds() / 60);
    }

    const normalized = String(value).trim().toLowerCase();
    if (!normalized) return 0;

    const koreanHmMatch = normalized.match(/(?:(\d+)\s*시간)?\s*(?:(\d+)\s*분)?/);
    if (koreanHmMatch) {
        const hasHour = koreanHmMatch[1] !== undefined;
        const hasMinute = koreanHmMatch[2] !== undefined;
        if (hasHour || hasMinute) {
            const h = Number(koreanHmMatch[1] || 0);
            const m = Number(koreanHmMatch[2] || 0);
            return h * 60 + m;
        }
    }

    const hmMatch = normalized.match(/^(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?$/);
    if (hmMatch) {
        const h = Number(hmMatch[1] || 0);
        const m = Number(hmMatch[2] || 0);
        const s = Number(hmMatch[3] || 0);
        return h * 60 + m + Math.round(s / 60);
    }

    const numberLike = normalized.replace(/[^0-9.]/g, "");
    const parsed = Number(numberLike);
    if (!Number.isNaN(parsed)) return Math.round(parsed * 60);

    return 0;
};

const detectLeaveType = (text) => {
    const t = normalizeText(text);
    if (t.includes("반반차") || t.includes("반반")) return "quarter";
    if (t.includes("반차")) return "half";
    if (t.includes("연차")) return "annual";
    return null;
};

const detectHeaderMap = (rows) => {
    const firstRows = rows.slice(0, 10);
    let best = null;

    firstRows.forEach((row, rowIndex) => {
        const map = {};
        row.forEach((cell, cellIndex) => {
            const normalized = normalizeText(cell);
            Object.entries(HEADER_KEYWORDS).forEach(([key, keywords]) => {
                if (!map[key] && keywords.some((kw) => normalized.includes(kw))) {
                    map[key] = cellIndex;
                }
            });
        });

        if (
            map.date !== undefined &&
            (!best || Object.keys(map).length > Object.keys(best.map).length)
        ) {
            best = { rowIndex, map };
        }
    });

    return best;
};

export const parseWorkbook = (workbook) => {
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, raw: true });
    const header = detectHeaderMap(rows);

    if (!header) {
        throw new Error(
            "엑셀에서 날짜 컬럼을 찾지 못했습니다. 일자/날짜 헤더가 있는지 확인해주세요.",
        );
    }

    const { rowIndex, map } = header;
    const records = [];

    rows.slice(rowIndex + 1).forEach((row) => {
        const date = toDate(row[map.date]);
        if (!date) return;

        const isWeekend = date.getDay() === 0 || date.getDay() === 6;
        const typeText = map.type !== undefined ? String(row[map.type] ?? "") : "";
        const leaveType = detectLeaveType(typeText);

        const rawWorkMinutes = map.workHours !== undefined ? toMinuteValue(row[map.workHours]) : 0;
        const startTime = map.start !== undefined ? toDateTime(date, row[map.start]) : null;
        let endTime = map.end !== undefined ? toDateTime(date, row[map.end]) : null;
        if (startTime && endTime && endTime < startTime) {
            endTime = new Date(endTime.getTime() + 24 * 60 * 60 * 1000);
        }
        const fallbackMinutes =
            startTime && endTime ? Math.round((endTime - startTime) / (1000 * 60)) : 0;
        const rawMinutes = rawWorkMinutes > 0 ? rawWorkMinutes : fallbackMinutes;
        const validWorkMinutes = rawMinutes;

        const hasWorkLog = validWorkMinutes > 0;
        // 옵션 A: 근무시간이 있는 날만 마감일로 인정한다.
        // (근태만 입력된 날은 미퇴근 상태로 간주)
        const isClosedDay = hasWorkLog;

        // 총 근무시간은 실근무시간(raw) 기준으로만 계산한다.
        let creditedMinutes = 0;
        if (isWeekend) {
            creditedMinutes = 0;
        } else if (!isClosedDay) {
            creditedMinutes = 0;
        } else {
            creditedMinutes = validWorkMinutes;
        }

        // 목표시간은 마감된 평일 데이터 기준으로 근태 유형별 필요 근무시간을 적용한다.
        // 일반 9시간, 반차 4시간, 반반차 7시간, 연차 0시간.
        let requiredMinutes = 0;
        if (isWeekend) {
            requiredMinutes = 0;
        } else if (!isClosedDay) {
            requiredMinutes = 0;
        } else if (leaveType === "half") {
            requiredMinutes = 4 * 60;
        } else if (leaveType === "quarter") {
            requiredMinutes = 7 * 60;
        } else if (leaveType === "annual") {
            requiredMinutes = 0;
        } else {
            requiredMinutes = 9 * 60;
        }

        records.push({
            date,
            dateText: formatDate(date),
            isWeekend,
            typeText,
            leaveType,
            rawMinutes,
            creditedMinutes,
            requiredMinutes,
            isClosedDay,
        });
    });

    return records.sort((a, b) => a.date - b.date);
};
