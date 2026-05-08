"""
status.py — Simple status publisher.

Currently just logs status messages.  Can be upgraded to:
  • Redis pub/sub
  • Server-Sent Events (SSE)
  • WebSocket broadcast
"""

import logging
from typing import Any, Dict

logger = logging.getLogger(__name__)


class StatusPublisher:
    """Publish job status updates."""

    def publish(self, job_id: str, status: str, detail: str = "") -> None:
        """
        Broadcast a status update for a given job.

        Parameters
        ----------
        job_id : str
            Unique job identifier (usually the SHA-256).
        status : str
            One of: ``received``, ``running``, ``completed``, ``failed``.
        detail : str
            Free-form detail string.
        """
        msg = f"[JOB {job_id}] {status}"
        if detail:
            msg += f" — {detail}"
        logger.info(msg)


# Module-level singleton
publisher = StatusPublisher()
