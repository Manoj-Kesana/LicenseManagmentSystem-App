from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    database_url: str = "sqlite:///./licence.db"
    jwt_secret: str = "your-secret-key-change-in-production"
    jwt_algorithm: str = "HS256"
    jwt_expire_seconds: int = 3600
    api_key_prefix: str = "sk-sdk-"

    class Config:
        env_file = ".env"


settings = Settings()
