"""Audit logging and real-time event publishing service."""

from typing import Any, Dict, List, Optional
from app.core.events import event_bus
from app.models.audit import AuditLog
from app.repositories.container import RepositoryContainer


class AuditService:
    """Persists audit logs and broadcasts real-time domain events."""

    def __init__(self, container: RepositoryContainer):
        self.container = container

    def record(
        self,
        event_type: str,
        entity_type: str,
        entity_id: str,
        summary: str,
        actor: str = "SYSTEM",
        details: Optional[Dict[str, Any]] = None,
    ) -> AuditLog:
        log = AuditLog(
            event_type=event_type,
            entity_type=entity_type,
            entity_id=entity_id,
            actor=actor,
            summary=summary,
            details=details or {},
        )
        saved = self.container.audit_logs.add(log)
        event_bus.publish(
            event_type=event_type,
            entity_type=entity_type,
            entity_id=entity_id,
            summary=summary,
            payload={"actor": actor, **(details or {})},
        )
        return saved

    def get_recent_logs(self, limit: int = 50, entity_type: Optional[str] = None) -> List[AuditLog]:
        return self.container.audit_logs.get_recent(limit=limit, entity_type=entity_type)
