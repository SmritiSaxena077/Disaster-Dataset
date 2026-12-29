export const DATASET_COLUMNS = [
  'student_id',
  'age',
  'gender',
  'study_hours',
  'attendance_pct',
  'previous_score',
  'internet_access',
  'exam_date',
  'city',
  'remarks'
];

/**
 * Synthetic student-performance dataset:
 * - Exactly 30 records
 * - Exactly 10 columns
 * - 2 completely clean columns: student_id, previous_score
 * - 8 deliberately corrupted/issue columns (one distinct issue type per column)
 */
export const INITIAL_DATASET = [
  {
    student_id: 'STU-1001',
    age: 19,
    gender: 'Male',
    study_hours: 4.5,
    attendance_pct: 92,
    previous_score: 78,
    internet_access: 'Yes',
    exam_date: '2026-03-14',
    city: 'Mumbai',
    remarks: 'Prefers evening study sessions'
  },
  {
    student_id: 'STU-1002',
    age: 20,
    gender: 'female',
    study_hours: 6.0,
    attendance_pct: 88,
    previous_score: 84,
    internet_access: 'Y',
    exam_date: '14/03/2026',
    city: 'Bengaluru',
    remarks: 'Submitted assignment early'
  },
  {
    student_id: 'STU-1003',
    age: 18,
    gender: 'MALE',
    study_hours: -2.5,
    attendance_pct: 81,
    previous_score: 69,
    internet_access: 'No',
    exam_date: '2026-03-14',
    city: 'Pune',
    remarks: 'Needs extra coffee before labs'
  },
  {
    student_id: 'STU-1004',
    age: null,
    gender: 'Female',
    study_hours: 5.0,
    attendance_pct: 95,
    previous_score: 88,
    internet_access: 'yes',
    exam_date: '03-15-2026',
    city: 'Delhi',
    remarks: 'Participates in coding club'
  },
  {
    student_id: 'STU-1005',
    age: 21,
    gender: 'mAle',
    study_hours: 3.5,
    attendance_pct: 114,
    previous_score: 72,
    internet_access: 'N',
    exam_date: '15 Mar 2026',
    city: 'Chennai',
    remarks: 'Commutes by metro daily'
  },
  {
    student_id: 'STU-1006',
    age: 22,
    gender: 'Female',
    study_hours: 7.0,
    attendance_pct: 91,
    previous_score: 91,
    internet_access: 'Yes',
    exam_date: '2026/03/15',
    city: 'Hyderabad',
    remarks: 'Neat handwritten notes'
  },
  {
    student_id: 'STU-1007',
    age: 19,
    gender: 'male',
    study_hours: 2.5,
    attendance_pct: 74,
    previous_score: 64,
    internet_access: 'no',
    exam_date: '2026-03-16',
    city: 'Kolkata',
    remarks: 'Borrowed scientific calculator'
  },
  {
    student_id: 'STU-1008',
    age: 20,
    gender: 'FEMALE',
    study_hours: 5.5,
    attendance_pct: 86,
    previous_score: 80,
    internet_access: 'Yes',
    exam_date: '16/03/2026',
    city: 'Jaipur',
    remarks: 'Sits in front row'
  },
  {
    student_id: 'STU-1009',
    age: 23,
    gender: 'Male',
    study_hours: -1.5,
    attendance_pct: 79,
    previous_score: 75,
    internet_access: 'Y',
    exam_date: '03-17-2026',
    city: 'Ahmedabad',
    remarks: 'Enjoys group revision'
  },
  {
    student_id: 'STU-1010',
    age: 18,
    gender: 'Female',
    study_hours: 6.5,
    attendance_pct: 119,
    previous_score: 82,
    internet_access: 'Yes',
    exam_date: '17 Mar 2026',
    city: 'Mumbai',
    remarks: 'Attended workshop last week'
  },
  {
    student_id: 'STU-1011',
    age: null,
    gender: 'male',
    study_hours: 4.0,
    attendance_pct: 83,
    previous_score: 71,
    internet_access: 'No',
    exam_date: '2026-03-17',
    city: 'Pune',
    remarks: 'Plays chess during break'
  },
  {
    student_id: 'STU-1012',
    age: 21,
    gender: 'FeMaLe',
    study_hours: 8.0,
    attendance_pct: 97,
    previous_score: 94,
    internet_access: 'yes',
    exam_date: '2026/03/18',
    city: 'Bengaluru',
    remarks: 'Topped mock quiz'
  },
  {
    student_id: 'STU-1013',
    age: 20,
    gender: 'Male',
    study_hours: 3.0,
    attendance_pct: 68,
    previous_score: 61,
    internet_access: 'N',
    exam_date: '18/03/2026',
    city: 'Delhi',
    remarks: 'Prefers printed handouts'
  },
  {
    student_id: 'STU-1014',
    age: 19,
    gender: 'Female',
    study_hours: 5.5,
    attendance_pct: 90,
    previous_score: 85,
    internet_access: 'Yes',
    exam_date: '2026-03-18',
    city: 'Chennai',
    remarks: 'Always arrives 10 mins early'
  },
  {
    student_id: 'STU-1015',
    age: 22,
    gender: 'MALE',
    study_hours: 4.5,
    attendance_pct: 108,
    previous_score: 77,
    internet_access: 'no',
    exam_date: '03-19-2026',
    city: 'Hyderabad',
    remarks: 'Uses dark mode IDE'
  },
  {
    student_id: 'STU-1016',
    age: 20,
    gender: 'female',
    study_hours: 6.0,
    attendance_pct: 89,
    previous_score: 83,
    internet_access: 'Yes',
    exam_date: '19 Mar 2026',
    city: 'Kolkata',
    remarks: 'Asked insightful question'
  },
  {
    student_id: 'STU-1017',
    age: 18,
    gender: 'Male',
    study_hours: -4.0,
    attendance_pct: 76,
    previous_score: 67,
    internet_access: 'Y',
    exam_date: '2026-03-19',
    city: 'Jaipur',
    remarks: 'Forgot pen once'
  },
  {
    student_id: 'STU-1018',
    age: 21,
    gender: 'Female',
    study_hours: 7.5,
    attendance_pct: 93,
    previous_score: 89,
    internet_access: 'Yes',
    exam_date: '2026/03/20',
    city: 'Mumbai',
    remarks: 'Volunteers for lab setup'
  },
  {
    student_id: 'STU-1019',
    age: null,
    gender: 'mAle',
    study_hours: 3.5,
    attendance_pct: 71,
    previous_score: 66,
    internet_access: 'No',
    exam_date: '20/03/2026',
    city: 'Ahmedabad',
    remarks: 'Reads sci-fi novels'
  },
  {
    student_id: 'STU-1020',
    age: 24,
    gender: 'Female',
    study_hours: 5.0,
    attendance_pct: 84,
    previous_score: 79,
    internet_access: 'yes',
    exam_date: '2026-03-20',
    city: 'Pune',
    remarks: 'Color-codes flashcards'
  },
  {
    student_id: 'STU-1021',
    age: 19,
    gender: 'Male',
    study_hours: 4.0,
    attendance_pct: 80,
    previous_score: 74,
    internet_access: 'N',
    exam_date: '03-21-2026',
    city: 'Bengaluru',
    remarks: 'Drinks green tea'
  },
  {
    student_id: 'STU-1022',
    age: 20,
    gender: 'FEMALE',
    study_hours: 8.5,
    attendance_pct: 96,
    previous_score: 95,
    internet_access: 'Yes',
    exam_date: '21 Mar 2026',
    city: 'Delhi',
    remarks: 'Mentors junior peers'
  },
  {
    student_id: 'STU-1023',
    age: 22,
    gender: 'male',
    study_hours: 2.0,
    attendance_pct: 62,
    previous_score: 54,
    internet_access: 'No',
    exam_date: '2026-03-21',
    city: 'Chennai',
    remarks: 'Prefers audio summaries'
  },
  {
    student_id: 'STU-1024',
    age: 19,
    gender: 'Female',
    study_hours: 5.0,
    attendance_pct: 87,
    previous_score: 81,
    internet_access: 'Y',
    exam_date: '22/03/2026',
    city: 'Hyderabad',
    remarks: 'Active on study forum'
  },
  {
    student_id: 'STU-1025',
    age: 21,
    gender: 'Male',
    study_hours: 6.5,
    attendance_pct: 91,
    previous_score: 86,
    internet_access: 'Yes',
    exam_date: '2026/03/22',
    city: 'Kolkata',
    remarks: 'Completed bonus exercises'
  },
  {
    student_id: 'STU-1026',
    age: null,
    gender: 'female',
    study_hours: 4.5,
    attendance_pct: 82,
    previous_score: 76,
    internet_access: 'no',
    exam_date: '2026-03-22',
    city: 'Jaipur',
    remarks: 'Likes whiteboard diagrams'
  },
  {
    student_id: 'STU-1027',
    age: 23,
    gender: 'Male',
    study_hours: 3.5,
    attendance_pct: 77,
    previous_score: 70,
    internet_access: 'Yes',
    exam_date: '03-23-2026',
    city: 'Mumbai',
    remarks: 'Uses Pomodoro timer'
  },
  {
    student_id: 'STU-1028',
    age: 18,
    gender: 'Female',
    study_hours: 7.0,
    attendance_pct: 94,
    previous_score: 90,
    internet_access: 'yes',
    exam_date: '23 Mar 2026',
    city: 'Pune',
    remarks: 'Maintains error log'
  },
  {
    student_id: 'STU-1029',
    age: 20,
    gender: 'MALE',
    study_hours: 5.5,
    attendance_pct: 85,
    previous_score: 80,
    internet_access: 'No',
    exam_date: '2026-03-23',
    city: 'Bengaluru',
    remarks: 'Prefers quiet library'
  },
  {
    student_id: 'STU-1030',
    age: 21,
    gender: 'Female',
    study_hours: 6.0,
    attendance_pct: 89,
    previous_score: 87,
    internet_access: 'Yes',
    exam_date: '24/03/2026',
    city: 'Delhi',
    remarks: 'Ready for final evaluation'
  }
];

export function cloneDataset(rows = INITIAL_DATASET) {
  return rows.map((row) => ({ ...row }));
}
