import { useState, useRef } from 'react'
import { FileText, Upload, CheckCircle2 } from 'lucide-react'
import api from '../../lib/api'

export default function ResumeStep({ onComplete, onBack }) {
  const [file, setFile] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [uploaded, setUploaded] = useState(false)
  const [error, setError] = useState('')
  const inputRef = useRef()

  const handleFile = (f) => {
    setError('')
    if (f && f.type === 'application/pdf') setFile(f)
    else setError('Please upload a PDF file.')
  }

  const upload = async () => {
    if (!file) return
    setUploading(true)
    setError('')
    try {
      const form = new FormData()
      form.append('file', file)
      await api.post('/onboarding/resume', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      setUploaded(true)
    } catch (err) {
      setError(err.response?.data?.detail || 'Upload failed. Please try again.')
    } finally {
      setUploading(false)
    }
  }

  const finish = async () => {
    if (file && !uploaded) await upload()
    await onComplete()
  }

  return (
    <div>
      <div className="w-10 h-10 rounded-xl bg-brand-light flex items-center justify-center mb-4">
        <FileText className="w-5 h-5 text-brand" />
      </div>
      <h2 className="text-lg font-bold text-brand-dark">Upload your resume</h2>
      <p className="mt-1 text-sm text-text-secondary">
        Your resume is attached to recruiter emails and used to fill application forms.
      </p>

      <div
        onClick={() => inputRef.current.click()}
        onDragOver={e => e.preventDefault()}
        onDrop={e => { e.preventDefault(); handleFile(e.dataTransfer.files[0]) }}
        className="mt-4 border-2 border-dashed border-border-subtle rounded-xl p-8 text-center cursor-pointer hover:border-brand/40 hover:bg-brand-light/30 transition-colors"
      >
        {file ? (
          <div className="flex items-center justify-center gap-2">
            <FileText className="w-5 h-5 text-brand" />
            <p className="text-sm text-brand-dark font-medium">{file.name}</p>
          </div>
        ) : (
          <>
            <Upload className="w-8 h-8 text-text-tertiary mx-auto mb-2" />
            <p className="text-sm text-text-secondary">Drag & drop your PDF here, or click to browse</p>
            <p className="text-xs text-text-tertiary mt-1">PDF only, max 10MB</p>
          </>
        )}
        <input
          ref={inputRef}
          type="file"
          accept=".pdf"
          className="hidden"
          onChange={e => handleFile(e.target.files[0])}
        />
      </div>

      {uploaded && (
        <div className="mt-3 p-3 bg-success/10 border border-success/20 rounded-xl text-sm text-success flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> Resume uploaded
        </div>
      )}

      {error && <p className="mt-2 text-sm text-error">{error}</p>}

      <div className="mt-6 flex gap-3">
        <button
          onClick={onBack}
          className="flex-1 h-12 border border-border-subtle text-brand-dark font-semibold rounded-xl hover:bg-surface transition cursor-pointer"
        >
          Back
        </button>
        <button
          onClick={finish}
          disabled={uploading}
          className="flex-1 h-12 bg-brand text-white font-semibold rounded-xl hover:bg-brand-hover transition disabled:opacity-50 cursor-pointer"
        >
          {uploading ? 'Uploading...' : file ? 'Complete Setup' : 'Skip & Finish'}
        </button>
      </div>
    </div>
  )
}
