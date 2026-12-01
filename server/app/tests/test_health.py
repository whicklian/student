"""Automated tests for health, diagnostic, and root endpoints."""

from fastapi import status


def test_root_endpoint(client):
    """Verify that root endpoint returns system metadata and docs links."""
    response = client.get("/")
    assert response.status_code == status.HTTP_200_OK
    data = response.json()
    assert data["success"] is True
    assert "University Student Academic Progression" in data["data"]["system"]
    assert data["data"]["docs_url"] == "/docs"
    assert data["data"]["status"] == "online"


def test_health_check_endpoint(client):
    """Verify detailed health diagnostics output."""
    response = client.get("/health")
    assert response.status_code == status.HTTP_200_OK
    data = response.json()
    assert data["success"] is True
    assert data["data"]["status"] == "healthy"
    assert "repository_counts" in data["data"]
    assert data["data"]["storage_backend"] == "in_memory"
    assert data["data"]["uptime_seconds"] >= 0.0


def test_api_v1_health_check(client):
    """Verify health endpoint mounted under /api/v1 prefix."""
    response = client.get("/api/v1/health")
    assert response.status_code == status.HTTP_200_OK
    data = response.json()
    assert data["success"] is True
    assert data["data"]["status"] == "healthy"


def test_ping_probes(client):
    """Verify lightweight ping endpoints."""
    for path in ["/ping", "/api/v1/ping"]:
        response = client.get(path)
        assert response.status_code == status.HTTP_200_OK
        data = response.json()
        assert data["success"] is True
        assert data["data"]["status"] == "pong"
