import { useMemo, useState } from "react";
import * as XLSX from "xlsx";
import "./App.css";
import StatusCard from "./components/StatusCard";
import { parseWorkbook } from "./utils/attendanceParser";
import { calculateSummary } from "./utils/summaryCalculator";

function App() {
    const [fileName, setFileName] = useState("");
    const [records, setRecords] = useState([]);
    const [error, setError] = useState("");

    const summary = useMemo(() => calculateSummary(records), [records]);

    const handleFileChange = async (event) => {
        const file = event.target.files?.[0];
        if (!file) return;

        setError("");
        setFileName(file.name);

        try {
            const buffer = await file.arrayBuffer();
            const workbook = XLSX.read(buffer, { type: "array" });
            const parsed = parseWorkbook(workbook);
            if (parsed.length === 0) {
                throw new Error("근무 데이터가 없습니다. 엑셀 내용을 확인해주세요.");
            }
            if (!parsed.some((row) => row.rawMinutes > 0 || row.leaveType)) {
                throw new Error(
                    '근무시간 또는 근태 데이터가 없습니다. "근무시간" 컬럼이 있는지 확인해주세요.',
                );
            }
            setRecords(parsed);
        } catch (e) {
            setRecords([]);
            setError(e.message || "엑셀 파싱 중 오류가 발생했습니다.");
        }
    };

    return (
        <div className="container">
            <h1>근태 계산기</h1>
            <p className="guide">
                엑셀 첨부 후 남은 근무일, 부족/초과 시간, 하루 조정 필요시간만 표시합니다.
            </p>

            <label className="upload">
                <span>엑셀 첨부</span>
                <input type="file" accept=".xlsx,.xls" onChange={handleFileChange} />
            </label>

            {fileName && <p className="file-name">선택 파일: {fileName}</p>}
            {error && <p className="error">{error}</p>}

            {records.length > 0 && <StatusCard summary={summary} />}
        </div>
    );
}

export default App;
