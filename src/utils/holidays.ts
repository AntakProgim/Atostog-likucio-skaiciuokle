// Lietuvos Respublikos švenčių dienos (LR DK 123 str.) ir darbo dienų skaičiavimas (LR DK 126 str.)

export interface Holiday {
  date: string; // YYYY-MM-DD
  name: string;
  shortName: string;
  isMovable?: boolean;
}

export interface HolidayInRange extends Holiday {
  dayOfWeek: number; // 0 = Sekmadienis, 1 = Pirmadienis, ..., 6 = Šeštadienis
  weekdayName: string;
  isWeekend: boolean; // ar sutampa su savaitgaliu pagal pasirinktą darbo savaitę
}

export type DayClassification = 'working' | 'weekend' | 'holiday' | 'holiday_weekend';

export interface CalendarDayInfo {
  date: string;
  dayOfMonth: number;
  month: number; // 1-12
  year: number;
  dayOfWeek: number; // 0-6
  weekdayShort: string;
  weekdayName: string;
  type: DayClassification;
  holidayName?: string;
}

export interface WorkingDaysCalculation {
  workingDays: number;
  calendarDays: number;
  weekendDays: number;
  holidayDays: number; // valstybinės šventės, kurios sutapo su darbo dienomis (neįskaitomos į atostogas)
  holidaysOnWeekendCount: number; // valstybinės šventės, kurios sutapo su savaitgaliais
  holidaysList: HolidayInRange[]; // tik darbo dienomis pasitaikiusios šventės
  allHolidaysInRange: HolidayInRange[]; // visos šventės laikotarpyje (įskaitant savaitgalius)
  returnToWorkDate: string | null; // pirmoji darbo diena po atostogų
}

export const LITHUANIAN_WEEKDAYS = [
  'Sekmadienis',
  'Pirmadienis',
  'Antradienis',
  'Trečiadienis',
  'Ketvirtadienis',
  'Penktadienis',
  'Šeštadienis',
];

export const LITHUANIAN_WEEKDAYS_SHORT = ['Sk', 'Pr', 'An', 'Tr', 'Kt', 'Pn', 'Št'];

export const LITHUANIAN_MONTHS = [
  'Sausis',
  'Vasaris',
  'Kovas',
  'Balandis',
  'Gegužė',
  'Birželis',
  'Liepa',
  'Rugpjūtis',
  'Rugsėjis',
  'Spalis',
  'Lapkritis',
  'Gruodis',
];

export function formatUtcDate(date: Date): string {
  const yyyy = date.getUTCFullYear();
  const mm = String(date.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(date.getUTCDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function parseUtcDate(dateStr: string): Date | null {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (
    dt.getUTCFullYear() !== y ||
    dt.getUTCMonth() !== m - 1 ||
    dt.getUTCDate() !== d
  ) {
    return null;
  }
  return dt;
}

/**
 * Lietuviškas skaitvardžio linksniavimas (pvz. 1 šventė, 2 šventės, 10 švenčių)
 */
export function pluralizeLt(
  count: number,
  singular: string,
  few: string,
  many: string
): string {
  const abs = Math.abs(count);
  const mod100 = abs % 100;
  const mod10 = abs % 10;
  if (mod100 >= 11 && mod100 <= 19) return many;
  if (mod10 === 1) return singular;
  if (mod10 >= 2 && mod10 <= 9) return few;
  return many;
}

/**
 * Apskaičiuoja Velykų sekmadienio datą pagal Meeus/Jones/Butcher algoritmą
 */
export function getEasterSunday(year: number): Date {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31); // 3 = kovas, 4 = balandis
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(Date.UTC(year, month - 1, day));
}

/**
 * Randa pirmojo mėnesio sekmadienio dieną (month1Based: 5 = gegužė, 6 = birželis)
 */
function getFirstSundayOfMonth(year: number, month1Based: number): number {
  const firstDay = new Date(Date.UTC(year, month1Based - 1, 1));
  const dow = firstDay.getUTCDay(); // 0 = Sunday
  return dow === 0 ? 1 : 1 + (7 - dow);
}

const holidayYearCache = new Map<number, Holiday[]>();
const holidayMapCache = new Map<number, Map<string, Holiday>>();

/**
 * Grąžina visas oficialias LR švenčių dienas nurodytiems metams pagal LR Darbo kodekso 123 str. 1 d.
 */
export function getLithuanianHolidays(year: number): Holiday[] {
  const cached = holidayYearCache.get(year);
  if (cached) return cached;

  const format = (m: number, d: number) =>
    `${year}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

  const easterSunday = getEasterSunday(year);
  const easterMonday = new Date(easterSunday.getTime() + 24 * 60 * 60 * 1000);
  const mothersDay = getFirstSundayOfMonth(year, 5);
  const fathersDay = getFirstSundayOfMonth(year, 6);

  const list: Holiday[] = [
    { date: format(1, 1), name: 'Naujųjų metų diena', shortName: 'Naujieji metai' },
    { date: format(2, 16), name: 'Lietuvos valstybės atkūrimo diena', shortName: 'Vasario 16-oji' },
    { date: format(3, 11), name: 'Lietuvos nepriklausomybės atkūrimo diena', shortName: 'Kovo 11-oji' },
    { date: formatUtcDate(easterSunday), name: 'Šv. Velykos (pirmoji diena)', shortName: 'Šv. Velykos', isMovable: true },
    { date: formatUtcDate(easterMonday), name: 'Šv. Velykų antroji diena', shortName: 'Velykų II d.', isMovable: true },
    { date: format(5, 1), name: 'Tarptautinė darbo diena', shortName: 'Gegužės 1-oji' },
    { date: format(5, mothersDay), name: 'Motinos diena', shortName: 'Motinos diena', isMovable: true },
    { date: format(6, fathersDay), name: 'Tėvo diena', shortName: 'Tėvo diena', isMovable: true },
    { date: format(6, 24), name: 'Rasos ir Joninių diena', shortName: 'Joninės' },
    { date: format(7, 6), name: 'Valstybės (Lietuvos karaliaus Mindaugo karūnavimo) ir Tautiškos giesmės diena', shortName: 'Valstybės diena' },
    { date: format(8, 15), name: 'Žolinė (Švč. Mergelės Marijos ėmimo į dangų diena)', shortName: 'Žolinė' },
    { date: format(11, 1), name: 'Visų Šventųjų diena', shortName: 'Visų Šventųjų d.' },
  ];

  // Lapkričio 2 d. (Vėlinės) oficialia šventine diena tapo nuo 2020 m.
  if (year >= 2020) {
    list.push({
      date: format(11, 2),
      name: 'Mirusiųjų atminimo (Vėlinių) diena',
      shortName: 'Vėlinės',
    });
  }

  list.push(
    { date: format(12, 24), name: 'Kūčių diena', shortName: 'Kūčios' },
    { date: format(12, 25), name: 'Šv. Kalėdų pirmoji diena', shortName: 'Kalėdų I d.' },
    { date: format(12, 26), name: 'Šv. Kalėdų antroji diena', shortName: 'Kalėdų II d.' }
  );

  // Rikiuojame chronologiškai (Velykos gali būti kovą arba balandį)
  list.sort((a, b) => a.date.localeCompare(b.date));

  holidayYearCache.set(year, list);
  const map = new Map<string, Holiday>();
  for (const h of list) {
    map.set(h.date, h);
  }
  holidayMapCache.set(year, map);

  return list;
}

function getHolidayMap(year: number): Map<string, Holiday> {
  if (!holidayMapCache.has(year)) {
    getLithuanianHolidays(year);
  }
  return holidayMapCache.get(year)!;
}

/**
 * Patikrina, ar konkreti diena yra LR valstybinė šventė (pagal DK 123 str.)
 */
export function isHoliday(dateStr: string): { isHoliday: boolean; holidayName?: string; holiday?: Holiday } {
  if (!dateStr || dateStr.length < 10) return { isHoliday: false };
  const year = parseInt(dateStr.slice(0, 4), 10);
  if (Number.isNaN(year)) return { isHoliday: false };
  const match = getHolidayMap(year).get(dateStr);
  if (match) {
    return { isHoliday: true, holidayName: match.name, holiday: match };
  }
  return { isHoliday: false };
}

/**
 * Patikrina, ar savaitės diena yra savaitgalis pagal darbo savaitės trukmę
 */
export function isWeekendDay(dayOfWeek: number, workWeek: 5 | 6 = 5): boolean {
  return workWeek === 5 ? dayOfWeek === 0 || dayOfWeek === 6 : dayOfWeek === 0;
}

/**
 * Patikrina, ar konkreti data yra darbo diena (nei savaitgalis, nei valstybinė šventė)
 */
export function isWorkingDay(dateStr: string, workWeek: 5 | 6 = 5): boolean {
  const dt = parseUtcDate(dateStr);
  if (!dt) return false;
  if (isWeekendDay(dt.getUTCDay(), workWeek)) return false;
  if (isHoliday(dateStr).isHoliday) return false;
  return true;
}

/**
 * Randa pirmąją darbo dieną po nurodytos pabaigos datos (grįžimo į darbą diena)
 */
export function getNextWorkingDay(afterDateStr: string, workWeek: 5 | 6 = 5): string | null {
  const dt = parseUtcDate(afterDateStr);
  if (!dt) return null;
  const curr = new Date(dt.getTime());
  for (let i = 0; i < 30; i++) {
    curr.setUTCDate(curr.getUTCDate() + 1);
    const str = formatUtcDate(curr);
    if (!isWeekendDay(curr.getUTCDay(), workWeek) && !isHoliday(str).isHoliday) {
      return str;
    }
  }
  return null;
}

/**
 * Apskaičiuoja darbo dienas tarp dviejų datų (įskaitant pradžios ir pabaigos dienas),
 * automatiškai atmetant savaitgalius ir LR valstybines šventes (LR DK 123 str. ir 126 str. 3 d.).
 */
export function calculateWorkingDays(
  startDateStr: string,
  endDateStr: string,
  workWeek: 5 | 6 = 5
): WorkingDaysCalculation {
  const empty: WorkingDaysCalculation = {
    workingDays: 0,
    calendarDays: 0,
    weekendDays: 0,
    holidayDays: 0,
    holidaysOnWeekendCount: 0,
    holidaysList: [],
    allHolidaysInRange: [],
    returnToWorkDate: null,
  };

  const start = parseUtcDate(startDateStr);
  const end = parseUtcDate(endDateStr);
  if (!start || !end || start.getTime() > end.getTime()) {
    return empty;
  }

  let workingDays = 0;
  let calendarDays = 0;
  let weekendDays = 0;
  let holidayDays = 0;
  let holidaysOnWeekendCount = 0;
  const holidaysList: HolidayInRange[] = [];
  const allHolidaysInRange: HolidayInRange[] = [];

  const curr = new Date(start.getTime());
  while (curr.getTime() <= end.getTime()) {
    calendarDays++;
    const dayOfWeek = curr.getUTCDay();
    const dateStr = formatUtcDate(curr);
    const weekend = isWeekendDay(dayOfWeek, workWeek);
    const holidayCheck = isHoliday(dateStr);

    if (holidayCheck.isHoliday && holidayCheck.holiday) {
      const hInfo: HolidayInRange = {
        ...holidayCheck.holiday,
        dayOfWeek,
        weekdayName: LITHUANIAN_WEEKDAYS[dayOfWeek],
        isWeekend: weekend,
      };
      allHolidaysInRange.push(hInfo);

      if (weekend) {
        weekendDays++;
        holidaysOnWeekendCount++;
      } else {
        holidayDays++;
        holidaysList.push(hInfo);
      }
    } else if (weekend) {
      weekendDays++;
    } else {
      workingDays++;
    }

    curr.setUTCDate(curr.getUTCDate() + 1);
  }

  return {
    workingDays,
    calendarDays,
    weekendDays,
    holidayDays,
    holidaysOnWeekendCount,
    holidaysList,
    allHolidaysInRange,
    returnToWorkDate: getNextWorkingDay(endDateStr, workWeek),
  };
}

/**
 * Grąžina kiekvienos dienos detalų kalendoriaus statusą pasirinktam laikotarpiui
 * (naudojama vizualiai dienų apžvalgai).
 */
export function getDayByDayBreakdown(
  startDateStr: string,
  endDateStr: string,
  workWeek: 5 | 6 = 5,
  maxDays: number = 95
): CalendarDayInfo[] {
  const start = parseUtcDate(startDateStr);
  const end = parseUtcDate(endDateStr);
  if (!start || !end || start.getTime() > end.getTime()) return [];

  const days: CalendarDayInfo[] = [];
  const curr = new Date(start.getTime());
  let count = 0;

  while (curr.getTime() <= end.getTime() && count < maxDays) {
    const dayOfWeek = curr.getUTCDay();
    const dateStr = formatUtcDate(curr);
    const weekend = isWeekendDay(dayOfWeek, workWeek);
    const holidayCheck = isHoliday(dateStr);

    let type: DayClassification = 'working';
    if (holidayCheck.isHoliday && weekend) {
      type = 'holiday_weekend';
    } else if (holidayCheck.isHoliday) {
      type = 'holiday';
    } else if (weekend) {
      type = 'weekend';
    }

    days.push({
      date: dateStr,
      dayOfMonth: curr.getUTCDate(),
      month: curr.getUTCMonth() + 1,
      year: curr.getUTCFullYear(),
      dayOfWeek,
      weekdayShort: LITHUANIAN_WEEKDAYS_SHORT[dayOfWeek],
      weekdayName: LITHUANIAN_WEEKDAYS[dayOfWeek],
      type,
      holidayName: holidayCheck.holidayName,
    });

    curr.setUTCDate(curr.getUTCDate() + 1);
    count++;
  }

  return days;
}

/**
 * Atvirkštinis skaičiavimas: pagal pasirinktą atostogų pradžios datą ir pageidaujamą darbo dienų skaičių
 * automatiškai randa tikslią paskutinę atostogų dieną (praleidžiant savaitgalius ir LR valstybines šventes).
 */
export function calculateEndDateByWorkingDays(
  startDateStr: string,
  targetWorkingDays: number,
  workWeek: 5 | 6 = 5
): { endDate: string; calculation: WorkingDaysCalculation } | null {
  const start = parseUtcDate(startDateStr);
  const target = Math.floor(targetWorkingDays);
  if (!start || target <= 0 || target > 365) return null;

  let counted = 0;
  const curr = new Date(start.getTime());
  let guard = 0;

  while (counted < target && guard < 730) {
    const dateStr = formatUtcDate(curr);
    const weekend = isWeekendDay(curr.getUTCDay(), workWeek);
    const holidayCheck = isHoliday(dateStr);

    if (!weekend && !holidayCheck.isHoliday) {
      counted++;
      if (counted === target) {
        const endDate = dateStr;
        return {
          endDate,
          calculation: calculateWorkingDays(startDateStr, endDate, workWeek),
        };
      }
    }

    curr.setUTCDate(curr.getUTCDate() + 1);
    guard++;
  }

  return null;
}

/**
 * Grąžina metų valstybinių švenčių sąrašą su savaitės dienomis ir įtaka darbo laikui
 */
export function getYearHolidaysSummary(year: number, workWeek: 5 | 6 = 5): HolidayInRange[] {
  return getLithuanianHolidays(year).map((h) => {
    const dt = parseUtcDate(h.date)!;
    const dow = dt.getUTCDay();
    return {
      ...h,
      dayOfWeek: dow,
      weekdayName: LITHUANIAN_WEEKDAYS[dow],
      isWeekend: isWeekendDay(dow, workWeek),
    };
  });
}

/**
 * Apskaičiuoja kalendorinių dienų skaičių tarp dviejų datų (imtinai)
 */
export function getCalendarDaysInclusive(startStr: string, endStr: string): number {
  if (!startStr || !endStr) return 0;
  const s = parseUtcDate(startStr);
  const e = parseUtcDate(endStr);
  if (!s || !e || s.getTime() > e.getTime()) return 0;
  const diffTime = Math.abs(e.getTime() - s.getTime());
  return Math.floor(diffTime / (1000 * 60 * 60 * 24)) + 1;
}

/**
 * Patikrina, ar metai yra keliamieji
 */
export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}
