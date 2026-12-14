import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuthContext } from '../context/AuthContext'
import api from '../lib/api'
import RoleStep from '../components/onboarding/RoleStep'
import GmailStep from '../components/onboarding/GmailStep'
import ResumeStep from '../components/onboarding/ResumeStep'
import { Zap, CheckCircle2 } from 'lucide-react'

const steps = ['Target Role', 'Connect Gmail', 'Upload Resume']

export default function Onboarding() {
  const [step, setStep] = useState(0)
  const { refreshSettings } = useAuthContext()
  const navigate = useNavigate()

  const next = () => setStep(s => Math.min(s + 1, 2))
  const back = () => setStep(s => Math.max(s - 1, 0))

  const complete = async () => {
    await api.post('/onboarding/complete')
    await refreshSettings()
    navigate('/home', { replace: true })
  }

  return (
    <div className="min-h-screen bg-surface flex flex-col items-center px-4 pt-12 pb-16">
      <div className="flex items-center gap-2 mb-8">
        <div className="w-8 h-8 rounded-lg bg-brand flex items-center justify-center">
          <Zap className="w-4 h-4 text-white" />
        </div>
        <span className="text-lg font-bold text-brand-dark">Job Helper</span>
      </div>

      <h1 className="text-2xl font-extrabold text-brand-dark">Set up your account</h1>
      <p className="mt-1 text-sm text-text-secondary">Just a few steps to get you started</p>

      {/* Step indicator */}
      <div className="flex items-center gap-3 mt-8 mb-10">
        {steps.map((label, i) => (
          <div key={label} className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <div
                className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold transition-all duration-300 ${
                  i < step ? 'bg-success text-white'
                  : i === step ? 'bg-brand text-white ring-4 ring-brand-light'
                  : 'bg-white text-text-tertiary border border-border-subtle'
                }`}
              >
                {i < step ? <CheckCircle2 className="w-5 h-5" /> : i + 1}
              </div>
              <span className={`text-sm hidden sm:inline transition-colors ${i === step ? 'text-brand-dark font-semibold' : 'text-text-tertiary'}`}>
                {label}
              </span>
            </div>
            {i < steps.length - 1 && (
              <div className={`w-10 h-0.5 rounded-full transition-colors ${i < step ? 'bg-success' : 'bg-border-subtle'}`} />
            )}
          </div>
        ))}
      </div>

      {/* Step content */}
      <div className="w-full max-w-md bg-white rounded-2xl shadow-sm border border-border-subtle p-8">
        {step === 0 && <RoleStep onNext={next} />}
        {step === 1 && <GmailStep onNext={next} onBack={back} />}
        {step === 2 && <ResumeStep onComplete={complete} onBack={back} />}
      </div>
    </div>
  )
}
