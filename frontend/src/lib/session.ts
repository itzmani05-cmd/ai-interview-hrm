const TOKEN_KEY = 'bigwigs_session_token'
const CANDIDATE_ID_KEY = 'bigwigs_candidate_id'

export function setSession(token: string, candidateId: string) {
  sessionStorage.setItem(TOKEN_KEY, token)
  sessionStorage.setItem(CANDIDATE_ID_KEY, candidateId)
}

export function getSessionToken(): string | null {
  return sessionStorage.getItem(TOKEN_KEY)
}

export function getCandidateId(): string | null {
  return sessionStorage.getItem(CANDIDATE_ID_KEY)
}

export function clearSession() {
  sessionStorage.removeItem(TOKEN_KEY)
  sessionStorage.removeItem(CANDIDATE_ID_KEY)
}

export function isLoggedIn(): boolean {
  return !!getSessionToken()
}
