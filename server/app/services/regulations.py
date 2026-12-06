"""Configurable institutional & programme academic regulations helper.
Centralizes reading of grading scales, classification bands, progression rules,
and exam policies from Programme.programme_regulations without hardcoding scattered thresholds.
"""

from typing import Any, Dict, List, Tuple
from app.core.constants import RepeatAttemptPolicy
from app.models.programme import Programme


DEFAULT_GRADE_SCALE: List[Dict[str, Any]] = [
    {"min_mark": 80.0, "max_mark": 100.0, "grade": "A", "grade_points": 5.0, "is_pass": True},
    {"min_mark": 75.0, "max_mark": 79.99, "grade": "B+", "grade_points": 4.5, "is_pass": True},
    {"min_mark": 70.0, "max_mark": 74.99, "grade": "B", "grade_points": 4.0, "is_pass": True},
    {"min_mark": 65.0, "max_mark": 69.99, "grade": "C+", "grade_points": 3.5, "is_pass": True},
    {"min_mark": 60.0, "max_mark": 64.99, "grade": "C", "grade_points": 3.0, "is_pass": True},
    {"min_mark": 55.0, "max_mark": 59.99, "grade": "D+", "grade_points": 2.5, "is_pass": True},
    {"min_mark": 50.0, "max_mark": 54.99, "grade": "D", "grade_points": 2.0, "is_pass": True},
    {"min_mark": 0.0, "max_mark": 49.99, "grade": "F", "grade_points": 0.0, "is_pass": False},
]

DEFAULT_CLASSIFICATION_RULES: List[Dict[str, Any]] = [
    {"classification": "First Class Honours", "min_cwa": 70.0, "max_cwa": 100.0},
    {"classification": "Second Class Honours (Upper Division)", "min_cwa": 60.0, "max_cwa": 69.99},
    {"classification": "Second Class Honours (Lower Division)", "min_cwa": 50.0, "max_cwa": 59.99},
    {"classification": "Pass", "min_cwa": 40.0, "max_cwa": 49.99},
]


def get_grade_scale(programme: Programme) -> List[Dict[str, Any]]:
    """Return configured grade scale for the programme."""
    regs = programme.programme_regulations or {}
    return regs.get("grade_scale") or DEFAULT_GRADE_SCALE


def get_pass_mark(programme: Programme) -> float:
    """Return configured minimum pass mark for the programme."""
    regs = programme.programme_regulations or {}
    if "pass_mark" in regs:
        return float(regs["pass_mark"])
    scale = get_grade_scale(programme)
    passing_bands = [b["min_mark"] for b in scale if b.get("is_pass")]
    return float(min(passing_bands)) if passing_bands else 50.0


def resolve_grade(programme: Programme, marks: float) -> Tuple[str, float, bool]:
    """Resolve (letter_grade, grade_points, is_pass) from marks using programme grade scale."""
    rounded = round(float(marks), 2)
    scale = sorted(get_grade_scale(programme), key=lambda b: float(b["min_mark"]), reverse=True)
    for band in scale:
        if float(band["min_mark"]) <= rounded <= float(band["max_mark"]) + 0.009:
            return str(band["grade"]), float(band["grade_points"]), bool(band["is_pass"])
    # Fallback to lowest band
    lowest = scale[-1]
    return str(lowest["grade"]), float(lowest["grade_points"]), bool(lowest["is_pass"])


def get_supplementary_cap_mark(programme: Programme) -> float:
    """Maximum official mark awarded when passing a supplementary examination."""
    regs = programme.programme_regulations or {}
    if "supplementary_cap_mark" in regs:
        return float(regs["supplementary_cap_mark"])
    return get_pass_mark(programme)


def get_repeat_attempt_policy(programme: Programme) -> RepeatAttemptPolicy:
    """Policy used to pick the official attempt when a course unit is taken multiple times."""
    regs = programme.programme_regulations or {}
    raw = regs.get("repeat_attempt_policy", RepeatAttemptPolicy.LATEST_ATTEMPT.value)
    try:
        return RepeatAttemptPolicy(raw)
    except ValueError:
        return RepeatAttemptPolicy.LATEST_ATTEMPT


def get_classification_rules(programme: Programme) -> List[Dict[str, Any]]:
    """Return configured degree classification thresholds for the programme."""
    regs = programme.programme_regulations or {}
    return regs.get("classification_rules") or DEFAULT_CLASSIFICATION_RULES


def get_progression_regulations(programme: Programme) -> Dict[str, Any]:
    """Return progression thresholds and failure-blocking rules for the programme."""
    regs = programme.programme_regulations or {}
    prog_regs = regs.get("progression_rules") or {}
    pass_mark = get_pass_mark(programme)
    return {
        "minimum_swa": float(prog_regs.get("minimum_swa", pass_mark)),
        "minimum_cwa": float(prog_regs.get("minimum_cwa", pass_mark)),
        "probation_threshold_cwa": float(prog_regs.get("probation_threshold_cwa", max(pass_mark - 5.0, 0.0))),
        "max_supplementary_units": int(prog_regs.get("max_supplementary_units", 2)),
        "max_consecutive_probations": int(prog_regs.get("max_consecutive_probations", 2)),
        "require_all_units_passed_for_next_year": bool(
            prog_regs.get("require_all_units_passed_for_next_year", True)
        ),
        "allow_progression_with_outstanding": bool(
            prog_regs.get("allow_progression_with_outstanding", False)
        ),
        "max_outstanding_to_progress": int(prog_regs.get("max_outstanding_to_progress", 0)),
    }


def get_max_credits_per_semester(programme: Programme) -> int:
    regs = programme.programme_regulations or {}
    return int(regs.get("max_credits_per_semester", 30))


def get_financial_clearance_threshold_percent(programme: Programme) -> float:
    """Minimum percentage of billed fees that must be paid for financial clearance (default 100%)."""
    regs = programme.programme_regulations or {}
    return float(regs.get("financial_clearance_threshold_percent", 100.0))
