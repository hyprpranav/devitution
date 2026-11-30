import type { StudentProfile, Subject } from '../types';

type Board = NonNullable<StudentProfile['boardSyllabus']>;

export interface StudentSubjectOption {
  value: string;
  name: string;
  required?: boolean;
}

export interface StudentSubjectGroup {
  name: string;
  category: string;
  subjects: string[];
}

const tamilNaduHigherSecondaryGroups: StudentSubjectGroup[] = [
  { name: 'Bio-Maths (Physics, Chemistry, Biology, Mathematics)', category: 'Science / Biology', subjects: ['Physics', 'Chemistry', 'Biology', 'Mathematics'] },
  { name: 'Computer Science with Mathematics', category: 'Science / Biology', subjects: ['Physics', 'Chemistry', 'Computer Science', 'Mathematics'] },
  { name: 'Biology with Computer Science', category: 'Science / Biology', subjects: ['Physics', 'Chemistry', 'Biology', 'Computer Science'] },
  { name: 'Botany and Zoology', category: 'Science / Biology', subjects: ['Physics', 'Chemistry', 'Botany', 'Zoology'] },
  { name: 'Biology with Microbiology', category: 'Science / Biology', subjects: ['Physics', 'Chemistry', 'Biology', 'Microbiology'] },
  { name: 'Biology with Biochemistry', category: 'Science / Biology', subjects: ['Physics', 'Chemistry', 'Biology', 'Biochemistry'] },
  { name: 'Biology with Home Science', category: 'Science / Biology', subjects: ['Physics', 'Chemistry', 'Biology', 'Home Science'] },
  { name: 'Biology with Nutrition and Dietetics', category: 'Science / Biology', subjects: ['Physics', 'Chemistry', 'Biology', 'Nutrition and Dietetics'] },
  { name: 'Mathematics with Statistics', category: 'Science / Biology', subjects: ['Physics', 'Chemistry', 'Mathematics', 'Statistics'] },
  { name: 'Mathematics with Home Science', category: 'Science / Biology', subjects: ['Physics', 'Chemistry', 'Mathematics', 'Home Science'] },
  { name: 'Commerce with Business Mathematics', category: 'Commerce / Business', subjects: ['Commerce', 'Accountancy', 'Economics', 'Business Mathematics and Statistics'] },
  { name: 'Commerce with Computer Applications', category: 'Commerce / Business', subjects: ['Commerce', 'Accountancy', 'Economics', 'Computer Applications'] },
  { name: 'Commerce with Computer Science', category: 'Commerce / Business', subjects: ['Commerce', 'Accountancy', 'Economics', 'Computer Science'] },
  { name: 'Commerce with Statistics', category: 'Commerce / Business', subjects: ['Commerce', 'Accountancy', 'Economics', 'Statistics'] },
  { name: 'Commerce with Geography', category: 'Commerce / Business', subjects: ['Commerce', 'Accountancy', 'Economics', 'Geography'] },
  { name: 'Humanities: History, Economics, Geography and Political Science', category: 'Humanities / Arts', subjects: ['History', 'Economics', 'Geography', 'Political Science'] },
  { name: 'Humanities: History, Economics, Geography and Sociology', category: 'Humanities / Arts', subjects: ['History', 'Economics', 'Geography', 'Sociology'] },
  { name: 'Humanities: History, Economics, Political Science and Psychology', category: 'Humanities / Arts', subjects: ['History', 'Economics', 'Political Science', 'Psychology'] },
  { name: 'Humanities: Geography, Economics, Political Science and Sociology', category: 'Humanities / Arts', subjects: ['Geography', 'Economics', 'Political Science', 'Sociology'] },
  { name: 'Vocational: Agriculture (school-offered combination)', category: 'Vocational / Technical', subjects: ['Agriculture', 'Crop Production', 'Agricultural Science', 'Practical Training'] },
  { name: 'Vocational: Nursing and Health (school-offered combination)', category: 'Vocational / Technical', subjects: ['Nursing', 'Biology', 'Health Science', 'Practical Training'] },
  { name: 'Vocational: Computer Applications and Auditing', category: 'Vocational / Technical', subjects: ['Commerce', 'Accountancy', 'Computer Applications', 'Auditing'] },
  { name: 'Vocational: Mechanical Engineering (school-offered combination)', category: 'Vocational / Technical', subjects: ['Mathematics', 'Basic Mechanical Engineering', 'Computer Technology', 'Mechanical Engineering Practical'] },
  { name: 'Vocational: Electrical Engineering (school-offered combination)', category: 'Vocational / Technical', subjects: ['Mathematics', 'Basic Electrical Engineering', 'Computer Technology', 'Electrical Engineering Practical'] },
  { name: 'Vocational: Electronics (school-offered combination)', category: 'Vocational / Technical', subjects: ['Mathematics', 'Basic Electronics', 'Computer Technology', 'Electronics Practical'] },
  { name: 'Vocational: Civil Engineering (school-offered combination)', category: 'Vocational / Technical', subjects: ['Mathematics', 'Basic Civil Engineering', 'Computer Technology', 'Civil Engineering Practical'] },
  { name: 'Vocational: Automobile Engineering (school-offered combination)', category: 'Vocational / Technical', subjects: ['Mathematics', 'Automobile Engineering', 'Computer Technology', 'Automobile Engineering Practical'] },
  { name: 'Vocational: Textile Technology (school-offered combination)', category: 'Vocational / Technical', subjects: ['Mathematics', 'Textile Technology', 'Computer Technology', 'Textile Technology Practical'] },
  { name: 'Vocational: Office Management (school-offered combination)', category: 'Vocational / Technical', subjects: ['Commerce', 'Accountancy', 'Office Management and Secretaryship', 'Computer Applications'] },
];

const cbseHigherSecondaryGroups: StudentSubjectGroup[] = [
  { name: 'Science (Physics, Chemistry and Mathematics)', category: 'Science', subjects: ['Physics', 'Chemistry', 'Mathematics', 'Computer Science', 'Informatics Practices', 'Engineering Graphics'] },
  { name: 'Science (Physics, Chemistry and Biology)', category: 'Science', subjects: ['Physics', 'Chemistry', 'Biology', 'Biotechnology', 'Psychology', 'Physical Education'] },
  { name: 'Science (Physics, Chemistry, Mathematics and Biology)', category: 'Science', subjects: ['Physics', 'Chemistry', 'Mathematics', 'Biology', 'Computer Science', 'Informatics Practices'] },
  { name: 'Commerce with Mathematics', category: 'Commerce', subjects: ['Accountancy', 'Business Studies', 'Economics', 'Mathematics', 'Applied Mathematics', 'Entrepreneurship'] },
  { name: 'Commerce without Mathematics', category: 'Commerce', subjects: ['Accountancy', 'Business Studies', 'Economics', 'Entrepreneurship', 'Marketing', 'Physical Education'] },
  { name: 'Humanities / Arts', category: 'Humanities / Arts', subjects: ['History', 'Political Science', 'Geography', 'Economics', 'Psychology', 'Sociology', 'Legal Studies', 'Fine Arts'] },
  { name: 'Vocational / Skill-based (school-offered combination)', category: 'Vocational / Skill-based', subjects: ['Information Technology', 'Artificial Intelligence', 'Data Science', 'Marketing', 'Retail', 'Health Care'] },
];

const iscHigherSecondaryGroups: StudentSubjectGroup[] = [
  { name: 'ISC Science (school-offered combination)', category: 'Science', subjects: ['Physics', 'Chemistry', 'Mathematics', 'Biology', 'Computer Science', 'Biotechnology', 'Psychology'] },
  { name: 'ISC Commerce (school-offered combination)', category: 'Commerce', subjects: ['Accounts', 'Commerce', 'Economics', 'Business Studies', 'Mathematics', 'Computer Science'] },
  { name: 'ISC Humanities / Arts (school-offered combination)', category: 'Humanities / Arts', subjects: ['History', 'Geography', 'Political Science', 'Economics', 'Psychology', 'Sociology', 'Art'] },
  { name: 'ISC Vocational / Skill-based (school-offered combination)', category: 'Vocational / Skill-based', subjects: ['Computer Applications', 'Environmental Science', 'Physical Education', 'Skill Subject'] },
];

const classSubjects = (
  board: Board,
  classNumber: number
): string[] => {
  if (classNumber >= 11) return [];

  if (board === 'CBSE') {
    if (classNumber <= 2) {
      return ['English', 'Hindi / Second Language', 'Tamil', 'Other Second Language', 'Mathematics', 'Environmental Studies', 'Computer / ICT', 'Art Education', 'Health and Physical Education'];
    }
    if (classNumber <= 5) {
      return ['English', 'Hindi / Second Language', 'Tamil', 'Other Second Language', 'Mathematics', 'Environmental Studies', 'Science', 'Social Science', 'Computer / ICT', 'Art Education', 'Health and Physical Education'];
    }
    if (classNumber <= 8) {
      return ['English / Language 1', 'Hindi / Language 2', 'Tamil', 'Additional Language', 'Mathematics', 'Science', 'Social Science', 'Computer / Skill Education', 'Art Education', 'Health and Physical Education', 'Work Education'];
    }
    return ['English / Language 1', 'Hindi / Language 2', 'Tamil', 'Additional Language / Skill Subject', 'Mathematics (Basic or Standard)', 'Science', 'Social Science', 'Computer / Skill Education', 'Art Education', 'Health and Physical Education'];
  }

  if (board === 'ICSE') {
    if (classNumber <= 5) {
      return ['English', 'Tamil', 'Second Language (school-offered)', 'Mathematics', 'Environmental Studies', 'Computer Studies', 'Art Education', 'Physical Education'];
    }
    return ['English', 'Tamil', 'Second Language (school-offered)', 'Mathematics', 'Science', 'History and Civics', 'Geography', 'Computer Studies', 'Art Education', 'Physical Education', 'Third Language / Skill Subject (school-offered)'];
  }

  if (classNumber <= 2) {
    return ['Tamil', 'English', 'Mathematics', 'Environmental Studies', 'Computer / ICT (school-offered)', 'Art Education', 'Physical Education'];
  }
  if (classNumber <= 5) {
    return ['Tamil', 'English', 'Mathematics', 'Environmental Studies', 'Science', 'Social Science', 'Computer / ICT (school-offered)', 'Art Education', 'Physical Education'];
  }
  if (classNumber <= 8) {
    return ['Tamil', 'English', 'Mathematics', 'Science', 'Social Science', 'Additional Language (school-offered)', 'Computer / ICT', 'Art / Work Education', 'Physical Education'];
  }
  return ['Tamil', 'English', 'Mathematics', 'Science', 'Social Science', 'Additional Language / Skill Subject (school-offered)', 'Computer / ICT', 'Art Education', 'Physical Education'];
};

const classNumberFrom = (value: string): number | undefined => {
  const match = value.match(/\d+/);
  return match ? Number(match[0]) : undefined;
};

const normalizeName = (value: string): string => {
  const primaryName = value.split('(')[0].split('/')[0].trim();
  const normalized = primaryName.toLowerCase().replace(/[^a-z0-9]/g, '');
  return normalized === 'maths' || normalized === 'math'
    ? 'mathematics'
    : normalized;
};

const findGroup = (
  groups: StudentSubjectGroup[],
  groupName: string | undefined
): StudentSubjectGroup | undefined => {
  const exactMatch = groups.find((group) => group.name === groupName);
  if (exactMatch || !groupName) return exactMatch;

  const legacyName = groupName.toLowerCase();
  if (legacyName.includes('bio-maths')) {
    return groups.find((group) => group.name.startsWith('Bio-Maths')) ??
      groups.find((group) => group.name.includes('Mathematics and Biology')) ??
      groups.find((group) => group.category === 'Science');
  }
  if (legacyName.includes('computer-maths')) {
    return groups.find((group) => group.name === 'Computer Science with Mathematics') ??
      groups.find((group) => group.name.includes('Physics, Chemistry and Mathematics')) ??
      groups.find((group) => group.category === 'Science');
  }
  if (legacyName.includes('pure science')) {
    return groups.find((group) => group.name === 'Botany and Zoology') ??
      groups.find((group) => group.category === 'Science');
  }
  if (legacyName.includes('commerce with business maths')) {
    return groups.find((group) => group.name === 'Commerce with Business Mathematics') ??
      groups.find((group) => group.name === 'Commerce with Mathematics') ??
      groups.find((group) => group.category === 'Commerce');
  }
  if (legacyName.includes('commerce with computer applications')) {
    return groups.find((group) => group.name === 'Commerce with Computer Applications') ??
      groups.find((group) => group.category === 'Commerce');
  }
  if (legacyName.includes('arts') || legacyName.includes('humanities')) {
    return groups.find((group) => group.category === 'Humanities / Arts');
  }
  return undefined;
};

export const isHigherSecondaryClass = (studyingClass: string): boolean => {
  const classNumber = classNumberFrom(studyingClass);
  return classNumber === 11 || classNumber === 12;
};

export const getStudentSubjectGroups = (
  studyingClass: string,
  board: Board | undefined
): StudentSubjectGroup[] => {
  if (!isHigherSecondaryClass(studyingClass) || !board) return [];
  if (board === 'Tamil Nadu State Board' || board === 'Matriculation') {
    return tamilNaduHigherSecondaryGroups;
  }
  return board === 'CBSE' ? cbseHigherSecondaryGroups : iscHigherSecondaryGroups;
};

export const isTamilNaduHigherSecondary = (
  studyingClass: string,
  board: Board | undefined
): boolean =>
  isHigherSecondaryClass(studyingClass) &&
  (board === 'Tamil Nadu State Board' || board === 'Matriculation');

export const getStudentSubjectOptions = (
  studyingClass: string,
  board: Board | undefined,
  groupName: string | undefined,
  curriculumSubjects: Subject[]
): StudentSubjectOption[] => {
  const classNumber = classNumberFrom(studyingClass);
  if (!classNumber || !board) return [];

  const classCatalogue = classSubjects(board, classNumber);
  const groups = getStudentSubjectGroups(studyingClass, board);
  const selectedGroup = findGroup(groups, groupName);
  let names: string[];
  let requiredNames: string[] = [];

  if (isTamilNaduHigherSecondary(studyingClass, board)) {
    if (!selectedGroup) return [];
    names = ['English', 'Tamil', 'Other permitted Part I language (confirm with school)', ...selectedGroup.subjects];
    requiredNames = ['English', ...selectedGroup.subjects];
  } else if (isHigherSecondaryClass(studyingClass)) {
    if (!selectedGroup) return [];
    names = ['English', 'Hindi / Second Language', 'Tamil / Other Language', ...selectedGroup.subjects];
    requiredNames = ['English'];
  } else {
    names = classCatalogue;
  }

  const relevantSubjects = curriculumSubjects.filter(
    (subject) => classNumberFrom(subject.studyingClass) === classNumber
  );
  const matchingOption = (name: string): Subject | undefined =>
    relevantSubjects.find((subject) => normalizeName(subject.name) === normalizeName(name));
  const options: StudentSubjectOption[] = names.map((name) => {
    const subject = matchingOption(name);
    return {
      value: subject?.id ?? name,
      name,
      required: requiredNames.includes(name),
    };
  });
  const representedIds = new Set(options.map((option) => option.value));

  relevantSubjects.forEach((subject) => {
    if (!representedIds.has(subject.id) && !options.some((option) => normalizeName(option.name) === normalizeName(subject.name))) {
      options.push({ value: subject.id, name: subject.name });
    }
  });

  return options;
};

export const getEnrolledSubjectRecords = (
  student: StudentProfile | undefined,
  subjects: Subject[]
): Subject[] => {
  if (!student) return [];

  const seen = new Set<string>();
  const enrolledValues = Array.isArray(student.enrolledSubjects)
    ? student.enrolledSubjects
    : [];
  return enrolledValues.flatMap((enrolledValue) => {
    const subject =
      subjects.find((item) => item.id === enrolledValue || item.name === enrolledValue) ??
      (enrolledValue.trim()
        ? {
            id: enrolledValue,
            name: enrolledValue,
            code: '',
            studyingClass: student.studyingClass,
            description: '',
            color: '',
            chaptersCount: 0,
          }
        : undefined);
    if (!subject || seen.has(subject.id)) return [];
    seen.add(subject.id);
    return [subject];
  });
};
