"""Test configuration, fixtures, and client initialization."""

import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.repositories.container import container


@pytest.fixture(autouse=True)
def clean_repositories():
    """Reset repository container before each test execution."""
    container.reset_all()
    yield
    container.reset_all()


@pytest.fixture
def client():
    """Provides a synchronous HTTP test client for the FastAPI app."""
    with TestClient(app) as test_client:
        yield test_client
