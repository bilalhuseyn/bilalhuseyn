import os
from dotenv import load_dotenv

load_dotenv()

TELEGRAM_BOT_TOKEN = os.getenv("TELEGRAM_BOT_TOKEN")
TELEGRAM_API_ID = int(os.getenv("TELEGRAM_API_ID", "0"))
TELEGRAM_API_HASH = os.getenv("TELEGRAM_API_HASH", "")
TELEGRAM_PHONE = os.getenv("TELEGRAM_PHONE", "")

GROQ_API_KEY = os.getenv("GROQ_API_KEY")
XAI_API_KEY = os.getenv("XAI_API_KEY")

ADMIN_USER_ID = int(os.getenv("ADMIN_USER_ID", "0"))

SUMMARY_HOUR = int(os.getenv("SUMMARY_HOUR", "21"))
SUMMARY_MINUTE = int(os.getenv("SUMMARY_MINUTE", "0"))
