# University Student Academic Progression & Management System (Server)

An enterprise-grade university information management and academic progression backend built with **Python 3.14**, **FastAPI**, **Pydantic v2**, and modular layered architecture.

---

## 1. Architectural Overview

The application is structured to strictly isolate business logic from persistence and transport protocols, adhering to clean architecture and Domain-Driven Design (DDD) principles:

```
university_system/
    server/
        app/
            main.py                       # FastAPI application factory, lifespan, CORS & exception handlers
            core/
                config.py                 # Pydantic Settings & environment variables
                constants.py              # Domain enums (StudentStatus, ProgressionOutcome, etc.)
                exceptions.py             # Custom domain exception hierarchy
                responses.py              # Standardized API response and error envelopes
            models/                       # Domain entities & business invariants
                base.py                   # Base entity (UUIDv4 identifier, timestamps)
                faculty.py                # Faculty domain model
                department.py             # Department domain model
                programme.py              # Degree/Diploma programme model
                student.py                # Student demographic & enrolment model
                academic_year.py          # Academic year calendar period
                semester.py               # Semester/term calendar period
                course_unit.py            # Credit-bearing course unit model
                registration.py           # Course registration attempt model
                assessment.py             # Continuous assessment & exam components
                result.py                 # Moderated marks, grades, grade points
                fee.py                    # Fee structure, invoices, itemized breakdown
                payment.py                # Financial payments & reconciliation model
                progression.py            # Academic progression standing decisions
                graduation.py             # Graduation audit & clearance records
            schemas/                      # Pydantic request/response DTOs & validation
                common.py                 # Pagination and query parameters
                health.py                 # Diagnostic & probe response schemas
            repositories/                 # Data access layer with repository contracts
                base.py                   # Abstract generic and domain repository interfaces
                in_memory.py              # Thread-safe in-memory storage implementations
                container.py              # Dependency-injected repository registry
            services/                     # Core business logic (Phases 2-11)
            routers/                      # HTTP REST API routers
                health.py                 # Liveness, readiness, and diagnostic endpoints
            tests/                        # Pytest automated test suite
                conftest.py               # Test client & isolation fixtures
                test_health.py            # API endpoint health & ping tests
                test_architecture.py      # Architecture, domain model, Decimal arithmetic tests
        requirements.txt                  # Python dependencies
        README.md                         # Documentation and operational manual
        .env.example                      # Environment template
        .env                              # Local environment variables
```

---

## 2. Key Architectural Decisions

1. **Repository Pattern for Future Supabase PostgreSQL Migration**:
   - High-level services depend exclusively on `AbstractRepository` interfaces defined in `app/repositories/base.py`.
   - The initial storage engine uses `InMemoryRepository` in `app/repositories/in_memory.py`, with thread-safe locking (`threading.RLock`) and deep-copy isolation.
   - Migrating to Supabase PostgreSQL in future phases requires only creating PostgreSQL repository implementations and plugging them into the `RepositoryContainer` without changing any business service or route handler.

2. **Decimal Financial Arithmetic**:
   - Floating-point representations can introduce rounding errors in monetary figures. All fee structures, invoices, items, and payments utilize Python's `Decimal` type to guarantee financial precision.

3. **Stable Identifiers & Auditability**:
   - Every entity inherits from `BaseEntity`, featuring a UUIDv4 primary identifier, UTC creation timestamp, and UTC update timestamp matching PostgreSQL schema standards.

4. **Consistent Error & Envelope Handling**:
   - All API endpoints return a standardized `APIResponse[T]` envelope (`success`, `data`, `message`, `meta`, `timestamp`).
   - Domain errors inherit from `UniversityException` and are intercepted by global FastAPI handlers to output a structured `ErrorResponse`.

---

## 3. Installation & Setup

### Prerequisites
- Python 3.11+ (Tested on Python 3.14)
- Virtual environment tool (`venv`)

### Setup Instructions

1. **Navigate to the server directory**:
   ```bash
   cd server
   ```

2. **Create and activate a virtual environment**:
   ```bash
   python3 -m venv .venv
   source .venv/bin/activate
   ```

3. **Install dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

4. **Configure environment variables**:
   ```bash
   cp .env.example .env
   ```

---

## 4. Running the Server

Start the development server with live reload:

```bash
# From within the server directory:
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

Or from the project root:
```bash
PYTHONPATH=server uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

---

## 5. API Documentation URLs

Once the server is running, interactive API documentation is available at:

- **Swagger UI**: [http://localhost:8000/docs](http://localhost:8000/docs)
- **ReDoc UI**: [http://localhost:8000/redoc](http://localhost:8000/redoc)
- **OpenAPI Schema**: [http://localhost:8000/openapi.json](http://localhost:8000/openapi.json)

### Available Phase 1 Endpoints
- `GET /`: System metadata, version, and documentation links
- `GET /health` & `GET /api/v1/health`: Detailed diagnostic metrics, repository record counts, and uptime
- `GET /ping` & `GET /api/v1/ping`: Lightweight probe

---

## 6. Automated Testing

Run the automated test suite using `pytest`:

```bash
# From server directory
pytest app/tests -v

# Or from project root
PYTHONPATH=server pytest server/app/tests -v
```

All 9 test cases cover:
- Custom domain exception hierarchies and HTTP status codes
- Model validation for institutional entities
- Decimal monetary calculations
- In-memory repository contracts, deep-copy immutability, and indexing
- Repository container reset and lifecycle
- System root, health diagnostics, and ping probes

---

## 7. Roadmap to Phase 2

**Phase 2: Institutional Structure & Student Management**:
- Implement Pydantic request/response schemas for Faculties, Departments, Programmes, and Students.
- Implement `StudentService`, `ProgrammeService`, `FacultyService`, and `DepartmentService`.
- Implement REST routers (`/api/v1/faculties`, `/api/v1/departments`, `/api/v1/programmes`, `/api/v1/students`).
- Enforce business rules: unique student registration numbers, unique institutional emails, programme credit constraints, and admission validation.
- Add comprehensive Pytest test cases for student lifecycle and institutional structures.
