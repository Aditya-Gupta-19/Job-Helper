from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    supabase_url: str = ""
    supabase_service_key: str = ""
    database_url: str = ""
    google_client_id: str = ""
    google_client_secret: str = ""
    google_redirect_uri: str = ""
    pubsub_verification_token: str = ""
    grok_api_key: str = ""
    jooble_api_key: str = ""
    frontend_url: str = "http://localhost:5173"
    allowed_origins: str = "http://localhost:5173"
    cloudflare_browser_wss: str = ""

    class Config:
        env_file = ".env"


settings = Settings()
