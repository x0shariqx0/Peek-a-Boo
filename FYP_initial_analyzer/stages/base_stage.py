"""
base_stage.py — Abstract base class that every pipeline stage must inherit.

To create a new stage:
    1. Create  stages/stage_NN_<name>/runner.py
    2. Subclass  BaseStage
    3. Implement  run(binary_path, context) -> dict
    4. Register the stage in  config/pipeline.yaml
"""

from abc import ABC, abstractmethod
from pathlib import Path
from typing import Any, Dict


class BaseStage(ABC):
    """Contract every analysis stage must honour."""

    # Human-readable name shown in logs / status messages
    name: str = "unnamed_stage"

    @abstractmethod
    def run(self, binary_path: Path, context: Dict[str, Any]) -> Dict[str, Any]:
        """
        Execute this analysis stage.

        Parameters
        ----------
        binary_path : Path
            Absolute path to the PE sample on disk.
        context : dict
            Accumulated results from previous stages.
            Stages may read from it but should NOT mutate it.

        Returns
        -------
        dict
            JSON-serialisable results produced by this stage.
            The orchestrator merges them into the final report
            under the key  ``self.name``.
        """
        ...

    def cleanup(self) -> None:
        """Optional hook for post-run cleanup (temp files, etc.)."""
        pass
