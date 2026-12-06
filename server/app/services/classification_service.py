"""Configurable Degree Classification engine."""

from typing import Any, Dict, Optional
from app.core.exceptions import EntityNotFoundError
from app.repositories.container import RepositoryContainer
from app.services.academic_calculation_service import AcademicCalculationService
from app.services.regulations import get_classification_rules


class ClassificationService:
    """Evaluates a student's degree classification according to programme regulations."""

    def __init__(self, container: RepositoryContainer):
        self.container = container
        self.calculations = AcademicCalculationService(container)

    def evaluate_classification(self, student_id: str) -> Dict[str, Any]:
        student = self.container.students.get(student_id)
        if not student:
            raise EntityNotFoundError("Student", student_id)
        programme = self.container.programmes.get(student.programme_id)
        if not programme:
            raise EntityNotFoundError("Programme", student.programme_id)

        cum = self.calculations.calculate_cumulative_average(student_id)
        cwa = cum["cwa"]
        completed_credits = cum["completed_credit_units"]
        required_credits = cum["required_credit_units"]
        failed_ids = cum["failed_course_unit_ids"]

        rules = sorted(get_classification_rules(programme), key=lambda r: float(r["min_cwa"]), reverse=True)
        matched_class: Optional[str] = None
        for rule in rules:
            if float(rule["min_cwa"]) <= cwa <= float(rule["max_cwa"]) + 0.009:
                matched_class = str(rule["classification"])
                break

        if matched_class is None:
            matched_class = "Fail / Unclassified"

        is_final = (
            completed_credits >= required_credits
            and len(failed_ids) == 0
            and cum["attempted_credit_units"] > 0
        )

        notes = []
        if cum["attempted_credit_units"] == 0:
            matched_class = "Unclassified (No Published Results)"
            notes.append("No published results available for classification.")
        else:
            if completed_credits < required_credits:
                notes.append(
                    f"Provisional classification: student has {completed_credits}/{required_credits} required credit units."
                )
            if failed_ids:
                notes.append(f"Student has {len(failed_ids)} unpassed course unit(s) that must be cleared.")
            if is_final:
                notes.append("Final degree classification based on completed programme requirements.")

        return {
            "student_id": student_id,
            "programme_id": programme.id,
            "programme_name": programme.programme_name,
            "award_type": programme.award_type.value,
            "cwa": cwa,
            "cgpa": cum["cgpa"],
            "completed_credit_units": completed_credits,
            "required_credit_units": required_credits,
            "classification": matched_class,
            "is_final": is_final,
            "notes": " ".join(notes),
        }
