
from fastapi import FastAPI, HTTPException, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, EmailStr
from passlib.context import CryptContext
from google import genai
from google.genai import types
from dotenv import load_dotenv
import sqlite3
import os

load_dotenv()

app = FastAPI(title="MediExplain AI Backend")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


# DATABASE
def get_connection():
    connection = sqlite3.connect("users.db")
    connection.row_factory = sqlite3.Row
    return connection


def create_table():
    connection = get_connection()

    connection.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL
        )
    """)

    connection.commit()
    connection.close()


create_table()


# REQUEST MODELS
class SignupRequest(BaseModel):
    name: str
    email: EmailStr
    password: str


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class AskRequest(BaseModel):
    question: str
    explanation: str
    language: str = "en"


# HOME
@app.get("/")
def home():
    return {"message": "MediExplain AI backend is running"}


@app.get("/health")
def health():
    return {
        "status": "success",
        "message": "Backend is running!"
    }


# SIGN UP
@app.post("/signup")
def signup(data: SignupRequest):

    name = data.name.strip()
    email = str(data.email).lower()

    if not name or len(data.password) < 8:
        raise HTTPException(
            status_code=400,
            detail="Enter your name and a password with at least 8 characters."
        )

    hashed_password = pwd_context.hash(data.password)
    connection = get_connection()

    try:
        connection.execute(
            "INSERT INTO users (name, email, password) VALUES (?, ?, ?)",
            (name, email, hashed_password)
        )
        connection.commit()

    except sqlite3.IntegrityError:
        raise HTTPException(
            status_code=409,
            detail="An account with this email already exists."
        )

    finally:
        connection.close()

    return {
        "status": "success",
        "message": "Account created successfully!"
    }


# LOGIN
@app.post("/login")
def login(data: LoginRequest):

    connection = get_connection()

    try:
        user = connection.execute(
            "SELECT * FROM users WHERE email = ?",
            (str(data.email).lower(),)
        ).fetchone()
    finally:
        connection.close()

    if not user or not pwd_context.verify(
        data.password, user["password"]
    ):
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password."
        )

    return {
        "status": "success",
        "message": "Login successful!",
        "name": user["name"]
    }


# PRESCRIPTION ANALYSIS
@app.post("/analyze")
def analyze_prescription(
    file: UploadFile = File(...),
    language: str = Form("en")
):

    api_key = os.getenv("GEMINI_API_KEY")

    if not api_key:
        raise HTTPException(
            status_code=503,
            detail="Gemini API key is not configured."
        )

    if file.content_type not in ["image/jpeg", "image/png"]:
        raise HTTPException(
            status_code=400,
            detail="Please upload a JPG or PNG image."
        )

    image_bytes = file.file.read()

    if not image_bytes:
        raise HTTPException(
            status_code=400,
            detail="The uploaded image is empty."
        )

    if len(image_bytes) > 8 * 1024 * 1024:
        raise HTTPException(
            status_code=413,
            detail="Image must be smaller than 8 MB."
        )

    language_names = {
        "en": "English",
        "kn": "Kannada",
        "hi": "Hindi"
    }

    if language not in language_names:
        raise HTTPException(
            status_code=400,
            detail="Choose English, Kannada or Hindi."
        )

    selected_language = language_names[language]

    prompt = f"""
You are MediExplain AI, an educational prescription-reading assistant.

Carefully read the uploaded prescription image.

Explain the readable information in {selected_language}.

Use this structure:

1. Prescription information
2. Medicine names (copy names carefully)
3. Dosage, frequency and duration, only when clearly readable
4. Instructions that are clearly visible
5. Details that are unclear or need confirmation

IMPORTANT SAFETY RULES:
- Never invent a medicine name or dosage.
- Never guess unclear handwriting.
- Mark unreadable details as "Please confirm with your doctor or pharmacist".
- Do not prescribe medicines or recommend changing doses.
- Do not diagnose medical conditions.
- Do not assume missing instructions.
- Explain only what can reasonably be read from the image.
- If the image is not a prescription or is too unclear, say so.
- Keep the explanation simple and understandable.
"""

    try:
        client = genai.Client(api_key=api_key)

        image_part = types.Part.from_bytes(
            data=image_bytes,
            mime_type=file.content_type
        )

        response = client.models.generate_content(
            model="gemini-3.5-flash-lite",
            contents=[prompt, image_part]
        )

        explanation = response.text

        if not explanation:
            raise HTTPException(
                status_code=502,
                detail="AI could not generate an explanation."
            )

        return {
            "status": "success",
            "language": language,
            "explanation": explanation
        }

    except HTTPException:
        raise

    except Exception as e:
        print("GEMINI ERROR:", type(e).__name__, str(e))

        raise HTTPException(
            status_code=502,
            detail="Unable to analyze the prescription right now."
        )


# AI QUESTION ASSISTANT
@app.post("/ask")
def ask_question(data: AskRequest):

    api_key = os.getenv("GEMINI_API_KEY")

    if not api_key:
        raise HTTPException(
            status_code=503,
            detail="Gemini API key is not configured."
        )

    question = data.question.strip()
    explanation = data.explanation.strip()

    language_names = {
        "en": "English",
        "kn": "Kannada",
        "hi": "Hindi"
    }

    if not question:
        raise HTTPException(
            status_code=400,
            detail="Please enter a question."
        )

    if not explanation:
        raise HTTPException(
            status_code=400,
            detail="Analyze a prescription before asking a question."
        )

    if data.language not in language_names:
        raise HTTPException(
            status_code=400,
            detail="Choose English, Kannada or Hindi."
        )

    selected_language = language_names[data.language]

    prompt = f"""
You are the MediExplain AI educational question assistant.

Answer the user's question in {selected_language}.

Use ONLY the prescription explanation provided below as context.

PRESCRIPTION EXPLANATION:
{explanation}

USER QUESTION:
{question}

IMPORTANT SAFETY RULES:
- Give a simple, clear educational answer.
- Do not invent medicine names, dosages, or instructions.
- If the provided explanation does not contain the answer, clearly say that the information is not available.
- Never diagnose a disease.
- Never tell the user to start, stop, or change a medicine or its dosage.
- For questions about dosage, side effects, treatment decisions, or whether a medicine is suitable, advise the user to contact their doctor or pharmacist.
- Do not replace professional medical advice.
"""

    try:
        client = genai.Client(api_key=api_key)

        response = client.models.generate_content(
            model="gemini-3.5-flash-lite",
            contents=prompt
        )

        answer = response.text

        if not answer:
            raise HTTPException(
                status_code=502,
                detail="AI could not generate an answer."
            )

        return {
            "status": "success",
            "language": data.language,
            "answer": answer
        }

    except HTTPException:
        raise

    except Exception as e:
        print("GEMINI QUESTION ERROR:", type(e).__name__, str(e))

        raise HTTPException(
            status_code=502,
            detail="Unable to answer your question right now."
        )
