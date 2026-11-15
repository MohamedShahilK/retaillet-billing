"""
Retaillet Base Models & Declarative Mixins Module.

Provides reusable mixins for standard database columns such as UUID primary keys,
audit timestamps (created_at, updated_at), and re-exports the declarative Base.

Standards & Guidelines:
    - UUIDMixin: Guarantees unique entity identification across distributed multi-branch nodes.
    - TimestampMixin: Enforces audit trail integrity for compliance and analytics.
    - Base: The declarative anchor for SQLAlchemy 2.0 metadata registration.
"""

import uuid
from datetime import datetime
from sqlalchemy import DateTime, func
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class UUIDMixin:
    """
    Mixin providing a standard UUID v4 primary key.

    Attributes:
        id (uuid.UUID): Primary key column populated with a randomly generated UUID v4.
            Indexed by default for lightning-fast lookups and join performance.
    """
    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        index=True,
        doc="Unique identifier (UUID v4) for the entity record.",
    )


class TimestampMixin:
    """
    Mixin providing audit timestamps for record creation and updates.

    Attributes:
        created_at (datetime): Database-generated UTC timestamp marking when the record
            was first inserted into the table.
        updated_at (datetime): Database-generated UTC timestamp updated automatically
            upon every modification to the record.
    """
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
        doc="Timestamp indicating when the record was initially created (UTC).",
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
        doc="Timestamp indicating when the record was last modified (UTC).",
    )


__all__ = ["Base", "UUIDMixin", "TimestampMixin"]
