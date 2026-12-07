import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from app.main import app
from app.database import get_db, Base
from app.models import Company, ESGData
from app.schemas import TemplateType, FileFormat

# Test database setup
SQLALCHEMY_DATABASE_URL = "sqlite:///./test.db"
engine = create_engine(SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def override_get_db():
    try:
        db = TestingSessionLocal()
        yield db
    finally:
        db.close()

app.dependency_overrides[get_db] = override_get_db

client = TestClient(app)

@pytest.fixture(scope="module")
def setup_database():
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)

@pytest.fixture
def sample_company():
    return {
        "name": "Test Company",
        "isin": "US1234567890",
        "sector": "Technology",
        "country": "United States"
    }

@pytest.fixture
def sample_esg_data():
    return {
        "company_id": 1,
        "reporting_period": "2023-Q4",
        "carbon_footprint": 1250.5,
        "renewable_energy_ratio": 45.2,
        "diversity_ratio": 52.1,
        "board_independence": 75.0,
        "audit_quality_score": 85.0,
        "anti_corruption_policies": True,
        "whistleblower_protection": True
    }

def test_root_endpoint():
    response = client.get("/")
    assert response.status_code == 200
    assert "ESG Reporting Engine API" in response.json()["message"]

def test_health_check():
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "healthy"

def test_create_company(setup_database, sample_company):
    response = client.post("/companies", json=sample_company)
    assert response.status_code == 200
    data = response.json()
    assert data["name"] == sample_company["name"]
    assert data["isin"] == sample_company["isin"]

def test_get_companies(setup_database):
    response = client.get("/companies")
    assert response.status_code == 200
    assert isinstance(response.json(), list)

def test_create_esg_data(setup_database, sample_esg_data):
    response = client.post("/esg-data", json=sample_esg_data)
    assert response.status_code == 200
    data = response.json()
    assert data["company_id"] == sample_esg_data["company_id"]
    assert data["carbon_footprint"] == sample_esg_data["carbon_footprint"]

def test_get_esg_data(setup_database):
    response = client.get("/esg-data")
    assert response.status_code == 200
    assert isinstance(response.json(), list)

def test_generate_report(setup_database):
    report_request = {
        "company_id": 1,
        "template_type": "CSRD",
        "file_format": "PDF",
        "reporting_period": "2023-Q4"
    }
    response = client.post("/reports/generate", json=report_request)
    assert response.status_code == 200
    data = response.json()
    assert data["template_type"] == "CSRD"
    assert data["file_format"] == "PDF"

def test_get_reports(setup_database):
    response = client.get("/reports")
    assert response.status_code == 200
    assert isinstance(response.json(), list)

def test_version_history(setup_database):
    response = client.get("/versioning/1/history")
    assert response.status_code == 200
    assert "version_history" in response.json()

def test_get_next_version(setup_database):
    response = client.get("/versioning/1/next?template_type=CSRD")
    assert response.status_code == 200
    assert "next_version" in response.json()

def test_processed_esg_data(setup_database):
    response = client.get("/analysis/1/processed?reporting_period=2023-Q4&template_type=CSRD")
    assert response.status_code == 200
    data = response.json()
    assert "company_info" in data
    assert "summary_scores" in data
