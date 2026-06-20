from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .core.database import Base, engine
from .api.routes import auth, assessment, upload

# Create all tables on startup
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="CrediSure API",
    description="Credit Intelligence Platform — AI-powered credit assessment and funding readiness",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "https://credisure.vercel.app"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(assessment.router)
app.include_router(upload.router)


@app.get("/", tags=["Health"])
def root():
    return {"status": "healthy", "service": "CrediSure API", "version": "1.0.0"}


@app.get("/health", tags=["Health"])
def health():
    return {"status": "ok"}
