"""
Retaillet API Version 1 Package.

Exposes the aggregated api_router for mounting under the application root.
"""

from app.api.v1.api_router import api_router

__all__ = ["api_router"]
