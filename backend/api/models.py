
from django.db import models


class Journey(models.Model):
    browser_id = models.CharField(
        max_length=64,
        db_index=True,
        default=""
    )

    start_location = models.CharField(max_length=255)
    destination = models.CharField(max_length=255)

    distance = models.CharField(max_length=50)
    duration = models.CharField(max_length=50)

    selected_route = models.JSONField()

    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.start_location} → {self.destination}"

    class Meta:
        ordering = ["-created_at"]
