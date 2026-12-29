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
const deRow = (t: number) => `${t}er-Reihe`
const frRow = (t: number) => `Table de ${t}`
const esRow = (t: number) => `Tabla del ${t}`
const ptRow = (t: number) => `Tabuada do ${t}`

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
  },  de: {
    'tafels-1-10': {
      title: 'Einmaleins 1 bis 10',
      description: 'Malaufgaben, Lückenaufgaben und auf Wunsch Geteiltaufgaben. 2. und 3. Klasse.',
      rowQuestion: 'Welche Reihe?',
      rowLabel: deRow,
      steps: {
        basis: { title: 'Grundlagen wiederholen', note: '1, 2, 5 und 10, dann 3 und 4' },
        omdraaien: { title: 'Umdrehen', note: '6 × 4 kennst du schon als 4 × 6' },
        nieuweTien: { title: 'Die neuen zehn', note: '6 × 6 bis 9 × 9' },
        vleksommen: { title: 'Lückenaufgaben', note: '… × 7 = 56' },
        toetsklaar: { title: 'Testbereit', note: 'Alles durcheinander, schön zügig' },
        deelsommen: { title: 'Geteiltaufgaben', note: '56 : 8 = …' },
      },
    },
    'deelsommen-1-10': {
      title: 'Geteilt 1 bis 10',
      description: 'Teilen durch 1 bis 10, wie 56 : 8. 3. und 4. Klasse.',
      rowQuestion: 'Wodurch möchtest du teilen?',
      rowLabel: (t) => `Geteilt durch ${t}`,
      steps: {
        deelBasis: { title: 'Teilen durch 1, 2, 5 und 10', note: '20 : 5 = …' },
        deelDrieVier: { title: 'Teilen durch 3 und 4', note: '24 : 4 = …' },
        deelNieuw: { title: 'Teilen durch 6 bis 9', note: '56 : 8 = …' },
        deelToetsklaar: { title: 'Testbereit', note: 'Alle Geteiltaufgaben durcheinander, schön zügig' },
      },
    },
    'gemengd-1-10': {
      title: 'Mal und geteilt gemischt',
      description: 'Mal- und Geteiltaufgaben durcheinander, wie 6 × 9 und 54 : 6. Zur Testvorbereitung.',
      rowQuestion: 'Welche Reihe?',
      rowLabel: deRow,
      steps: {
        keerGekend: { title: 'Malaufgaben', note: '6 × 9 = …' },
        deelGekend: { title: 'Geteiltaufgaben', note: '54 : 6 = …' },
        gemengdToetsklaar: { title: 'Testbereit', note: 'Mal und geteilt durcheinander, schön zügig' },
      },
    },
    'tafels-11-12': {
      title: 'Reihen 11 und 12',
      description: 'Die 11er- und 12er-Reihe, mit Zerlegen als Hilfe: 12 × 7 = 10 × 7 + 2 × 7.',
      rowQuestion: 'Welche Reihe?',
      rowLabel: deRow,
      steps: {
        elf: { title: 'Die 11er-Reihe', note: '11 × 4 = 44, 4 × 11 = 44' },
        twaalf: { title: 'Die 12er-Reihe', note: '12 × 7 = 10 × 7 + 2 × 7' },
        groteToetsklaar: { title: 'Testbereit', note: '11 und 12 durcheinander, schön zügig' },
      },
    },
    'tafels-15-20': {
      title: 'Reihen 15 und 20',
      description: 'Die 20er- und 15er-Reihe, praktisch bei der Uhr: 3 × 15 Minuten sind eine Dreiviertelstunde.',
      rowQuestion: 'Welche Reihe?',
      rowLabel: deRow,
      steps: {
        twintig: { title: 'Die 20er-Reihe', note: '4 × 20 ist das Doppelte von 4 × 10' },
        vijftien: { title: 'Die 15er-Reihe', note: '3 × 15 Minuten sind eine Dreiviertelstunde' },
        groteToetsklaar: { title: 'Testbereit', note: '15 und 20 durcheinander, schön zügig' },
      },
    },
    'tafels-11-20': {
      title: 'Reihen 11 bis 20',
      description: 'Alle Reihen von 11 bis 20, wie 13 × 7. Für Fortgeschrittene, mit Zerlegen als Hilfe.',
      rowQuestion: 'Welche Reihe?',
      rowLabel: deRow,
      steps: {
        elfTwaalf: { title: '11 und 12', note: '12 × 7 = 10 × 7 + 2 × 7' },
        vijftienTwintig: { title: '20 und 15', note: '4 × 20 ist das Doppelte von 4 × 10' },
        dertienVeertien: { title: '13 und 14', note: '13 × 7 = 10 × 7 + 3 × 7' },
        zestienZeventien: { title: '16 und 17', note: '16 × 4 = 10 × 4 + 6 × 4' },
        achttienNegentien: { title: '18 und 19', note: '19 × 3 = 10 × 3 + 9 × 3' },
        groteToetsklaar: { title: 'Testbereit', note: 'Alles von 11 bis 20 durcheinander' },
      },
    },
    'tafels-tot-100': {
      title: 'Reihen bis 100',
      description: 'Rechnen mit größeren Zahlen: 10 × 45, 50 × 6 und 25 × 4. Für Fortgeschrittene, mit Zerlegen als Hilfe.',
      rowQuestion: 'Welche Reihe?',
      rowLabel: deRow,
      steps: {
        keerTien: { title: 'Mal zehn', note: '10 × 45: Häng eine 0 an die 45' },
        vijftig: { title: 'Die 50er-Reihe', note: '50 × 6 ist die Hälfte von 100 × 6' },
        vijfentwintig: { title: 'Die 25er-Reihe', note: '25 × 4 = 100, vier Viertel sind ein Ganzes' },
        groteToetsklaar: { title: 'Testbereit', note: 'Alles durcheinander, schön zügig' },
      },
    },
  },
  fr: {
    'tafels-1-10': {
      title: 'Tables de 1 à 10',
      description: 'Multiplications, calculs à trous et, si tu veux, divisions. Du CE1 au CE2.',
      rowQuestion: 'Quelle table ?',
      rowLabel: frRow,
      steps: {
        basis: { title: 'Revoir les bases', note: '1, 2, 5 et 10, puis 3 et 4' },
        omdraaien: { title: 'Retourner', note: 'Tu connais déjà 6 × 4 comme 4 × 6' },
        nieuweTien: { title: 'Les dix nouveaux', note: 'De 6 × 6 à 9 × 9' },
        vleksommen: { title: 'Calculs à trous', note: '… × 7 = 56' },
        toetsklaar: { title: 'Prêt pour le test', note: 'Tout mélangé, bien vite' },
        deelsommen: { title: 'Divisions', note: '56 : 8 = …' },
      },
    },
    'deelsommen-1-10': {
      title: 'Divisions de 1 à 10',
      description: 'Diviser par 1 à 10, comme 56 : 8. Du CE2 au CM1.',
      rowQuestion: 'Par combien veux-tu diviser ?',
      rowLabel: (t) => `Diviser par ${t}`,
      steps: {
        deelBasis: { title: 'Diviser par 1, 2, 5 et 10', note: '20 : 5 = …' },
        deelDrieVier: { title: 'Diviser par 3 et 4', note: '24 : 4 = …' },
        deelNieuw: { title: 'Diviser par 6 à 9', note: '56 : 8 = …' },
        deelToetsklaar: { title: 'Prêt pour le test', note: 'Toutes les divisions mélangées, bien vite' },
      },
    },
    'gemengd-1-10': {
      title: 'Multiplications et divisions',
      description: 'Multiplications et divisions mélangées, comme 6 × 9 et 54 : 6. Pour préparer le test.',
      rowQuestion: 'Quelle table ?',
      rowLabel: frRow,
      steps: {
        keerGekend: { title: 'Multiplications', note: '6 × 9 = …' },
        deelGekend: { title: 'Divisions', note: '54 : 6 = …' },
        gemengdToetsklaar: { title: 'Prêt pour le test', note: 'Multiplications et divisions mélangées, bien vite' },
      },
    },
    'tafels-11-12': {
      title: 'Tables de 11 et 12',
      description: 'Les tables de 11 et 12, en décomposant pour aider : 12 × 7 = 10 × 7 + 2 × 7.',
      rowQuestion: 'Quelle table ?',
      rowLabel: frRow,
      steps: {
        elf: { title: 'La table de 11', note: '11 × 4 = 44, 4 × 11 = 44' },
        twaalf: { title: 'La table de 12', note: '12 × 7 = 10 × 7 + 2 × 7' },
        groteToetsklaar: { title: 'Prêt pour le test', note: '11 et 12 mélangés, bien vite' },
      },
    },
    'tafels-15-20': {
      title: 'Tables de 15 et 20',
      description: "Les tables de 20 et 15, pratiques pour lire l'heure : 3 × 15 minutes font trois quarts d'heure.",
      rowQuestion: 'Quelle table ?',
      rowLabel: frRow,
      steps: {
        twintig: { title: 'La table de 20', note: '4 × 20, c\'est le double de 4 × 10' },
        vijftien: { title: 'La table de 15', note: "3 × 15 minutes font trois quarts d'heure" },
        groteToetsklaar: { title: 'Prêt pour le test', note: '15 et 20 mélangés, bien vite' },
      },
    },
    'tafels-11-20': {
      title: 'Tables de 11 à 20',
      description: 'Toutes les tables de 11 à 20, comme 13 × 7. Pour aller plus loin, en décomposant pour aider.',
      rowQuestion: 'Quelle table ?',
      rowLabel: frRow,
      steps: {
        elfTwaalf: { title: '11 et 12', note: '12 × 7 = 10 × 7 + 2 × 7' },
        vijftienTwintig: { title: '20 et 15', note: '4 × 20, c\'est le double de 4 × 10' },
        dertienVeertien: { title: '13 et 14', note: '13 × 7 = 10 × 7 + 3 × 7' },
        zestienZeventien: { title: '16 et 17', note: '16 × 4 = 10 × 4 + 6 × 4' },
        achttienNegentien: { title: '18 et 19', note: '19 × 3 = 10 × 3 + 9 × 3' },
        groteToetsklaar: { title: 'Prêt pour le test', note: 'Tout de 11 à 20 mélangé' },
      },
    },
    'tafels-tot-100': {
      title: "Tables jusqu'à 100",
      description: 'Calculer avec de plus grands nombres : 10 × 45, 50 × 6 et 25 × 4. Pour aller plus loin, en décomposant pour aider.',
      rowQuestion: 'Quelle table ?',
      rowLabel: frRow,
      steps: {
        keerTien: { title: 'Fois dix', note: '10 × 45 : ajoute un 0 après le 45' },
        vijftig: { title: 'La table de 50', note: '50 × 6, c\'est la moitié de 100 × 6' },
        vijfentwintig: { title: 'La table de 25', note: '25 × 4 = 100, quatre quarts font un tout' },
        groteToetsklaar: { title: 'Prêt pour le test', note: 'Tout mélangé, bien vite' },
      },
    },
  },
  es: {
    'tafels-1-10': {
      title: 'Tablas del 1 al 10',
      description: 'Multiplicaciones, operaciones con hueco y, si quieres, divisiones. De 2.º a 3.º de primaria.',
      rowQuestion: '¿Qué tabla?',
      rowLabel: esRow,
      steps: {
        basis: { title: 'Repasar lo básico', note: '1, 2, 5 y 10, luego 3 y 4' },
        omdraaien: { title: 'Dar la vuelta', note: 'Ya conoces 6 × 4 como 4 × 6' },
        nieuweTien: { title: 'Las diez nuevas', note: 'De 6 × 6 a 9 × 9' },
        vleksommen: { title: 'Operaciones con hueco', note: '… × 7 = 56' },
        toetsklaar: { title: 'Listo para el examen', note: 'Todo mezclado, bien rápido' },
        deelsommen: { title: 'Divisiones', note: '56 : 8 = …' },
      },
    },
    'deelsommen-1-10': {
      title: 'Divisiones del 1 al 10',
      description: 'Dividir entre 1 y 10, como 56 : 8. De 3.º a 4.º de primaria.',
      rowQuestion: '¿Entre cuánto quieres dividir?',
      rowLabel: (t) => `Dividir entre ${t}`,
      steps: {
        deelBasis: { title: 'Dividir entre 1, 2, 5 y 10', note: '20 : 5 = …' },
        deelDrieVier: { title: 'Dividir entre 3 y 4', note: '24 : 4 = …' },
        deelNieuw: { title: 'Dividir entre 6 y 9', note: '56 : 8 = …' },
        deelToetsklaar: { title: 'Listo para el examen', note: 'Todas las divisiones mezcladas, bien rápido' },
      },
    },
    'gemengd-1-10': {
      title: 'Multiplicar y dividir mezclado',
      description: 'Multiplicaciones y divisiones mezcladas, como 6 × 9 y 54 : 6. Para preparar el examen.',
      rowQuestion: '¿Qué tabla?',
      rowLabel: esRow,
      steps: {
        keerGekend: { title: 'Multiplicaciones', note: '6 × 9 = …' },
        deelGekend: { title: 'Divisiones', note: '54 : 6 = …' },
        gemengdToetsklaar: { title: 'Listo para el examen', note: 'Multiplicar y dividir mezclado, bien rápido' },
      },
    },
    'tafels-11-12': {
      title: 'Tablas del 11 y del 12',
      description: 'Las tablas del 11 y del 12, descomponiendo como ayuda: 12 × 7 = 10 × 7 + 2 × 7.',
      rowQuestion: '¿Qué tabla?',
      rowLabel: esRow,
      steps: {
        elf: { title: 'La tabla del 11', note: '11 × 4 = 44, 4 × 11 = 44' },
        twaalf: { title: 'La tabla del 12', note: '12 × 7 = 10 × 7 + 2 × 7' },
        groteToetsklaar: { title: 'Listo para el examen', note: '11 y 12 mezclados, bien rápido' },
      },
    },
    'tafels-15-20': {
      title: 'Tablas del 15 y del 20',
      description: 'Las tablas del 20 y del 15, útiles para leer la hora: 3 × 15 minutos son tres cuartos de hora.',
      rowQuestion: '¿Qué tabla?',
      rowLabel: esRow,
      steps: {
        twintig: { title: 'La tabla del 20', note: '4 × 20 es el doble de 4 × 10' },
        vijftien: { title: 'La tabla del 15', note: '3 × 15 minutos son tres cuartos de hora' },
        groteToetsklaar: { title: 'Listo para el examen', note: '15 y 20 mezclados, bien rápido' },
      },
    },
    'tafels-11-20': {
      title: 'Tablas del 11 al 20',
      description: 'Todas las tablas del 11 al 20, como 13 × 7. Para ir más allá, descomponiendo como ayuda.',
      rowQuestion: '¿Qué tabla?',
      rowLabel: esRow,
      steps: {
        elfTwaalf: { title: '11 y 12', note: '12 × 7 = 10 × 7 + 2 × 7' },
        vijftienTwintig: { title: '20 y 15', note: '4 × 20 es el doble de 4 × 10' },
        dertienVeertien: { title: '13 y 14', note: '13 × 7 = 10 × 7 + 3 × 7' },
        zestienZeventien: { title: '16 y 17', note: '16 × 4 = 10 × 4 + 6 × 4' },
        achttienNegentien: { title: '18 y 19', note: '19 × 3 = 10 × 3 + 9 × 3' },
        groteToetsklaar: { title: 'Listo para el examen', note: 'Todo del 11 al 20 mezclado' },
      },
    },
    'tafels-tot-100': {
      title: 'Tablas hasta 100',
      description: 'Calcular con números más grandes: 10 × 45, 50 × 6 y 25 × 4. Para ir más allá, descomponiendo como ayuda.',
      rowQuestion: '¿Qué tabla?',
      rowLabel: esRow,
      steps: {
        keerTien: { title: 'Por diez', note: '10 × 45: pon un 0 detrás del 45' },
        vijftig: { title: 'La tabla del 50', note: '50 × 6 es la mitad de 100 × 6' },
        vijfentwintig: { title: 'La tabla del 25', note: '25 × 4 = 100, cuatro cuartos son un entero' },
        groteToetsklaar: { title: 'Listo para el examen', note: 'Todo mezclado, bien rápido' },
      },
    },
  },
  pt: {
    'tafels-1-10': {
      title: 'Tabuada do 1 ao 10',
      description: 'Multiplicação, contas com lacuna e, se quiser, divisão. Do 2º ao 3º ano.',
      rowQuestion: 'Qual tabuada?',
      rowLabel: ptRow,
      steps: {
        basis: { title: 'Revisar o básico', note: '1, 2, 5 e 10, depois 3 e 4' },
        omdraaien: { title: 'Inverter', note: 'Você já conhece 6 × 4 como 4 × 6' },
        nieuweTien: { title: 'As dez novas', note: 'De 6 × 6 até 9 × 9' },
        vleksommen: { title: 'Contas com lacuna', note: '… × 7 = 56' },
        toetsklaar: { title: 'Pronto para a prova', note: 'Tudo misturado, bem rápido' },
        deelsommen: { title: 'Divisão', note: '56 : 8 = …' },
      },
    },
    'deelsommen-1-10': {
      title: 'Divisão do 1 ao 10',
      description: 'Dividir por 1 até 10, como 56 : 8. Do 3º ao 4º ano.',
      rowQuestion: 'Por quanto você quer dividir?',
      rowLabel: (t) => `Dividir por ${t}`,
      steps: {
        deelBasis: { title: 'Dividir por 1, 2, 5 e 10', note: '20 : 5 = …' },
        deelDrieVier: { title: 'Dividir por 3 e 4', note: '24 : 4 = …' },
        deelNieuw: { title: 'Dividir por 6 até 9', note: '56 : 8 = …' },
        deelToetsklaar: { title: 'Pronto para a prova', note: 'Todas as divisões misturadas, bem rápido' },
      },
    },
    'gemengd-1-10': {
      title: 'Multiplicação e divisão juntas',
      description: 'Multiplicação e divisão misturadas, como 6 × 9 e 54 : 6. Para se preparar para a prova.',
      rowQuestion: 'Qual tabuada?',
      rowLabel: ptRow,
      steps: {
        keerGekend: { title: 'Multiplicação', note: '6 × 9 = …' },
        deelGekend: { title: 'Divisão', note: '54 : 6 = …' },
        gemengdToetsklaar: { title: 'Pronto para a prova', note: 'Vezes e dividir misturados, bem rápido' },
      },
    },
    'tafels-11-12': {
      title: 'Tabuadas do 11 e do 12',
      description: 'As tabuadas do 11 e do 12, decompondo como ajuda: 12 × 7 = 10 × 7 + 2 × 7.',
      rowQuestion: 'Qual tabuada?',
      rowLabel: ptRow,
      steps: {
        elf: { title: 'A tabuada do 11', note: '11 × 4 = 44, 4 × 11 = 44' },
        twaalf: { title: 'A tabuada do 12', note: '12 × 7 = 10 × 7 + 2 × 7' },
        groteToetsklaar: { title: 'Pronto para a prova', note: '11 e 12 misturados, bem rápido' },
      },
    },
    'tafels-15-20': {
      title: 'Tabuadas do 15 e do 20',
      description: 'As tabuadas do 20 e do 15, úteis para ver as horas: 3 × 15 minutos são três quartos de hora.',
      rowQuestion: 'Qual tabuada?',
      rowLabel: ptRow,
      steps: {
        twintig: { title: 'A tabuada do 20', note: '4 × 20 é o dobro de 4 × 10' },
        vijftien: { title: 'A tabuada do 15', note: '3 × 15 minutos são três quartos de hora' },
        groteToetsklaar: { title: 'Pronto para a prova', note: '15 e 20 misturados, bem rápido' },
      },
    },
    'tafels-11-20': {
      title: 'Tabuadas do 11 ao 20',
      description: 'Todas as tabuadas do 11 ao 20, como 13 × 7. Para ir além, decompondo como ajuda.',
      rowQuestion: 'Qual tabuada?',
      rowLabel: ptRow,
      steps: {
        elfTwaalf: { title: '11 e 12', note: '12 × 7 = 10 × 7 + 2 × 7' },
        vijftienTwintig: { title: '20 e 15', note: '4 × 20 é o dobro de 4 × 10' },
        dertienVeertien: { title: '13 e 14', note: '13 × 7 = 10 × 7 + 3 × 7' },
        zestienZeventien: { title: '16 e 17', note: '16 × 4 = 10 × 4 + 6 × 4' },
        achttienNegentien: { title: '18 e 19', note: '19 × 3 = 10 × 3 + 9 × 3' },
        groteToetsklaar: { title: 'Pronto para a prova', note: 'Tudo do 11 ao 20 misturado' },
      },
    },
    'tafels-tot-100': {
      title: 'Tabuadas até 100',
      description: 'Contas com números maiores: 10 × 45, 50 × 6 e 25 × 4. Para ir além, decompondo como ajuda.',
      rowQuestion: 'Qual tabuada?',
      rowLabel: ptRow,
      steps: {
        keerTien: { title: 'Vezes dez', note: '10 × 45: coloque um 0 depois do 45' },
        vijftig: { title: 'A tabuada do 50', note: '50 × 6 é a metade de 100 × 6' },
        vijfentwintig: { title: 'A tabuada do 25', note: '25 × 4 = 100, quatro moedas de 25 centavos são um real' },
        groteToetsklaar: { title: 'Pronto para a prova', note: 'Tudo misturado, bem rápido' },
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
