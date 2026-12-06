"""Automated Redis Pub/Sub & P99 Latency SLA verification tests."""

import math
import time
from fastapi import status


def _percentile(values: list[float], pct: float) -> float:
    s = sorted(values)
    idx = max(0, min(math.ceil((pct / 100.0) * len(s)) - 1, len(s) - 1))
    return round(s[idx], 3)


def test_redis_connected_and_metrics_endpoint(client):
    """Verify Redis broker is connected and /api/v1/metrics returns live P99 telemetry."""
    # Seed MMUST data (triggers Redis LPUSH + PUBLISH)
    seed_res = client.post("/api/v1/seed/mmust")
    assert seed_res.status_code == status.HTTP_201_CREATED

    metrics_res = client.get("/api/v1/metrics")
    assert metrics_res.status_code == status.HTTP_200_OK
    assert "X-Response-Time-Ms" in metrics_res.headers

    data = metrics_res.json()["data"]
    assert data["redis"]["connected"] is True
    assert data["redis"]["ping_ms"] is not None
    assert data["redis"]["ping_ms"] < 20.0
    assert data["latency"]["p99_sla_passed"] is True


def test_p99_latency_sla_under_200_requests(client):
    """Execute 200 real-time API requests across endpoints and verify P99 <= 50ms."""
    seed = client.post("/api/v1/seed/mmust").json()["data"]
    student_id = seed["sample_student"]["id"]

    endpoints = [
        "/api/v1/health",
        "/api/v1/schools",
        "/api/v1/programmes",
        "/api/v1/students",
        f"/api/v1/students/{student_id}",
        f"/api/v1/students/{student_id}/transcript",
        f"/api/v1/students/{student_id}/financial-clearance",
        "/api/v1/reports/academic-performance",
        "/api/v1/events/recent",
        "/api/v1/metrics",
    ]

    latencies_ms: list[float] = []
    for i in range(200):
        path = endpoints[i % len(endpoints)]
        t0 = time.perf_counter()
        resp = client.get(path)
        elapsed_ms = (time.perf_counter() - t0) * 1000.0
        assert resp.status_code == status.HTTP_200_OK
        latencies_ms.append(elapsed_ms)

    p50 = _percentile(latencies_ms, 50)
    p95 = _percentile(latencies_ms, 95)
    p99 = _percentile(latencies_ms, 99)
    print(f"\n[P99 BENCHMARK] N=200 | P50={p50}ms | P95={p95}ms | P99={p99}ms")
    assert p99 <= 50.0, f"P99 latency {p99}ms exceeded 50ms SLA!"
