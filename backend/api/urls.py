
from django.urls import path
from . import views

urlpatterns = [
    path('', views.home, name='api-home'),
    path('routes/', views.route_options, name='route-options'),
    path('location-suggestions/', views.location_suggestions, name='location-suggestions'),
    # AI Assistant
    path('ai-assistant/', views.ai_assistant, name='ai-assistant'),

    # Recent Journeys
    path('journeys/save/', views.save_journey, name='save-journey'),
    path('journeys/', views.recent_journeys, name='recent-journeys'),
    path('journeys/<int:journey_id>/', views.journey_detail, name='journey-detail'),
    path(
    'journeys/<int:journey_id>/delete/',
    views.delete_journey,
    name='delete-journey'
),

path(
    'journeys/delete-all/',
    views.delete_all_journeys,
    name='delete-all-journeys'
),

]
