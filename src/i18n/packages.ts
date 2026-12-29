import type { Locale, PackageId, PracticePackage } from '../engine'

export interface PackageText {
  title: string
  description: string
  rowQuestion: string
  rowLabel: (table: number) => string
  /** Titel en uitleg per stap van het leerpad, op id. */
  steps: Record<string, { title: string; note: string }>
}

const timesTable = (t: number) => `${t} times table`

/** Vertalingen van de oefenpakketten. Het Nederlands staat in de engine zelf. */
const TRANSLATIONS: Partial<Record<Locale, Record<PackageId, PackageText>>> = {
  en: {
    'tafels-1-10': {
      title: 'Tables 1 to 10',
      description: 'Multiplication, missing number sums and, if you like, division. Ages 7 to 9.',
      rowQuestion: 'Which table?',
      rowLabel: timesTable,
      steps: {
        basis: { title: 'Basics again', note: '1, 2, 5 and 10, then 3 and 4' },
        omdraaien: { title: 'Turn it around', note: 'You already know 6 × 4 as 4 × 6' },
        nieuweTien: { title: 'The new ten', note: '6 × 6 up to 9 × 9' },
        vleksommen: { title: 'Missing numbers', note: '… × 7 = 56' },
        toetsklaar: { title: 'Test ready', note: 'All mixed up, nice and quick' },
        deelsommen: { title: 'Division', note: '56 : 8 = …' },
      },
    },
    'deelsommen-1-10': {
      title: 'Division 1 to 10',
      description: 'Dividing by 1 up to 10, like 56 : 8. Ages 8 to 10.',
      rowQuestion: 'What do you want to divide by?',
      rowLabel: (t) => `Divide by ${t}`,
      steps: {
        deelBasis: { title: 'Divide by 1, 2, 5 and 10', note: '20 : 5 = …' },
        deelDrieVier: { title: 'Divide by 3 and 4', note: '24 : 4 = …' },
        deelNieuw: { title: 'Divide by 6 up to 9', note: '56 : 8 = …' },
        deelToetsklaar: { title: 'Test ready', note: 'All division sums mixed up, nice and quick' },
      },
    },
    'gemengd-1-10': {
      title: 'Mixed times and divide',
      description: 'Multiplication and division mixed, like 6 × 9 and 54 : 6. To prepare for the test.',
      rowQuestion: 'Which table?',
      rowLabel: timesTable,
      steps: {
        keerGekend: { title: 'Multiplication', note: '6 × 9 = …' },
        deelGekend: { title: 'Division', note: '54 : 6 = …' },
        gemengdToetsklaar: { title: 'Test ready', note: 'Times and divide mixed up, nice and quick' },
      },
    },
    'tafels-11-12': {
      title: 'Tables 11 and 12',
      description: 'The 11 and 12 times tables, with splitting as help: 12 × 7 = 10 × 7 + 2 × 7.',
      rowQuestion: 'Which table?',
      rowLabel: timesTable,
      steps: {
        elf: { title: 'The 11 times table', note: '11 × 4 = 44, 4 × 11 = 44' },
        twaalf: { title: 'The 12 times table', note: '12 × 7 = 10 × 7 + 2 × 7' },
        groteToetsklaar: { title: 'Test ready', note: '11 and 12 mixed up, nice and quick' },
      },
    },
    'tafels-15-20': {
      title: 'Tables 15 and 20',
      description: 'The 20 and 15 times tables, handy for telling the time: 3 × 15 minutes is three quarters of an hour.',
      rowQuestion: 'Which table?',
      rowLabel: timesTable,
      steps: {
        twintig: { title: 'The 20 times table', note: '4 × 20 is double 4 × 10' },
        vijftien: { title: 'The 15 times table', note: '3 × 15 minutes is three quarters of an hour' },
        groteToetsklaar: { title: 'Test ready', note: '15 and 20 mixed up, nice and quick' },
      },
    },
    'tafels-11-20': {
      title: 'Tables 11 to 20',
      description: 'All tables from 11 up to 20, like 13 × 7. Extra challenge, with splitting as help.',
      rowQuestion: 'Which table?',
      rowLabel: timesTable,
      steps: {
        elfTwaalf: { title: '11 and 12', note: '12 × 7 = 10 × 7 + 2 × 7' },
        vijftienTwintig: { title: '20 and 15', note: '4 × 20 is double 4 × 10' },
        dertienVeertien: { title: '13 and 14', note: '13 × 7 = 10 × 7 + 3 × 7' },
        zestienZeventien: { title: '16 and 17', note: '16 × 4 = 10 × 4 + 6 × 4' },
        achttienNegentien: { title: '18 and 19', note: '19 × 3 = 10 × 3 + 9 × 3' },
        groteToetsklaar: { title: 'Test ready', note: 'Everything from 11 up to 20 mixed up' },
      },
    },
    'tafels-tot-100': {
      title: 'Tables up to 100',
      description: 'Working with bigger numbers: 10 × 45, 50 × 6 and 25 × 4. Extra challenge, with splitting as help.',
      rowQuestion: 'Which table?',
      rowLabel: timesTable,
      steps: {
        keerTien: { title: 'Times ten', note: '10 × 45: put a 0 after the 45' },
        vijftig: { title: 'The 50 times table', note: '50 × 6 is half of 100 × 6' },
        vijfentwintig: { title: 'The 25 times table', note: '25 × 4 = 100, four quarters make a whole' },
        groteToetsklaar: { title: 'Test ready', note: 'All mixed up, nice and quick' },
      },
    },
  },
}

/** De teksten van een pakket in de gekozen taal. Zonder vertaling de Nederlandse uit de engine. */
export function packageText(pkg: PracticePackage, locale: Locale): PackageText {
  const translated = TRANSLATIONS[locale]?.[pkg.id]
  if (translated) return translated
  return {
    title: pkg.title,
    description: pkg.description,
    rowQuestion: pkg.rowQuestion,
    rowLabel: pkg.rowLabel,
    steps: Object.fromEntries(pkg.path.map((s) => [s.id, { title: s.title, note: s.note }])),
  }
}
