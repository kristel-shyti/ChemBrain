from __future__ import annotations

import importlib
import os
from typing import Any


MECHANISTIC_PROMPT = (
    "Generate a mechanistic repurposing rationale for {drug} against {disease} "
    "in 3-4 sentences. Explain the mechanism of action, why existing binding "
    "data suggests relevance, and note one key risk."
)

REACTION_PROMPT = (
    "Given the chemical structure and functional groups of {drug}, explain step "
    "by step how it physically interacts with the binding site of {target}. "
    "Describe which molecular bonds form, how this disrupts the target's normal "
    "function in {disease}, and what the downstream biological effect is. Keep "
    "it to 4-5 sentences, written for a scientifically literate audience."
)


def build_context(
    *,
    disease: str,
    target: dict[str, Any],
    protein: dict[str, Any],
    activity: dict[str, Any],
    pubchem: dict[str, Any],
    safety: dict[str, Any],
    binding_site: str,
) -> dict[str, Any]:
    target_label = target.get("name") or target.get("symbol") or activity.get("target")
    drug = activity["drug"]
    return {
        "drug": drug,
        "disease": disease,
        "smiles": pubchem.get("isomeric_smiles") or pubchem.get("canonical_smiles"),
        "molecular_formula": pubchem.get("molecular_formula"),
        "functional_groups": _infer_functional_groups(pubchem),
        "binding_target": {
            "label": target_label,
            "symbol": target.get("symbol") or activity.get("target"),
            "uniprot_id": target.get("uniprot_id") or protein.get("accession"),
            "function": protein.get("function"),
            "pathways": protein.get("pathways") or [],
        },
        "binding_site_residues": binding_site,
        "interaction_type": activity.get("standard_type") or "assay-level binding",
        "ic50": _format_activity(activity),
        "target_pathway": "; ".join(protein.get("pathways") or []) or protein.get("function"),
        "genetic_evidence_score": target.get("evidence_score"),
        "approved_indication": activity.get("approved_for") or "Approved drug",
        "known_adverse_effects": safety.get("safety_detail"),
        "assay_description": activity.get("assay_description"),
        "prompts": {
            "mechanistic_rationale": MECHANISTIC_PROMPT.format(
                drug=drug,
                disease=disease,
            ),
            "reaction_brief": REACTION_PROMPT.format(
                drug=drug,
                target=target_label,
                disease=disease,
            ),
        },
    }


def generate_explanation(context: dict[str, Any]) -> dict[str, str]:
    """Call a teammate-provided generator when configured, otherwise use a safe fallback.

    Set CHEMBRAIN_ML_MODULE to a module exposing generate_explanation(context).
    The expected return shape is {"rationale": str, "reaction_brief": str}.
    """

    module_name = os.getenv("CHEMBRAIN_ML_MODULE")
    if module_name:
        module = importlib.import_module(module_name)
        generated = module.generate_explanation(context)
        if not isinstance(generated, dict):
            raise TypeError("generate_explanation(context) must return a dict")
        return {
            "rationale": str(generated.get("rationale") or "").strip(),
            "reaction_brief": str(generated.get("reaction_brief") or "").strip(),
        }

    return _fallback_explanation(context)


def _fallback_explanation(context: dict[str, Any]) -> dict[str, str]:
    drug = context["drug"]
    disease = context["disease"]
    target = context["binding_target"]["label"]
    evidence = context.get("genetic_evidence_score") or 0
    ic50 = context.get("ic50") or "measured ChEMBL activity"
    risk = context.get("known_adverse_effects") or "Safety should be reviewed before prioritization."
    target_pathway = context.get("target_pathway") or "the annotated disease pathway"
    binding_site = context.get("binding_site_residues") or "no resolved binding-site residues"
    smiles = context.get("smiles") or "no PubChem SMILES returned"

    rationale = (
        f"{drug} is an approved drug with experimental ChEMBL activity against {target}, "
        f"a target connected to {disease} by Open Targets evidence. The measured activity "
        f"({ic50}) and genetic evidence score ({evidence}) make it a reasonable "
        "repurposing hypothesis for scientific review. Key risk: "
        f"{risk}"
    )
    reaction_brief = (
        f"The molecular context block includes SMILES data ({smiles}) and the target pathway "
        f"context ({target_pathway}). RCSB enrichment reports: {binding_site}. In this "
        "backend fallback, bond-level contacts are described conservatively from assay and "
        "structure metadata rather than claimed as validated docking results."
    )
    return {"rationale": rationale, "reaction_brief": reaction_brief}


def _format_activity(activity: dict[str, Any]) -> str:
    value = activity.get("standard_value")
    units = activity.get("standard_units")
    standard_type = activity.get("standard_type") or "activity"
    if value and units:
        return f"{standard_type} {value} {units}"
    return "measured ChEMBL activity"


def _infer_functional_groups(pubchem: dict[str, Any]) -> list[str]:
    smiles = pubchem.get("isomeric_smiles") or pubchem.get("canonical_smiles") or ""
    groups: list[str] = []
    if "N" in smiles:
        groups.append("nitrogen-containing group")
    if "O" in smiles:
        groups.append("oxygen-containing group")
    if "S" in smiles:
        groups.append("sulfur-containing group")
    if "Cl" in smiles or "F" in smiles or "Br" in smiles:
        groups.append("halogen substituent")
    if "c" in smiles:
        groups.append("aromatic ring system")
    return groups or ["functional groups not inferred from available SMILES"]
