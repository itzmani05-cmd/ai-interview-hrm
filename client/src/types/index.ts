export interface JobRole {
  role_id: string
  role_name: string
  description: string
  required_skills: string[]
  qualification_requirements: string
  rounds: { label: string; summary: string }[]
}

export interface ApplicationConfirmation {
  application_id: string
  candidate_name: string
  job_role: string
  submitted_at: string
  screening_enabled: boolean
}

export interface CandidateLoginResponse {
  success: boolean
  message: string
  session_token?: string | null
  candidate_id?: string | null
  candidate_name?: string | null
  job_role?: string | null
}

export interface RoundStatus {
  round: string
  label: string
  status: string
}

export interface InstructionsOut {
  candidate_name: string
  job_role: string
  overall_status: string
  rounds: RoundStatus[]
  round: 'english' | 'aptitude' | 'computer' | 'typing' | null
  round_label: string | null
  total_questions: number | null
  duration_minutes: number | null
  passing_marks: number | null
  min_wpm: number | null
  min_accuracy: number | null
  in_progress: boolean
}

export interface QuestionOut {
  question_id: string
  question_number: number
  question: string
  options: string[]
}

export interface StartAssessmentOut {
  attempt_id: string
  round: 'english' | 'aptitude' | 'computer' | 'typing'
  round_label: string
  end_time: string
  violation_count: number
  questions: QuestionOut[]
  passage: string | null
  passage_id: string | null
  saved_answers: Record<string, string>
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
  overall_status: string
  next_round_label: string | null
  rounds: (RoundStatus & {
    obtained_marks: number | null
    total_marks: number | null
    words_per_minute: number | null
    accuracy: number | null
  })[]
}
