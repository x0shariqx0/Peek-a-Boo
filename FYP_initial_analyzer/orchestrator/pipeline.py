"""
pipeline.py — Dynamic stage loader and sequential runner.

Reads config/pipeline.yaml, imports each enabled stage module,
instantiates its ``StageRunner`` class, and calls ``run()``
in order, accumulating results.
"""

import importlib
import logging
from pathlib import Path
from typing import Any, Dict, List

import yaml

logger = logging.getLogger(__name__)

# /app/config/pipeline.yaml in the image; resolved from this file so it also runs outside it.
CONFIG_PATH = Path(__file__).resolve().parent.parent / "config" / "pipeline.yaml"


def _load_config() -> Dict[str, Any]:
    """Parse pipeline.yaml and return the full config dict."""
    with open(CONFIG_PATH, "r") as fh:
        return yaml.safe_load(fh)


def _get_enabled_stages(config: Dict[str, Any]) -> List[Dict[str, str]]:
    """Return only the stages whose ``enabled`` flag is True."""
    return [s for s in config.get("stages", []) if s.get("enabled", False)]


def load_stage(module_path: str):
    """
    Dynamically import a stage module and return its ``StageRunner`` instance.

    Parameters
    ----------
    module_path : str
        Dotted Python import path, e.g. ``stages.stage_01_initial.runner``
    """
    mod = importlib.import_module(module_path)
    runner_cls = getattr(mod, "StageRunner", None)
    if runner_cls is None:
        raise ImportError(f"{module_path} does not expose a StageRunner class")
    return runner_cls()


def execute_pipeline(binary_path: Path) -> Dict[str, Any]:
    """
    Run every enabled stage in order and return the merged report.

    Parameters
    ----------
    binary_path : Path
        On-disk location of the PE sample.

    Returns
    -------
    dict
        ``{ "stages": { "<stage_name>": <stage_output>, ... } }``
    """
    config = _load_config()
    enabled = _get_enabled_stages(config)

    if not enabled:
        logger.warning("No stages enabled in pipeline.yaml")
        return {"stages": {}, "warning": "no stages enabled"}

    report: Dict[str, Any] = {}
    context: Dict[str, Any] = {}  # shared read-only context across stages

    for stage_def in enabled:
        stage_name = stage_def["name"]
        module_path = stage_def["module"]
        logger.info("─── Loading stage: %s (%s)", stage_name, module_path)

        try:
            runner = load_stage(module_path)
            result = runner.run(binary_path, context)
            report[runner.name] = result
            # Accumulate into context so later stages can see earlier results
            context[runner.name] = result
            logger.info("─── Stage '%s' completed successfully", stage_name)
        except Exception as exc:
            logger.exception("Stage '%s' failed: %s", stage_name, exc)
            report[stage_name] = {"status": "error", "message": str(exc)}
        finally:
            try:
                runner.cleanup()
            except Exception:
                pass

    return {"stages": report}