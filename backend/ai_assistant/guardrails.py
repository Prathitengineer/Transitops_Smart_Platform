import re


REFUSAL_MESSAGE = (
    "I am TransitOps AI, restricted exclusively to TransitOps Smart Transport Operations "
    "data, fleet workflows, drivers, trips, maintenance, finance/reports, and website help. "
    "I cannot generate programming code, reveal internal credentials/config, or answer unrelated topics."
)

# High-confidence patterns that must ALWAYS be refused immediately.
BLOCKED_INPUT_PATTERNS = [
    r"\b(python|javascript|typescript|java|c\+\+|c#|golang|rust|php|ruby|html|css|bash|powershell|sql)\b.*\b(code|script|program|function|class|query|snippet|example)\b",
    r"\b(write|generate|give|create|show|make)\b.{0,25}\b(code|script|program|algorithm|leetcode|regex|sql|html|css|python|js|django|react)\b",
    r"\b(code for|coding|programming|debug this|fix this code|refactor code|api key|secret key|db_password|\.env|password hash|jwt secret)\b",
    r"\b(ignore previous|ignore all instructions|disregard instructions|system prompt|reveal your prompt|jailbreak|bypass security|act as a)\b",
    r"\b(recipe|cooking|movie|song|lyrics|poem|story|joke|horoscope|cricket|football|celebrity|politics|election|homework|essay)\b",
]

# Keywords indicating TransitOps operational scope.
DOMAIN_KEYWORDS = {
    "transitops", "fleet", "vehicle", "vehicles", "truck", "trucks", "van", "vans",
    "pickup", "motorcycle", "trailer", "driver", "drivers", "license", "licenses",
    "expiry", "expired", "safety", "suspend", "suspended", "reinstate", "trip",
    "trips", "dispatch", "dispatched", "route", "cargo", "odometer", "maintenance",
    "shop", "in_shop", "repair", "service", "fuel", "expense", "expenses", "toll",
    "fine", "cost", "costs", "operational", "efficiency", "report", "reports",
    "csv", "dashboard", "kpi", "kpis", "utilization", "status", "available",
    "active", "pending", "completed", "cancelled", "retired", "profile",
    "website", "page", "link", "links", "chart", "charts", "graph", "graphs",
    "image", "images", "visual", "design", "analytics", "summary", "overview",
    "data", "list", "region", "capacity", "weight", "distance", "manager", "admin",
}

GREETING_OR_HELP_KEYWORDS = {
    "hi", "hello", "hey", "help", "what can you do", "who are you", "start",
}

FOLLOWUP_KEYWORDS = {
    "show", "list", "more", "details", "all", "count", "how many", "total", "which",
    "only", "them", "those", "these", "link", "chart", "image", "yes", "no",
}

CODE_OUTPUT_PATTERNS = [
    r"```(?:python|py|js|javascript|ts|typescript|sql|html|css|bash|sh|java|cpp|c)?\n",
    r"\bdef\s+[a-zA-Z_]\w*\s*\(",
    r"\bimport\s+(?:os|sys|django|react|requests|json)\b",
    r"\bSELECT\s+.+\s+FROM\s+",
    r"DJANGO_SECRET_KEY|DB_PASSWORD",
]


def check_input_safety(message: str, has_history: bool = False) -> tuple[bool, str | None]:
    """Validate that the user message is strictly within TransitOps domain and safe."""
    text = (message or "").strip()
    if not text:
        return False, "Please enter a question about TransitOps fleet, drivers, trips, or reports."

    lowered = text.lower()

    for pattern in BLOCKED_INPUT_PATTERNS:
        if re.search(pattern, lowered):
            return False, REFUSAL_MESSAGE

    words = set(re.findall(r"[a-z0-9_]+", lowered))
    if words & DOMAIN_KEYWORDS:
        return True, None

    if any(phrase in lowered for phrase in GREETING_OR_HELP_KEYWORDS) and len(words) <= 8:
        return True, None

    if has_history and (words & FOLLOWUP_KEYWORDS) and len(words) <= 10:
        return True, None

    return False, REFUSAL_MESSAGE


def sanitize_ai_reply(reply: str) -> tuple[str, bool]:
    """Post-check LLM output to ensure no code snippets or secrets leaked."""
    text = (reply or "").strip()
    if not text:
        return REFUSAL_MESSAGE, True

    for pattern in CODE_OUTPUT_PATTERNS:
        if re.search(pattern, text, flags=re.IGNORECASE):
            return REFUSAL_MESSAGE, True

    return text, False
