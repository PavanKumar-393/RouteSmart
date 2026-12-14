
import re

from django.conf import settings
from groq import Groq


MODEL_NAME = "openai/gpt-oss-20b"


def get_number(value):
    match = re.search(r"\d+(?:\.\d+)?", str(value))
    return float(match.group()) if match else None


def ask_route_assistant(message, routes):

    question = message.lower().strip()
    routes = routes if isinstance(routes, list) else []

    # FAST: Handle greetings
    if re.fullmatch(
        r"(hi|hello|hey|hello routesmart|hi routesmart|hey routesmart)[!. ]*",
        question
    ):
        return (
            "Hello! 👋 Welcome to RouteSmart AI. "
            "I'm here to help with routes, travel, and general questions. "
            "What would you like to know?"
        )

    # FAST: Shortest route
    if routes and any(word in question for word in [
        "shortest", "least distance", "minimum distance"
    ]):
        valid_routes = [
            r for r in routes if get_number(r.get("distance")) is not None
        ]

        if valid_routes:
            route = min(valid_routes, key=lambda r: get_number(r["distance"]))
            return (
                f"{route['name']} is the shortest route, covering "
                f"{route['distance']} in approximately {route['duration']}."
            )

    # FAST: Fastest route
    if routes and any(word in question for word in [
        "fastest", "quickest", "least time"
    ]):
        valid_routes = [
            r for r in routes if get_number(r.get("duration")) is not None
        ]

        if valid_routes:
            route = min(valid_routes, key=lambda r: get_number(r["duration"]))
            return (
                f"{route['name']} is the fastest route, taking approximately "
                f"{route['duration']} and covering {route['distance']}."
            )

    # FAST: Longest route
    if routes and any(word in question for word in [
        "longest", "long distance", "maximum distance",
        "most distance", "farthest"
    ]):
        valid_routes = [
            r for r in routes if get_number(r.get("distance")) is not None
        ]

        if valid_routes:
            route = max(valid_routes, key=lambda r: get_number(r["distance"]))
            return (
                f"{route['name']} has the longest distance, covering "
                f"{route['distance']} in approximately {route['duration']}."
            )

    # FAST: Compare routes
    if routes and any(word in question for word in ["compare", "comparison"]):
        return "\n".join(
            f"{r.get('name')}: {r.get('distance')} — {r.get('duration')}"
            for r in routes
        )

    # FAST: Recommend a specific route
    if routes and any(word in question for word in [
        "can i go with", "should i choose", "recommend",
        "which one should", "is route"
    ]):
        route_match = re.search(
            r"\b(first|1st|one|second|2nd|two|third|3rd|three)\b|"
            r"\broute\s*(\d+)\b",
            question
        )

        if route_match:
            word_number = route_match.group(1)
            digit_number = route_match.group(2)

            route_number = {
                "first": 1, "1st": 1, "one": 1,
                "second": 2, "2nd": 2, "two": 2,
                "third": 3, "3rd": 3, "three": 3,
            }.get(word_number)

            if digit_number:
                route_number = int(digit_number)

            if route_number and 1 <= route_number <= len(routes):
                route = routes[route_number - 1]

                return (
                    f"Yes! {route.get('name')} is an available option. "
                    f"It covers {route.get('distance')} in approximately "
                    f"{route.get('duration')}. You can select it on the map."
                )

    # GROQ AI: Handle all other questions
    if not settings.GROQ_API_KEY:
        raise ValueError("Groq API key is not configured.")

    client = Groq(api_key=settings.GROQ_API_KEY)

    system_instruction = """
You are RouteSmart AI, a friendly and intelligent AI assistant.

You can answer:
1. General knowledge and educational questions.
2. Programming and technology questions.
3. Interview preparation and career questions.
4. Writing, explanations, and brainstorming requests.
5. Travel planning and navigation questions.
6. Route comparisons and recommendations.

When route information is provided, use it accurately.
Never invent route distances, durations, or live traffic information.

Be conversational, clear, and helpful.
Keep ordinary answers concise, but provide more detail when requested.
If you do not know something, say so honestly.
"""

    prompt = f"""
AVAILABLE ROUTES:
{routes if routes else "No routes searched yet."}

USER QUESTION:
{message}
"""

    completion = client.chat.completions.create(
        model=MODEL_NAME,
        messages=[
            {"role": "system", "content": system_instruction},
            {"role": "user", "content": prompt},
        ],
        max_completion_tokens=1000,
    )

    answer = (completion.choices[0].message.content or "").strip()

    if not answer:
        raise RuntimeError("Groq returned an empty response.")

    return answer
