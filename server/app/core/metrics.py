"""Real-time HTTP Latency & P99 SLA Telemetry Tracker."""

from collections import deque
import math
import threading
from typing import Any, Deque, Dict


class LatencyMetricsTracker:
    """Thread-safe rolling window tracker computing P50, P95, and P99 latencies in milliseconds."""

    def __init__(self, max_samples: int = 5000, p99_sla_ms: float = 100.0):
        self._samples: Deque[float] = deque(maxlen=max_samples)
        self._lock = threading.Lock()
        self._total_requests = 0
        self.p99_sla_ms = p99_sla_ms

    def record(self, duration_ms: float) -> None:
        with self._lock:
            self._samples.append(duration_ms)
            self._total_requests += 1

    def _percentile(self, sorted_vals: list[float], pct: float) -> float:
        if not sorted_vals:
            return 0.0
        k = math.ceil((pct / 100.0) * len(sorted_vals)) - 1
        k = max(0, min(k, len(sorted_vals) - 1))
        return round(sorted_vals[k], 3)

    def snapshot(self) -> Dict[str, Any]:
        with self._lock:
            vals = sorted(self._samples)
            count = len(vals)
            total = self._total_requests

        p50 = self._percentile(vals, 50)
        p95 = self._percentile(vals, 95)
        p99 = self._percentile(vals, 99)
        avg = round(sum(vals) / count, 3) if count else 0.0
        max_ms = round(vals[-1], 3) if count else 0.0

        return {
            "total_requests": total,
            "window_samples": count,
            "avg_ms": avg,
            "p50_ms": p50,
            "p95_ms": p95,
            "p99_ms": p99,
            "max_ms": max_ms,
            "p99_sla_target_ms": self.p99_sla_ms,
            "p99_sla_passed": p99 <= self.p99_sla_ms,
        }

    def reset(self) -> None:
        with self._lock:
            self._samples.clear()
            self._total_requests = 0


latency_metrics = LatencyMetricsTracker(max_samples=5000, p99_sla_ms=100.0)
