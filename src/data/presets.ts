import { EmployeeData, VacationPeriod } from '../types';
import { calculateWorkingDays } from '../utils/holidays';

export interface PresetProfile {
  id: string;
  title: string;
  subtitle: string;
  roleBadge: string;
  data: EmployeeData;
}

function makePresetPeriod(
  id: string,
  startDate: string,
  endDate: string,
  comment?: string,
  workWeek: 5 | 6 = 5
): VacationPeriod {
  const calc = calculateWorkingDays(startDate, endDate, workWeek);
  return {
    id,
    startDate,
    endDate,
    workingDays: calc.workingDays,
    calendarDays: calc.calendarDays,
    comment,
  };
}

export const PRESETS: PresetProfile[] = [
  {
    id: 'teacher_standard',
    title: 'Mokytojas (Pedagogas)',
    subtitle: 'Pradinių klasių ar dalyko mokytojas (40 d.d. norma)',
    roleBadge: '40 d.d. / 5 d.d. sav.',
    data: {
      fullName: 'Rasa Kazlauskaitė',
      position: 'Lietuvių kalbos mokytoja',
      positionType: 'pedagogical',
      workWeek: 5,
      employmentStartDate: '2023-09-01',
      calculationDate: '2026-09-04',
      tenureYearsInSchool: 3,
      addTenureDays: false,
      customTenureBonusDays: 0,
      customAnnualDays: 40,
      calcMode: 'from_start',
      nonAccrualPeriods: [],
      useManualUsedDays: false,
      vacationPeriods: [
        makePresetPeriod('v1', '2024-07-01', '2024-08-14', 'Vasaros atostogos 2024 m.'),
        makePresetPeriod('v2', '2024-10-28', '2024-11-03', 'Rudens mokinių atostogų metu'),
        makePresetPeriod('v3', '2025-07-01', '2025-08-14', 'Vasaros atostogos 2025 m.'),
      ],
      dailyVdu: 85.0,
      monthlySalary: 1850,
    },
  },
  {
    id: 'teacher_tenure',
    title: 'Mokytojas su stažu Antakalnyje',
    subtitle: '14 m. stažas progimnazijoje (+3 d.d. už DK 138 str. 2 d.)',
    roleBadge: '43 d.d. norma',
    data: {
      fullName: 'Vytautas Antanaitis',
      position: 'Matematikos mokytojas ekspertas',
      positionType: 'pedagogical',
      workWeek: 5,
      employmentStartDate: '2022-09-01',
      calculationDate: '2026-09-04',
      tenureYearsInSchool: 14,
      addTenureDays: true,
      customTenureBonusDays: 3,
      customAnnualDays: 40,
      calcMode: 'from_start',
      nonAccrualPeriods: [],
      useManualUsedDays: true,
      manualUsedDays: 110,
      vacationPeriods: [],
      dailyVdu: 105.0,
      monthlySalary: 2300,
    },
  },
  {
    id: 'specialist_vpa',
    title: 'Logopedas / Švietimo pagalbos spec.',
    subtitle: 'Turėtos vaiko priežiūros atostogos (VPA periodas)',
    roleBadge: '40 d.d. + VPA',
    data: {
      fullName: 'Elena Norkutė',
      position: 'Logopedė',
      positionType: 'pedagogical',
      workWeek: 5,
      employmentStartDate: '2022-09-01',
      calculationDate: '2026-09-04',
      tenureYearsInSchool: 4,
      addTenureDays: false,
      customTenureBonusDays: 0,
      customAnnualDays: 40,
      calcMode: 'from_start',
      nonAccrualPeriods: [
        {
          id: 'na1',
          startDate: '2023-11-01',
          endDate: '2024-10-31',
          reason: 'vpa',
          description: 'Vaiko priežiūros atostogos (1 metai)',
          calendarDays: 366,
        },
      ],
      useManualUsedDays: false,
      vacationPeriods: [
        makePresetPeriod('v_vpa1', '2023-07-03', '2023-08-11', 'Prieš VPA'),
        makePresetPeriod('v_vpa2', '2025-07-01', '2025-08-08', 'Po grįžimo iš VPA'),
      ],
      dailyVdu: 82.0,
      monthlySalary: 1750,
    },
  },
  {
    id: 'admin_staff',
    title: 'Aptarnaujantis personalas / IT',
    subtitle: 'Standartinė 20 d.d. kasmetinių atostogų norma',
    roleBadge: '20 d.d. norma',
    data: {
      fullName: 'Gintaras Petrauskas',
      position: 'IT sistemų administratorius',
      positionType: 'non_pedagogical',
      workWeek: 5,
      employmentStartDate: '2024-01-15',
      calculationDate: '2026-09-04',
      tenureYearsInSchool: 2,
      addTenureDays: false,
      customTenureBonusDays: 0,
      customAnnualDays: 20,
      calcMode: 'from_start',
      nonAccrualPeriods: [],
      useManualUsedDays: false,
      vacationPeriods: [
        makePresetPeriod('adm_v1', '2024-08-05', '2024-08-23', 'Vasaros atostogos'),
        makePresetPeriod('adm_v2', '2025-02-17', '2025-02-21', 'Žiemos atostogos'),
        makePresetPeriod('adm_v3', '2025-07-14', '2025-08-01', 'Vasaros atostogos'),
      ],
      dailyVdu: 70.0,
      monthlySalary: 1500,
    },
  },
];
