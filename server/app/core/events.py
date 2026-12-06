"""Real-Time Event Bus powered by Redis Pub/Sub (with automatic local asyncio fallback)."""

import asyncio
from datetime import datetime, timezone
import json
import time
from typing import Any, AsyncGenerator, Dict, List, Optional
import redis
import redis.asyncio as aioredis

from app.core.config import settings


class RealTimeEventBus:
    """Broadcasts university domain events in real time via Redis Pub/Sub and SSE."""

    RECENT_KEY = "mmust:realtime:recent_events"

    def __init__(self) -> None:
        self._subscribers: List[asyncio.Queue[Dict[str, Any]]] = []
        self._recent_events: List[Dict[str, Any]] = []
        self._max_history = 200
        self._sync_redis: Optional[redis.Redis] = None
        self._init_sync_redis()

    def _init_sync_redis(self) -> None:
        if not settings.REDIS_ENABLED:
            return
        try:
            client = redis.Redis.from_url(
                settings.REDIS_URL,
                decode_responses=True,
                socket_connect_timeout=0.5,
                socket_timeout=0.5,
            )
            client.ping()
            self._sync_redis = client
        except Exception:
            self._sync_redis = None

    def redis_status(self) -> Dict[str, Any]:
        """Return live Redis connection status and PING latency in ms."""
        if not settings.REDIS_ENABLED:
            return {"enabled": False, "connected": False, "ping_ms": None, "channel": settings.REDIS_CHANNEL}
        try:
            if self._sync_redis is None:
                self._init_sync_redis()
            if self._sync_redis is not None:
                t0 = time.perf_counter()
                self._sync_redis.ping()
                ping_ms = round((time.perf_counter() - t0) * 1000.0, 3)
                return {
                    "enabled": True,
                    "connected": True,
                    "ping_ms": ping_ms,
                    "channel": settings.REDIS_CHANNEL,
                    "url": settings.REDIS_URL,
                }
        except Exception:
            self._sync_redis = None
        return {"enabled": True, "connected": False, "ping_ms": None, "channel": settings.REDIS_CHANNEL}

    def publish(
        self,
        event_type: str,
        entity_type: str,
        entity_id: str,
        summary: str,
        payload: Dict[str, Any] | None = None,
    ) -> Dict[str, Any]:
        """Publish a domain event immediately to Redis Pub/Sub + local SSE subscribers."""
        event = {
            "event_type": event_type,
            "entity_type": entity_type,
            "entity_id": entity_id,
            "summary": summary,
            "payload": payload or {},
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "broker": "redis" if self._sync_redis is not None else "in_memory",
        }
        serialized = json.dumps(event)

        # Persist & broadcast via Redis when connected
        if self._sync_redis is not None:
            try:
                pipe = self._sync_redis.pipeline(transaction=False)
                pipe.lpush(self.RECENT_KEY, serialized)
                pipe.ltrim(self.RECENT_KEY, 0, self._max_history - 1)
                pipe.publish(settings.REDIS_CHANNEL, serialized)
                pipe.execute()
            except Exception:
                self._sync_redis = None
                event["broker"] = "in_memory"

        # Always maintain fast local ring buffer + notify any local fallback queues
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
        """Return most recent real-time events (from Redis if available, else local buffer)."""
        if self._sync_redis is not None:
            try:
                raw_items = self._sync_redis.lrange(self.RECENT_KEY, 0, limit - 1)
                if raw_items:
                    return [json.loads(item) for item in raw_items]
            except Exception:
                self._sync_redis = None
        return list(reversed(self._recent_events[-limit:]))

    def clear(self) -> None:
        self._recent_events.clear()
        if self._sync_redis is not None:
            try:
                self._sync_redis.delete(self.RECENT_KEY)
            except Exception:
                pass

    async def subscribe(self) -> AsyncGenerator[str, None]:
        """Async SSE stream subscribing directly to Redis Pub/Sub (falls back to asyncio queue)."""
        if settings.REDIS_ENABLED and self._sync_redis is not None:
            try:
                async_client = aioredis.from_url(settings.REDIS_URL, decode_responses=True)
                pubsub = async_client.pubsub()
                await pubsub.subscribe(settings.REDIS_CHANNEL)
                yield (
                    f"event: connected\n"
                    f"data: {json.dumps({'status': 'connected', 'broker': 'redis', 'channel': settings.REDIS_CHANNEL, 'timestamp': datetime.now(timezone.utc).isoformat()})}\n\n"
                )
                try:
                    async for message in pubsub.listen():
                        if message.get("type") == "message":
                            raw = message["data"]
                            parsed = json.loads(raw)
                            yield f"event: {parsed['event_type']}\ndata: {raw}\n\n"
                finally:
                    await pubsub.unsubscribe(settings.REDIS_CHANNEL)
                    await pubsub.aclose()
                    await async_client.aclose()
                return
            except Exception:
                pass

        # Fallback: in-process asyncio queue
        queue: asyncio.Queue[Dict[str, Any]] = asyncio.Queue(maxsize=100)
        self._subscribers.append(queue)
        try:
            yield (
                f"event: connected\n"
                f"data: {json.dumps({'status': 'connected', 'broker': 'in_memory', 'timestamp': datetime.now(timezone.utc).isoformat()})}\n\n"
            )
            while True:
                event = await queue.get()
                yield f"event: {event['event_type']}\ndata: {json.dumps(event)}\n\n"
        finally:
            if queue in self._subscribers:
                self._subscribers.remove(queue)


event_bus = RealTimeEventBus()
