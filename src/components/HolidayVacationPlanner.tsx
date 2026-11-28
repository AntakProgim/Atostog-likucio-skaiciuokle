import React, { useMemo, useState } from 'react';
import { VacationPeriod, WorkWeekDays } from '../types';
import {
  calculateEndDateByWorkingDays,
  calculateWorkingDays,
  getDayByDayBreakdown,
  getYearHolidaysSummary,
  LITHUANIAN_MONTHS,
  LITHUANIAN_WEEKDAYS,
  parseUtcDate,
  pluralizeLt,
} from '../utils/holidays';
import {
  CalendarCheck,
  CalendarDays,
  CalendarRange,
  Check,
  ChevronLeft,
  ChevronRight,
  Flag,
  Plus,
  Sparkles,
  Sun,
} from 'lucide-react';

interface HolidayVacationPlannerProps {
  workWeek: WorkWeekDays;
  remainingBalanceDays: number;
  calculationDate: string;
  onAddVacationPeriod: (period: VacationPeriod) => void;
}

type PlannerTab = 'by_dates' | 'by_days' | 'holidays_calendar';

export const HolidayVacationPlanner: React.FC<HolidayVacationPlannerProps> = ({
  workWeek,
  remainingBalanceDays,
  calculationDate,
  onAddVacationPeriod,
}) => {
  const defaultYear = useMemo(() => {
    const currentYear = new Date().getFullYear();
    const y = parseInt((calculationDate || '').slice(0, 4), 10);
    return !Number.isNaN(y) && y >= 1990 && y <= 2100 ? y : currentYear;
  }, [calculationDate]);

  const [activeTab, setActiveTab] = useState<PlannerTab>('by_dates');

  // Tab 1: By dates
  const [startDate, setStartDate] = useState<string>(`${defaultYear}-06-22`);
  const [endDate, setEndDate] = useState<string>(`${defaultYear}-07-10`);

  // Tab 2: By desired working days
  const [reverseStartDate, setReverseStartDate] = useState<string>(`${defaultYear}-06-22`);
  const [desiredWorkingDays, setDesiredWorkingDays] = useState<number>(10);

  // Tab 3: Holidays calendar year
  const [calendarYear, setCalendarYear] = useState<number>(defaultYear);

  // Feedback state when adding a period
  const [addedFeedback, setAddedFeedback] = useState<boolean>(false);

  // Active calculation for Tab 1 or Tab 2
  const dateRangeCalc = useMemo(() => {
    if (!startDate || !endDate) return null;
    const calc = calculateWorkingDays(startDate, endDate, workWeek);
    if (calc.calendarDays === 0) return null;
    return {
      startDate,
      endDate,
      calc,
    };
  }, [startDate, endDate, workWeek]);

  const reverseCalc = useMemo(() => {
    if (!reverseStartDate || desiredWorkingDays <= 0) return null;
    const res = calculateEndDateByWorkingDays(reverseStartDate, desiredWorkingDays, workWeek);
    if (!res) return null;
    return {
      startDate: reverseStartDate,
      endDate: res.endDate,
      calc: res.calculation,
    };
  }, [reverseStartDate, desiredWorkingDays, workWeek]);

  const activeResult = activeTab === 'by_dates' ? dateRangeCalc : reverseCalc;

  const dayBreakdown = useMemo(() => {
    if (!activeResult) return [];
    return getDayByDayBreakdown(activeResult.startDate, activeResult.endDate, workWeek, 95);
  }, [activeResult, workWeek]);

  // Group days by month for visual calendar display
  const daysByMonth = useMemo(() => {
    const groups: { key: string; label: string; days: typeof dayBreakdown }[] = [];
    for (const day of dayBreakdown) {
      const key = `${day.year}-${day.month}`;
      let group = groups.find((g) => g.key === key);
      if (!group) {
        group = {
          key,
          label: `${day.year} m. ${LITHUANIAN_MONTHS[day.month - 1]}`,
          days: [],
        };
        groups.push(group);
      }
      group.days.push(day);
    }
    return groups;
  }, [dayBreakdown]);

  const yearHolidays = useMemo(
    () => getYearHolidaysSummary(calendarYear, workWeek),
    [calendarYear, workWeek]
  );

  const yearWorkdayHolidaysCount = useMemo(
    () => yearHolidays.filter((h) => !h.isWeekend).length,
    [yearHolidays]
  );

  const handleAddPlannedPeriod = () => {
    if (!activeResult || activeResult.calc.workingDays <= 0) return;

    const holidayNote =
      activeResult.calc.holidaysList.length > 0
        ? ` (neįskaityta: ${activeResult.calc.holidaysList.map((h) => h.shortName).join(', ')})`
        : '';

    const newPeriod: VacationPeriod = {
      id: 'vac_plan_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
      startDate: activeResult.startDate,
      endDate: activeResult.endDate,
      workingDays: activeResult.calc.workingDays,
      calendarDays: activeResult.calc.calendarDays,
      comment: `Suplanuotos atostogos${holidayNote}`,
    };

    onAddVacationPeriod(newPeriod);
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 2500);
  };

  const getWeekdayLabel = (dateStr: string | null) => {
    if (!dateStr) return '';
    const dt = parseUtcDate(dateStr);
    if (!dt) return '';
    return LITHUANIAN_WEEKDAYS[dt.getUTCDay()];
  };

  const wholeBalanceDays = Math.floor(remainingBalanceDays);

  return (
    <section
      aria-label="Atostogų darbo dienų ir Lietuvos valstybinių švenčių skaičiuoklė"
      className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden"
    >
      {/* Header */}
      <div className="p-5 sm:p-6 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200/70 flex items-center justify-center shrink-0">
            <Flag className="w-4 h-4" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-bold text-slate-800">
                Darbo dienų ir LR valstybinių švenčių skaičiuoklė
              </h2>
              <span className="text-[11px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200/70 px-2 py-0.5 rounded-md">
                {workWeek} d.d. savaitė • LR DK 123 ir 126 str.
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Automatiškai atpažįsta Lietuvos valstybines šventes ir savaitgalius, skaičiuoja tik faktiškas atostogų darbo dienas
            </p>
          </div>
        </div>

        {/* Mode Switcher */}
        <div className="inline-flex flex-wrap rounded-xl bg-slate-100 p-1 text-xs font-semibold border border-slate-200/80 self-start lg:self-auto">
          <button
            type="button"
            id="planner-tab-dates"
            onClick={() => setActiveTab('by_dates')}
            className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer inline-flex items-center gap-1.5 ${
              activeTab === 'by_dates'
                ? 'bg-white text-indigo-900 shadow-xs font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <CalendarRange className="w-3.5 h-3.5" />
            <span>Pagal datas</span>
          </button>
          <button
            type="button"
            id="planner-tab-days"
            onClick={() => setActiveTab('by_days')}
            className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer inline-flex items-center gap-1.5 ${
              activeTab === 'by_days'
                ? 'bg-white text-indigo-900 shadow-xs font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <CalendarCheck className="w-3.5 h-3.5" />
            <span>Pagal d.d. skaičių</span>
          </button>
          <button
            type="button"
            id="planner-tab-holidays"
            onClick={() => setActiveTab('holidays_calendar')}
            className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer inline-flex items-center gap-1.5 ${
              activeTab === 'holidays_calendar'
                ? 'bg-white text-indigo-900 shadow-xs font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <CalendarDays className="w-3.5 h-3.5" />
            <span>LR švenčių kalendorius</span>
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="p-5 sm:p-6">
        {activeTab === 'holidays_calendar' ? (
          /* TAB 3: Full Lithuanian Holidays Calendar */
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  id="holiday-cal-prev-year"
                  onClick={() => setCalendarYear((y) => Math.max(1990, y - 1))}
                  className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-indigo-700 hover:border-indigo-300 transition-colors cursor-pointer"
                  title="Ankstesni metai"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-sm font-extrabold text-slate-800 min-w-[84px] text-center">
                  {calendarYear} metai
                </span>
                <button
                  type="button"
                  id="holiday-cal-next-year"
                  onClick={() => setCalendarYear((y) => Math.min(2100, y + 1))}
                  className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-indigo-700 hover:border-indigo-300 transition-colors cursor-pointer"
                  title="Kiti metai"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 font-semibold text-slate-700">
                  Iš viso švenčių: <strong>{yearHolidays.length}</strong>
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 font-semibold text-emerald-800">
                  Darbo dienomis: <strong>{yearWorkdayHolidaysCount}</strong>
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 font-medium text-slate-600">
                  Savaitgaliais: <strong>{yearHolidays.length - yearWorkdayHolidaysCount}</strong>
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {yearHolidays.map((h) => (
                <div
                  key={h.date}
                  className={`p-3 rounded-xl border flex items-center justify-between gap-3 transition-colors ${
                    h.isWeekend
                      ? 'bg-slate-50/70 border-slate-200/80'
                      : 'bg-emerald-50/40 border-emerald-200/80'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`px-2.5 py-1.5 rounded-lg text-center shrink-0 border ${
                        h.isWeekend
                          ? 'bg-white border-slate-200 text-slate-600'
                          : 'bg-emerald-600 border-emerald-600 text-white'
                      }`}
                    >
                      <div className="text-[11px] font-extrabold leading-none">
                        {h.date.slice(5)}
                      </div>
                      <div
                        className={`text-[9px] font-semibold mt-0.5 uppercase ${
                          h.isWeekend ? 'text-slate-400' : 'text-emerald-100'
                        }`}
                      >
                        {h.weekdayName.slice(0, 3)}
                      </div>
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-800 truncate" title={h.name}>
                        {h.name}
                      </div>
                      <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
                        <span>{h.weekdayName}</span>
                        {h.isMovable && (
                          <>
                            <span>•</span>
                            <span className="text-indigo-600 font-medium">Kilnojamoji šventė</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <span
                    className={`shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-md ${
                      h.isWeekend
                        ? 'bg-slate-200/80 text-slate-600'
                        : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    {h.isWeekend ? 'Savaitgalis' : 'Neįsk. d.d.'}
                  </span>
                </div>
              ))}
            </div>

            <p className="text-[11px] text-slate-500">
              Pagrindas: Lietuvos Respublikos darbo kodekso 123 str. 1 d. (švenčių dienos) ir 126 str. 3 d.
              (švenčių dienos į kasmetinių atostogų trukmę neįskaitomos).
            </p>
          </div>
        ) : (
          /* TAB 1 (By Dates) & TAB 2 (By Working Days) */
          <div className="space-y-5">
            {/* Inputs bar */}
            {activeTab === 'by_dates' ? (
              <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
                  <div className="lg:col-span-3">
                    <label
                      htmlFor="planner-start-date"
                      className="block text-xs font-bold text-slate-600 mb-1"
                    >
                      Atostogų pradžia
                    </label>
                    <input
                      type="date"
                      id="planner-start-date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-medium bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-hidden"
                    />
                  </div>

                  <div className="lg:col-span-3">
                    <label
                      htmlFor="planner-end-date"
                      className="block text-xs font-bold text-slate-600 mb-1"
                    >
                      Atostogų pabaiga
                    </label>
                    <input
                      type="date"
                      id="planner-end-date"
                      value={endDate}
                      min={startDate || undefined}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-medium bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-hidden"
                    />
                  </div>

                  <div className="lg:col-span-6 flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mr-1">
                      Greiti pavyzdžiai:
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setStartDate(`${defaultYear}-06-22`);
                        setEndDate(`${defaultYear}-07-10`);
                      }}
                      className="px-2.5 py-1.5 text-[11px] font-semibold bg-white hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 border border-slate-200 rounded-lg transition-colors cursor-pointer"
                    >
                      Joninės + Liepos 6 d.
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setStartDate(`${defaultYear}-08-10`);
                        setEndDate(`${defaultYear}-08-23`);
                      }}
                      className="px-2.5 py-1.5 text-[11px] font-semibold bg-white hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 border border-slate-200 rounded-lg transition-colors cursor-pointer"
                    >
                      Rugpjūtis (Žolinė)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setStartDate(`${defaultYear}-12-21`);
                        setEndDate(`${defaultYear + 1}-01-03`);
                      }}
                      className="px-2.5 py-1.5 text-[11px] font-semibold bg-white hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 border border-slate-200 rounded-lg transition-colors cursor-pointer"
                    >
                      Kalėdos – Naujieji m.
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
                  <div className="lg:col-span-3">
                    <label
                      htmlFor="planner-reverse-start"
                      className="block text-xs font-bold text-slate-600 mb-1"
                    >
                      Atostogų pradžia
                    </label>
                    <input
                      type="date"
                      id="planner-reverse-start"
                      value={reverseStartDate}
                      onChange={(e) => setReverseStartDate(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-medium bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-hidden"
                    />
                  </div>

                  <div className="lg:col-span-3">
                    <label
                      htmlFor="planner-desired-days"
                      className="block text-xs font-bold text-slate-600 mb-1"
                    >
                      Norimas atostogų skaičius (d.d.)
                    </label>
                    <input
                      type="number"
                      id="planner-desired-days"
                      min="1"
                      max="120"
                      value={desiredWorkingDays}
                      onChange={(e) =>
                        setDesiredWorkingDays(Math.max(1, Math.min(120, parseInt(e.target.value, 10) || 1)))
                      }
                      className="w-full px-3 py-2 text-sm font-bold bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-hidden"
                    />
                  </div>

                  <div className="lg:col-span-6 flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mr-1">
                      Greitas pasirinkimas:
                    </span>
                    {[5, 10, 20, 40].map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setDesiredWorkingDays(d)}
                        className={`px-2.5 py-1.5 text-[11px] font-bold border rounded-lg transition-colors cursor-pointer ${
                          desiredWorkingDays === d
                            ? 'bg-indigo-600 text-white border-indigo-600'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-indigo-50 hover:text-indigo-700'
                        }`}
                      >
                        {d} d.d.
                      </button>
                    ))}
                    {wholeBalanceDays >= 1 && (
                      <button
                        type="button"
                        onClick={() => setDesiredWorkingDays(Math.min(120, wholeBalanceDays))}
                        className="px-2.5 py-1.5 text-[11px] font-bold bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-lg transition-colors cursor-pointer"
                      >
                        Visas likutis ({wholeBalanceDays} d.d.)
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Computed Results */}
            {activeResult ? (
              <div className="space-y-4">
                {/* 4 KPI cards */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="p-4 rounded-xl bg-indigo-600 text-white shadow-xs">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-200">
                      Įskaitoma atostogų
                    </div>
                    <div className="flex items-baseline gap-1.5 mt-1">
                      <span className="text-3xl font-black">
                        {activeResult.calc.workingDays}
                      </span>
                      <span className="text-xs font-bold text-indigo-200">
                        {pluralizeLt(activeResult.calc.workingDays, 'darbo diena', 'darbo dienos', 'darbo dienų')}
                      </span>
                    </div>
                    <div className="text-[11px] text-indigo-200 mt-1">
                      {activeResult.startDate} – {activeResult.endDate}
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Viso poilsio trukmė
                    </div>
                    <div className="flex items-baseline gap-1.5 mt-1">
                      <span className="text-3xl font-black text-slate-800">
                        {activeResult.calc.calendarDays}
                      </span>
                      <span className="text-xs font-bold text-slate-500">kalend. d.</span>
                    </div>
                    <div className="text-[11px] text-slate-500 mt-1">
                      Neįskaityta: <strong>{activeResult.calc.weekendDays}</strong> sav. d.
                    </div>
                  </div>

                  <div
                    className={`p-4 rounded-xl border ${
                      activeResult.calc.holidayDays > 0
                        ? 'bg-emerald-50/70 border-emerald-200'
                        : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div
                      className={`text-[11px] font-bold uppercase tracking-wider ${
                        activeResult.calc.holidayDays > 0 ? 'text-emerald-700' : 'text-slate-500'
                      }`}
                    >
                      Valstybinės šventės
                    </div>
                    <div className="flex items-baseline gap-1.5 mt-1">
                      <span
                        className={`text-3xl font-black ${
                          activeResult.calc.holidayDays > 0 ? 'text-emerald-700' : 'text-slate-800'
                        }`}
                      >
                        {activeResult.calc.holidayDays}
                      </span>
                      <span
                        className={`text-xs font-bold ${
                          activeResult.calc.holidayDays > 0 ? 'text-emerald-600' : 'text-slate-500'
                        }`}
                      >
                        neįskaitomos d.d.
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 mt-1">
                      {activeResult.calc.holidaysOnWeekendCount > 0
                        ? `+ ${activeResult.calc.holidaysOnWeekendCount} sutapo su savaitgaliu`
                        : activeResult.calc.holidayDays > 0
                        ? 'Atostogų likutis neišeikvojamas'
                        : 'Darbo dienomis švenčių nėra'}
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Grįžimas į darbą
                    </div>
                    <div className="text-lg sm:text-xl font-black text-slate-800 mt-1.5">
                      {activeResult.calc.returnToWorkDate || '—'}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-1">
                      {getWeekdayLabel(activeResult.calc.returnToWorkDate)} (pirma darbo diena)
                    </div>
                  </div>
                </div>

                {/* Detected Lithuanian Public Holidays Details */}
                {activeResult.calc.allHolidaysInRange.length > 0 && (
                  <div className="p-3.5 rounded-xl bg-emerald-50/60 border border-emerald-200/80 space-y-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-900">
                      <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                      <span>
                        Automatiškai atpažintos Lietuvos valstybinės šventės pasirinktame laikotarpyje:
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {activeResult.calc.allHolidaysInRange.map((h) => (
                        <div
                          key={h.date}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs border ${
                            h.isWeekend
                              ? 'bg-white border-slate-200 text-slate-600'
                              : 'bg-white border-emerald-300 text-emerald-900 font-semibold shadow-2xs'
                          }`}
                        >
                          <span className="font-bold">{h.date}</span>
                          <span className="text-slate-400">({h.weekdayName.slice(0, 3)})</span>
                          <span>– {h.name}</span>
                          {h.isWeekend ? (
                            <span className="text-[10px] font-semibold bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded">
                              savaitgalis
                            </span>
                          ) : (
                            <span className="text-[10px] font-bold bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded">
                              neįskaitoma
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Visual Day-by-Day Calendar Breakdown */}
                {daysByMonth.length > 0 && (
                  <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/50 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-700">
                        Dienų kalendorius (automatinis skirstymas):
                      </span>
                      <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600">
                        <span className="inline-flex items-center gap-1.5">
                          <span className="w-3 h-3 rounded bg-indigo-600 inline-block" />
                          Darbo diena (atostogos)
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <span className="w-3 h-3 rounded bg-slate-200 border border-slate-300 inline-block" />
                          Savaitgalis
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <span className="w-3 h-3 rounded bg-emerald-500 inline-block" />
                          Valstybinė šventė
                        </span>
                      </div>
                    </div>

                    <div className="space-y-3">
                      {daysByMonth.map((group) => (
                        <div key={group.key} className="space-y-1.5">
                          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                            {group.label}
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {group.days.map((d) => {
                              const isHolidayType =
                                d.type === 'holiday' || d.type === 'holiday_weekend';
                              const tooltip = isHolidayType
                                ? `${d.date} (${d.weekdayName}) – Valstybinė šventė: ${d.holidayName} (neįskaitoma į atostogas)`
                                : d.type === 'weekend'
                                ? `${d.date} (${d.weekdayName}) – Savaitgalis (neįskaitomas)`
                                : `${d.date} (${d.weekdayName}) – Darbo diena (įskaitoma kaip 1 d.d. atostogų)`;

                              const styleClass =
                                d.type === 'holiday'
                                  ? 'bg-emerald-500 text-white border-emerald-600 ring-1 ring-emerald-300'
                                  : d.type === 'holiday_weekend'
                                  ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                                  : d.type === 'weekend'
                                  ? 'bg-slate-200/80 text-slate-500 border-slate-300/80'
                                  : 'bg-indigo-600 text-white border-indigo-700';

                              return (
                                <div
                                  key={d.date}
                                  title={tooltip}
                                  className={`w-10 py-1 rounded-lg border text-center select-none transition-transform hover:scale-105 ${styleClass}`}
                                >
                                  <div className="text-[9px] font-semibold opacity-85 leading-none">
                                    {d.weekdayShort}
                                  </div>
                                  <div className="text-xs font-extrabold leading-tight mt-0.5">
                                    {d.dayOfMonth}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>

                    {activeResult.calc.calendarDays > 95 && (
                      <p className="text-[11px] text-slate-500 italic">
                        Kalendoriuje rodomos pirmosios 95 dienos (viso pasirinkta {activeResult.calc.calendarDays} k.d.). Visas skaičiavimas atliktas tiksliai visam laikotarpiui.
                      </p>
                    )}
                  </div>
                )}

                {/* Bottom Action Bar */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                  <div className="text-xs text-slate-500 flex items-center gap-1.5">
                    <Sun className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                    <span>
                      Pagal LR DK 126 str. 3 d., švenčių dienos ir poilsio dienos į kasmetinių atostogų darbo dienas neįskaitomos.
                    </span>
                  </div>

                  <button
                    type="button"
                    id="planner-add-to-used-btn"
                    onClick={handleAddPlannedPeriod}
                    disabled={activeResult.calc.workingDays <= 0}
                    className={`shrink-0 inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer shadow-xs ${
                      addedFeedback
                        ? 'bg-emerald-600 text-white'
                        : 'bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-50'
                    }`}
                  >
                    {addedFeedback ? (
                      <>
                        <Check className="w-4 h-4" />
                        <span>Pridėta prie panaudotų atostogų</span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-4 h-4" />
                        <span>Pridėti prie panaudotų atostogų ({activeResult.calc.workingDays} d.d.)</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            ) : (
              <div className="text-center py-6 bg-slate-50 rounded-xl border border-dashed border-slate-200 text-xs text-slate-500">
                Pasirinkite galiojantį atostogų laikotarpį (pradžios data turi būti ne vėlesnė už pabaigos datą).
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
};
