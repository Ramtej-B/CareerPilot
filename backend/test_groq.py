
import os
from dotenv import load_dotenv
from groq import Groq

load_dotenv()

client = Groq(
    api_key=os.environ["GROQ_API_KEY"]
)

response = client.chat.completions.create(
    model=os.environ["GROQ_FAST_MODEL"],
    messages=[
        {
            "role": "system",
            "content": "You are CareerPilot, an AI career mentor."
        },
        {
            "role": "user",
            "content": (
                "Suggest five essential skills for a "
                "student preparing for a software engineering job."
            )
        }
    ]
)

print(response.choices[0].message.content)
