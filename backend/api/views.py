
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from .models import Journey
from .serializers import JourneySerializer
from .ai_service import ask_route_assistant
import requests
from django.conf import settings

@api_view(['GET'])
def home(request):
    return Response({
        "message": "Welcome to RouteSmart API!",
        "status": "success",
        "project": "Intelligent Route Planner"
    })



@api_view(['POST'])
@permission_classes([AllowAny])
def route_options(request):
    api_key = settings.ORS_API_KEY

    if not api_key:
        return Response(
            {"error": {"message": "Routing service is not configured."}},
            status=503
        )

    coordinates = request.data.get("coordinates")

    # Validate the two coordinate pairs.
    if not isinstance(coordinates, list) or len(coordinates) != 2:
        return Response(
            {"error": {"message": "Invalid route coordinates."}},
            status=400
        )

    try:
        for point in coordinates:
            if not isinstance(point, list) or len(point) != 2:
                raise ValueError

            longitude, latitude = point

            if (
                isinstance(longitude, bool)
                or isinstance(latitude, bool)
            ):
                raise ValueError

            longitude = float(longitude)
            latitude = float(latitude)

            if not (-180 <= longitude <= 180):
                raise ValueError

            if not (-90 <= latitude <= 90):
                raise ValueError

        coordinates = [
            [float(point[0]), float(point[1])]
            for point in coordinates
        ]

    except (TypeError, ValueError, IndexError):
        return Response(
            {"error": {"message": "Invalid route coordinates."}},
            status=400
        )

    url = (
        "https://api.heigit.org/openrouteservice/"
        "v2/directions/driving-car/geojson"
    )

    headers = {
        "Authorization": api_key,
        "Content-Type": "application/json",
    }

    payload = {
        "coordinates": coordinates,
        "instructions": False,
        "alternative_routes": {
            "target_count": 3,
            "weight_factor": 1.4,
            "share_factor": 0.6,
        },
    }

    try:
        response = requests.post(
            url,
            json=payload,
            headers=headers,
            timeout=25
        )

        data = response.json()

        # Retry without alternatives if ORS rejects the
        # alternative-route distance limit.
        if (
            not response.ok
            and "100000.0 meters"
            in data.get("error", {}).get("message", "")
        ):
            payload.pop("alternative_routes")

            response = requests.post(
                url,
                json=payload,
                headers=headers,
                timeout=25
            )

            data = response.json()

        return Response(data, status=response.status_code)

    except requests.RequestException:
        return Response(
            {"error": {"message": "Routing service is temporarily unavailable."}},
            status=502
        )
    except ValueError:
        return Response(
            {"error": {"message": "Invalid response from routing service."}},
            status=502
        )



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


@api_view(['GET'])
@permission_classes([AllowAny])
def location_suggestions(request):
    query = request.query_params.get('q', '').strip()

    if len(query) < 2:
        return Response({"features": []})

    api_key = settings.GEOAPIFY_API_KEY

    if not api_key:
        return Response(
            {"error": "Location service is not configured."},
            status=503,
        )

    try:
        response = requests.get(
            "https://api.geoapify.com/v1/geocode/autocomplete",
            params={
                "text": query,
                "filter": "countrycode:in",
                "limit": 5,
                "lang": "en",
                "apiKey": api_key,
            },
            timeout=10,
        )

        response.raise_for_status()
        data = response.json()

        data["features"] = [
            feature for feature in data.get("features", [])
            if feature.get("properties", {}).get("country_code") == "in"
            and feature.get("geometry", {}).get("coordinates")
        ]

        return Response(data)

    except requests.RequestException:
        return Response(
            {"error": "Unable to load location suggestions."},
            status=502,
        )