from dotenv import load_dotenv
import os
from hr_crew import create_hr_crew

# Load environment variables from .env file
load_dotenv()

# Mock data for demonstration
MOCK_JOB_DESCRIPTION = """
Title: Senior Python Developer
Requirements:
- 5+ years of experience in Python development.
- Strong knowledge of backend frameworks like FastAPI or Django.
- Experience with AI frameworks (LangChain, LlamaIndex, or CrewAI).
- Familiarity with cloud platforms (AWS/GCP) and containerization (Docker).
Responsibilities:
- Design and build robust AI-driven backends.
- Collaborate with product teams to integrate LLM features.
"""

MOCK_CANDIDATE_RESUME = """
Name: Alice Smith
Experience:
- 6 years as a Software Engineer specializing in Python.
- Built multiple microservices using FastAPI and deployed them on GCP using Kubernetes and Docker.
- Over the past year, integrated OpenAI and Gemini APIs into company tools using CrewAI and custom agents.
- Led a team of 3 junior developers.
Education: B.S. in Computer Science
"""

def main():
    print("Initializing HR Agent Crew...")
    try:
        hr_crew = create_hr_crew(
            job_description=MOCK_JOB_DESCRIPTION,
            candidate_resume=MOCK_CANDIDATE_RESUME
        )
    except ValueError as e:
        print(f"Configuration Error: {e}")
        return

    print("Starting Crew Execution...\n" + "-"*40)
    result = hr_crew.kickoff()
    
    print("\n" + "="*40)
    print("FINAL HR RECOMMENDATION:")
    print("="*40)
    print(result)

if __name__ == "__main__":
    main()
