def suggest_severity(description):
    description = description.lower()

    if "crash" in description or "data loss" in description:
        return "Critical"
    if "error" in description:
        return "High"
    if "slow" in description:
        return "Medium"

    return "Low"
