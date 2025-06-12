from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    azure_storage_connection_string: str
    azure_table_name: str = "VirtualMachines"
    azure_openai_endpoint: str = ""
    azure_openai_api_key: str = ""
    azure_openai_api_version: str = ""

    class Config:
        env_file = ".env"

settings = Settings()