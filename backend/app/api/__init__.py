"""
Retaillet API Layer Package.

Provides versioned REST routing for the Retaillet platform.
"""

from app.api.v1.api_router import api_router

__all__ = ["api_router"]
