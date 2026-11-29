// ONE list used by the register form, teacher course form, settings pages and filters.
// Students only see a course when their department AND semester equal the course's,
// so every form must offer exactly the same values.

export const DEPARTMENTS = [
  { value: "CSE", label: "Computer Science & Engineering (CSE)" },
  { value: "EEE", label: "Electrical & Electronic Engineering (EEE)" },
  { value: "BBA", label: "Business Administration (BBA)" },
  { value: "SWE", label: "Software Engineering (SWE)" },
  { value: "Data Science", label: "Data Science" },
  { value: "Civil", label: "Civil Engineering" },
  { value: "English", label: "English" },
  { value: "Law", label: "Law" },
];

export const SEMESTERS = ["Spring 2026", "Summer 2026", "Fall 2026", "Spring 2027"];
