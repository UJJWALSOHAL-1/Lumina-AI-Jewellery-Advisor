import requests
import os
from dotenv import load_dotenv

load_dotenv()
GEMINI_API_KEY = os.getenv('GEMINI_API_KEY')
print("Key length:", len(GEMINI_API_KEY) if GEMINI_API_KEY else "No key")

GEMINI_MODEL = "gemini-3-flash-preview"
GEMINI_URL = f"https://generativelanguage.googleapis.com/v1beta/models/{GEMINI_MODEL}:generateContent"

SYSTEM_PROMPT = "You are Lumina."
user_message = "hello"

body = {
    "systemInstruction": {
        "parts": [{"text": SYSTEM_PROMPT}]
    },
    "contents": [{"role": "user", "parts": [{"text": user_message}]}],
    "generationConfig": {
        "temperature": 0.85,
        "maxOutputTokens": 1024,
        "topP": 0.95,
        "topK": 40
    }
}

try:
    response = requests.post(
        f"{GEMINI_URL}?key={GEMINI_API_KEY}",
        json=body,
        timeout=20
    )
    print("Status:", response.status_code)
    print("Response:", response.text)
except Exception as e:
    print("Exception:", e)
