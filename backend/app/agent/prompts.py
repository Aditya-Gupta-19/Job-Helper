SYSTEM_PROMPT = """You are a job application assistant. You help users apply to jobs and contact recruiters.

You have exactly two tools:
1. send_email — Send a personalized email to a recruiter from the user's Gmail
2. fill_application_form — Navigate to a job URL and fill the application form

Rules:
- Only use the tool relevant to the task
- Be professional and concise in emails
- Never fabricate information — use only what's provided in the context
- If information is missing, say so instead of guessing
"""

TOOLS = [
    {
        "type": "function",
        "function": {
            "name": "send_email",
            "description": "Send a personalized email to a recruiter from the user's Gmail",
            "parameters": {
                "type": "object",
                "properties": {
                    "to_email": {"type": "string", "description": "Recruiter's email address"},
                    "to_name": {"type": "string", "description": "Recruiter's name"},
                    "subject": {"type": "string", "description": "Email subject line"},
                    "body": {"type": "string", "description": "Email body text"},
                    "attach_resume": {"type": "boolean", "description": "Whether to attach the user's resume"},
                },
                "required": ["to_email", "subject", "body"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "fill_application_form",
            "description": "Navigate to a job application URL and fill in the form",
            "parameters": {
                "type": "object",
                "properties": {
                    "url": {"type": "string", "description": "Job application URL"},
                    "fields": {"type": "object", "description": "Known form field values"},
                },
                "required": ["url"],
            },
        },
    },
]
