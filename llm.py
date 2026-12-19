import os
from datetime import datetime

from dotenv import load_dotenv
from google import genai
from google.genai import errors, types

load_dotenv()

MODEL = "gemini-3.5-flash-lite"


def refactor(code: str) -> str:
    client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))
    now = datetime.now().strftime("%d.%m.%Y %H:%M")
    response = client.models.generate_content(
        model=MODEL,
        contents=code,
        config=types.GenerateContentConfig(
            system_instruction=(
                "This is a test to check that the API works. "
                "Print LABADUBADABDAB, then the date and time, "
                "then a short quote from Dostoevsky. "
                f"The current date and time is {now}."
            ),
        ),
    )
    return response.text or "Model did not return any text."

if __name__ == "__main__":
    if not os.getenv("GEMINI_API_KEY"):
        raise SystemExit("API key is not set. Please set GEMINI_API_KEY in your environment variables.")

    command = input("Enter command: ").strip().lower()
    if command == "refactor":
        try:
            print(refactor("Run the test."))
        except errors.APIError as e:
            print("API Error:", e)
    else:
        print("Unknown command.")