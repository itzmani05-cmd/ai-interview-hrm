export interface JobRole {
  role_id: string
  role_name: string
  description: string
  assessment_topics: string[]
}

export interface ApplicationConfirmation {
  application_id: string
  candidate_name: string
  job_role: string
  submitted_at: string
  message: string
}

export interface CandidateLoginResponse {
  success: boolean
  message: string
  session_token?: string | null
  candidate_id?: string | null
  candidate_name?: string | null
  job_role?: string | null
}

export interface InstructionsOut {
  candidate_name: string
  job_role: string
  total_questions: number
  duration_minutes: number
  total_marks: number
  passing_marks: number
  already_attempted: boolean
  attempt_status: string | null
}

export interface QuestionOut {
  question_id: string
  question_number: number
  question: string
  options: string[]
}

export interface StartAssessmentOut {
  attempt_id: string
  server_start_time: string
  duration_seconds: number
  questions: QuestionOut[]
}

export interface AssessmentStatusOut {
  attempt_id: string
  attempt_status: string
  server_time: string
  end_time: string
  seconds_remaining: number
  violation_count: number
  answered_question_ids: string[]
}

export interface ViolationOut {
  violation_number: number
  action_taken: 'WARNING' | 'TERMINATED' | 'NONE'
  attempt_status: string
  message: string
}

export interface ResultOut {
  candidate_name: string
  candidate_id: string
  job_role: string
  total_questions: number
  correct_answers: number
  incorrect_answers: number
  unanswered_questions: number
  obtained_marks: number
  total_marks: number
  percentage: number
  time_taken_seconds: number
  submission_status: string
  violation_count: number
  final_status: 'PASSED' | 'FAILED' | 'DISQUALIFIED' | 'INCOMPLETE'
  evaluation_date: string
}
