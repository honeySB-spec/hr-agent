import os
from crewai import Agent, Task, Crew, Process, LLM

def create_hr_crew(job_description: str, candidate_resume: str) -> Crew:
    # Initialize the Gemini model using LiteLLM via CrewAI's LLM class
    gemini_api_key = os.environ.get("GEMINI_API_KEY")
    if not gemini_api_key:
        raise ValueError("GEMINI_API_KEY environment variable is not set. Please check your .env file.")

    gemini_llm = LLM(
        model="gemini/gemini-3.5-flash",
        api_key=gemini_api_key
    )

    # 1. Define Agents
    resume_screener = Agent(
        role="Senior Technical Recruiter",
        goal="Evaluate candidate resumes against job descriptions to identify the best fit.",
        backstory=(
            "You are an expert technical recruiter with years of experience "
            "matching top talent with the right roles. You have a keen eye for "
            "detail and a deep understanding of technical skills and team dynamics."
        ),
        verbose=True,
        allow_delegation=False,
        llm=gemini_llm
    )

    hr_manager = Agent(
        role="HR Hiring Manager",
        goal="Make a final hiring recommendation based on the recruiter's evaluation.",
        backstory=(
            "You are the Head of HR and Hiring Manager. You rely on your Senior Recruiter's "
            "insights to make final decisions on whether to proceed with a candidate for "
            "an interview. You value concise summaries and clear recommendations."
        ),
        verbose=True,
        allow_delegation=False,
        llm=gemini_llm
    )

    # 2. Define Tasks
    screening_task = Task(
        description=(
            "Review the following job description and candidate resume.\n\n"
            f"JOB DESCRIPTION:\n{job_description}\n\n"
            f"CANDIDATE RESUME:\n{candidate_resume}\n\n"
            "Analyze the candidate's skills, experience, and qualifications against "
            "the requirements of the job description. Identify key strengths and potential gaps."
        ),
        expected_output="A detailed evaluation report highlighting the candidate's fit for the role, including strengths and gaps.",
        agent=resume_screener
    )

    recommendation_task = Task(
        description=(
            "Review the Senior Technical Recruiter's evaluation report for the candidate. "
            "Based on the evaluation, provide a clear, final recommendation on whether "
            "to invite the candidate for a technical interview, proceed with caution, or reject."
        ),
        expected_output="A final recommendation paragraph ('Proceed to Interview', 'Hold', or 'Reject') with a brief justification.",
        agent=hr_manager,
        context=[screening_task]  # This task depends on the output of the screening task
    )

    # 3. Form the Crew
    hr_crew = Crew(
        agents=[resume_screener, hr_manager],
        tasks=[screening_task, recommendation_task],
        process=Process.sequential,  # Tasks will be executed one after the other
        verbose=True
    )

    return hr_crew
