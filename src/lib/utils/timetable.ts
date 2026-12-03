/**
 * 요일 및 교시 슬롯 모델
 */
export interface TimeSlot {
  day: string; // '월', '화', '수', '목', '금', '토', '일'
  period: string; // '1', '2', 'A', 'B' 등
}

export interface ParsedTimetable {
  raw: string;
  slots: TimeSlot[];
}

/**
 * 시간표 문자열(예: '[15-213:화(6)(7)]', '[12-203:수(2)(3)(4)]', '월(1)(2), 수(3)')에서
 * 요일과 교시 슬롯을 정밀하게 추출합니다.
 */
export function parseTimetable(rawSchedule?: string | null): TimeSlot[] {
  if (!rawSchedule || typeof rawSchedule !== "string") {
    return [];
  }

  const trimmed = rawSchedule.trim();
  if (!trimmed) return [];

  const slots: TimeSlot[] = [];

  // 대괄호로 묶인 여러 섹션이 있을 수 있음: [15-213:화(6)(7)][15-214:목(3)(4)]
  // 또는 단순 '화(6)(7)' 형식
  // 정규식으로 '요일(교시)(교시)...' 패턴을 탐색
  const dayPeriodsRegex = /([월화수목금토일])\s*((?:\([A-Za-z0-9가-힣]+\)\s*)+)/g;

  let match: RegExpExecArray | null;
  while ((match = dayPeriodsRegex.exec(trimmed)) !== null) {
    const day = match[1];
    const periodsChunk = match[2];

    // 개별 '(교시)' 추출
    const periodRegex = /\(([A-Za-z0-9가-힣]+)\)/g;
    let pMatch: RegExpExecArray | null;
    while ((pMatch = periodRegex.exec(periodsChunk)) !== null) {
      const period = pMatch[1];
      slots.push({ day, period });
    }
  }

  return slots;
}

/**
 * 두 교과목 간의 시간표 충돌 여부 및 충돌 슬롯을 반환합니다.
 */
export function findTimeConflict(
  scheduleA?: string | null,
  scheduleB?: string | null
): { hasConflict: boolean; conflictingSlots: string[] } {
  const slotsA = parseTimetable(scheduleA);
  const slotsB = parseTimetable(scheduleB);

  if (slotsA.length === 0 || slotsB.length === 0) {
    return { hasConflict: false, conflictingSlots: [] };
  }

  const setA = new Set(slotsA.map((s) => `${s.day}(${s.period})`));
  const conflicts: string[] = [];

  for (const s of slotsB) {
    const key = `${s.day}(${s.period})`;
    if (setA.has(key) && !conflicts.includes(key)) {
      conflicts.push(key);
    }
  }

  return {
    hasConflict: conflicts.length > 0,
    conflictingSlots: conflicts,
  };
}
