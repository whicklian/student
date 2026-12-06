"""Real-time in-process Event Bus for Server-Sent Events (SSE) and live audit broadcasting."""

import asyncio
from datetime import datetime, timezone
import json
from typing import Any, AsyncGenerator, Dict, List


class RealTimeEventBus:
    """Broadcasts university domain events to connected real-time subscribers."""

    def __init__(self) -> None:
        self._subscribers: List[asyncio.Queue[Dict[str, Any]]] = []
        self._recent_events: List[Dict[str, Any]] = []
        self._max_history = 200

    def publish(self, event_type: str, entity_type: str, entity_id: str, summary: str, payload: Dict[str, Any] | None = None) -> Dict[str, Any]:
        """Publish a domain event immediately (safe from sync or async contexts)."""
        event = {
            "event_type": event_type,
            "entity_type": entity_type,
            "entity_id": entity_id,
            "summary": summary,
            "payload": payload or {},
            "timestamp": datetime.now(timezone.utc).isoformat(),
        }
        self._recent_events.append(event)
        if len(self._recent_events) > self._max_history:
            self._recent_events = self._recent_events[-self._max_history :]

        for queue in list(self._subscribers):
            try:
                queue.put_nowait(event)
            except asyncio.QueueFull:
                pass
        return event

    def recent(self, limit: int = 50) -> List[Dict[str, Any]]:
        """Return most recent real-time events."""
        return list(reversed(self._recent_events[-limit:]))

    def clear(self) -> None:
        self._recent_events.clear()

    async def subscribe(self) -> AsyncGenerator[str, None]:
        """Async generator yielding Server-Sent Events (SSE) formatted strings."""
        queue: asyncio.Queue[Dict[str, Any]] = asyncio.Queue(maxsize=100)
        self._subscribers.append(queue)
        try:
            yield f"event: connected\ndata: {json.dumps({'status': 'connected', 'timestamp': datetime.now(timezone.utc).isoformat()})}\n\n"
            while True:
                event = await queue.get()
                yield f"event: {event['event_type']}\ndata: {json.dumps(event)}\n\n"
        finally:
            if queue in self._subscribers:
                self._subscribers.remove(queue)


event_bus = RealTimeEventBus()
