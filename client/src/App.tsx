import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import ApplicationPage from './pages/ApplicationPage'
import AssessmentPage from './pages/AssessmentPage'
import ConfirmationPage from './pages/ConfirmationPage'
import IntroPage from './pages/IntroPage'
import InstructionsPage from './pages/InstructionsPage'
import LandingPage from './pages/LandingPage'
import LoginPage from './pages/LoginPage'
import ResultPage from './pages/ResultPage'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/apply" replace />} />
        <Route path="/careers" element={<LandingPage />} />
        <Route path="/apply" element={<IntroPage />} />
        <Route path="/apply/form" element={<ApplicationPage />} />
        <Route path="/apply/success" element={<ConfirmationPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/assessment/instructions" element={<InstructionsPage />} />
        <Route path="/assessment" element={<AssessmentPage />} />
        <Route path="/result" element={<ResultPage />} />
        <Route path="*" element={<Navigate to="/apply" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
