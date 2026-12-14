
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from .models import Journey
from .serializers import JourneySerializer
from .ai_service import ask_route_assistant


@api_view(['GET'])
def home(request):
    return Response({
        "message": "Welcome to RouteSmart API!",
        "status": "success",
        "project": "Intelligent Route Planner"
    })


@api_view(['POST'])
@permission_classes([AllowAny])
def ai_assistant(request):
    message = request.data.get("message", "")
    routes = request.data.get("routes", [])

    if not isinstance(message, str) or not message.strip():
        return Response({
            "status": "error",
            "message": "Please enter a question."
        }, status=400)

    if len(message) > 1000:
        return Response({
            "status": "error",
            "message": "Your question is too long. Maximum 1000 characters."
        }, status=400)

    if not isinstance(routes, list) or not routes or len(routes) > 3:
        return Response({
            "status": "error",
            "message": "Please provide between 1 and 3 available routes."
        }, status=400)

    if not all(isinstance(route, dict) for route in routes):
        return Response({
            "status": "error",
            "message": "Invalid route information."
        }, status=400)

    try:
        answer = ask_route_assistant(message.strip(), routes)

        return Response({
            "status": "success",
            "answer": answer
        })

    except Exception:
        return Response({
            "status": "error",
            "message": "The AI assistant is temporarily unavailable. Please try again."
        }, status=503)





@api_view(['POST'])
@permission_classes([AllowAny])
def save_journey(request):
    browser_id = request.data.get("browser_id", "")

    if not isinstance(browser_id, str) or not browser_id.strip():
        return Response({
            "status": "error",
            "message": "Browser ID is required."
        }, status=400)

    serializer = JourneySerializer(data=request.data)

    if serializer.is_valid():
        journey = serializer.save(
            browser_id=browser_id.strip()
        )

        return Response({
            "status": "success",
            "message": "Journey saved successfully.",
            "journey": JourneySerializer(journey).data
        }, status=201)

    return Response({
        "status": "error",
        "errors": serializer.errors
    }, status=400)


@api_view(['GET'])
@permission_classes([AllowAny])
def recent_journeys(request):
    browser_id = request.query_params.get("browser_id", "")

    if not browser_id.strip():
        return Response({
            "status": "error",
            "message": "Browser ID is required."
        }, status=400)

    journeys = Journey.objects.filter(
    browser_id=browser_id
).order_by("-created_at")[:5]

    serializer = JourneySerializer(journeys, many=True)

    return Response({
        "status": "success",
        "journeys": serializer.data
    })


@api_view(['GET'])
@permission_classes([AllowAny])
def journey_detail(request, journey_id):
    browser_id = request.query_params.get("browser_id", "")

    if not browser_id.strip():
        return Response({
            "status": "error",
            "message": "Browser ID is required."
        }, status=400)

    try:
        journey = Journey.objects.get(
            id=journey_id,
            browser_id=browser_id
        )
    except Journey.DoesNotExist:
        return Response({
            "status": "error",
            "message": "Journey not found."
        }, status=404)

    serializer = JourneySerializer(journey)

    return Response({
        "status": "success",
        "journey": serializer.data
    })



@api_view(['DELETE'])
@permission_classes([AllowAny])
def delete_journey(request, journey_id):
    browser_id = request.query_params.get("browser_id", "")

    if not browser_id.strip():
        return Response({
            "status": "error",
            "message": "Browser ID is required."
        }, status=400)

    try:
        journey = Journey.objects.get(
            id=journey_id,
            browser_id=browser_id
        )
    except Journey.DoesNotExist:
        return Response({
            "status": "error",
            "message": "Journey not found."
        }, status=404)

    journey.delete()

    return Response({
        "status": "success",
        "message": "Journey deleted successfully."
    })




@api_view(['DELETE'])
@permission_classes([AllowAny])
def delete_all_journeys(request):
    browser_id = request.query_params.get("browser_id", "")

    if not browser_id.strip():
        return Response({
            "status": "error",
            "message": "Browser ID is required."
        }, status=400)

    deleted_count, _ = Journey.objects.filter(
        browser_id=browser_id
    ).delete()

    return Response({
        "status": "success",
        "message": "All recent journeys deleted successfully.",
        "deleted_count": deleted_count
    })