from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv
import os
import traceback
from google import genai
from google.genai import types

from hr_crew import create_hr_crew

# Load environmental variables from .env
load_dotenv()

app = FastAPI(
    title="AuraHR Agent Server",
    description="Backend server for sequential HR recruitment screening powered by CrewAI and Gemini."
)

# Allow CORS for local development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

def extract_text_with_gemini(file_bytes: bytes, filename: str) -> str:
    """
    Extracts text from files using Gemini's native Document Analysis API for PDFs
    and normal decoding for text files.
    """
    fn_lower = filename.lower()
    if fn_lower.endswith(".txt"):
        return file_bytes.decode("utf-8", errors="ignore")
    
    if not fn_lower.endswith(".pdf"):
        # Attempt text decoding first
        try:
            return file_bytes.decode("utf-8")
        except Exception:
            raise HTTPException(
                status_code=400, 
                detail="Unsupported file format. Please upload a PDF or TXT file."
            )
            
    # Gemini Document Analysis API for PDF
    api_key = os.environ.get("GEMINI_API_KEY")
    if not api_key:
        raise HTTPException(
            status_code=500, 
            detail="GEMINI_API_KEY is not set on the server. Please check your .env file."
        )
    
    try:
        client = genai.Client(api_key=api_key)
        # Process multimodal PDF document directly
        response = client.models.generate_content(
            model='gemini-2.5-flash',
            contents=[
                types.Part.from_bytes(
                    data=file_bytes,
                    mime_type='application/pdf',
                ),
                "Extract all text, structure, work experience, education, and skills from this resume PDF. Output the text directly in a clean, comprehensive markdown format."
            ]
        )
        if not response.text:
            raise ValueError("No text returned from Gemini Document Analysis API.")
        return response.text
    except Exception as e:
        traceback.print_exc()
        raise HTTPException(
            status_code=500, 
            detail=f"Failed to analyze PDF using Gemini Document Analysis API: {str(e)}"
        )

@app.post("/api/screen")
def screen_candidate(
    job_description: str = Form(...),
    resume_file: UploadFile = File(None),
    resume_text: str = Form(None)
):
    try:
        # 1. Read and parse resume
        extracted_resume = ""
        if resume_file and resume_file.filename:
            file_bytes = resume_file.file.read()
            extracted_resume = extract_text_with_gemini(file_bytes, resume_file.filename)
        elif resume_text and resume_text.strip():
            extracted_resume = resume_text.strip()
        else:
            raise HTTPException(
                status_code=400, 
                detail="Please upload a resume file (.pdf/.txt) or paste candidate resume text."
            )
        
        # 2. Run the sequential CrewAI workflow
        hr_crew = create_hr_crew(
            job_description=job_description.strip(),
            candidate_resume=extracted_resume
        )
        
        # Starts recruiter screening and manager recommendation tasks sequentially
        result = hr_crew.kickoff()
        
        return JSONResponse({
            "success": True,
            "result": str(result),
            "parsed_resume_preview": extracted_resume[:600] + "..." if len(extracted_resume) > 600 else extracted_resume
        })
        
    except HTTPException as he:
        raise he
    except Exception as e:
        traceback.print_exc()
        return JSONResponse(
            status_code=500,
            content={
                "success": False, 
                "detail": f"An error occurred during agent execution: {str(e)}"
            }
        )

# Ensure static folder exists
os.makedirs("static", exist_ok=True)

# Mount frontend files at the root
app.mount("/", StaticFiles(directory="static", html=True), name="static")

if __name__ == "__main__":
    import uvicorn
    print("Starting AuraHR Server on http://0.0.0.0:8000")
    uvicorn.run("app:app", host="0.0.0.0", port=8000, reload=True)
