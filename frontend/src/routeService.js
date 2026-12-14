
const ORS_URL =
  "https://api.heigit.org/openrouteservice/v2/directions/driving-car/geojson";


function calculateStraightLineDistance(start, destination) {
  const toRadians = (degrees) => (degrees * Math.PI) / 180;

  const earthRadius = 6371;

  const lat1 = toRadians(start.latitude);
  const lat2 = toRadians(destination.latitude);

  const latDifference = lat2 - lat1;
  const lonDifference = toRadians(
    destination.longitude - start.longitude
  );

  const a =
    Math.sin(latDifference / 2) ** 2 +
    Math.cos(lat1) *
      Math.cos(lat2) *
      Math.sin(lonDifference / 2) ** 2;

  return (
    2 *
    earthRadius *
    Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  );
}


function calculateDistance(pointA, pointB) {
  const earthRadius = 6371000;

  const toRadians = (degrees) => (degrees * Math.PI) / 180;

  const lat1 = toRadians(pointA[0]);
  const lon1 = toRadians(pointA[1]);
  const lat2 = toRadians(pointB[0]);
  const lon2 = toRadians(pointB[1]);

  const latDiff = lat2 - lat1;
  const lonDiff = lon2 - lon1;

  const a =
    Math.sin(latDiff / 2) ** 2 +
    Math.cos(lat1) *
      Math.cos(lat2) *
      Math.sin(lonDiff / 2) ** 2;

  return (
    2 *
    earthRadius *
    Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  );
}



export function calculateRemainingDistance(routeCoordinates, currentLocation) {
  if (!routeCoordinates?.length || !currentLocation) {
    return null;
  }

  let nearestIndex = 0;
  let nearestDistance = Infinity;

  routeCoordinates.forEach((point, index) => {
    const distance = calculateDistance(
      [currentLocation.latitude, currentLocation.longitude],
      point
    );

    if (distance < nearestDistance) {
      nearestDistance = distance;
      nearestIndex = index;
    }
  });

  let remainingMeters = nearestDistance;

  for (let i = nearestIndex; i < routeCoordinates.length - 1; i++) {
    remainingMeters += calculateDistance(
      routeCoordinates[i],
      routeCoordinates[i + 1]
    );
  }

  return remainingMeters / 1000;
}


export function calculateDistanceFromRoute(routeCoordinates, currentLocation) {
  if (!routeCoordinates?.length || !currentLocation) {
    return null;
  }

  let nearestDistance = Infinity;

  for (const point of routeCoordinates) {
    const distance = calculateDistance(
      [currentLocation.latitude, currentLocation.longitude],
      point
    );

    nearestDistance = Math.min(nearestDistance, distance);
  }

  return nearestDistance;
}



function calculateDirectionalSimilarity(routeA, routeB) {
  let matchingPoints = 0;

  for (const pointA of routeA.coordinates) {
    const isMatching = routeB.coordinates.some(
      (pointB) => calculateDistance(pointA, pointB) <= 30
    );

    if (isMatching) {
      matchingPoints++;
    }
  }

  return (matchingPoints / routeA.coordinates.length) * 100;
}

function calculateRouteSimilarity(routeA, routeB) {
  const similarityAB = calculateDirectionalSimilarity(routeA, routeB);
  const similarityBA = calculateDirectionalSimilarity(routeB, routeA);

  return (similarityAB + similarityBA) / 2;
}



export async function getRoutes(startLocation, destinationLocation) {
  const apiKey = import.meta.env.VITE_ORS_API_KEY;

  if (!apiKey) {
    throw new Error("OpenRouteService API key is missing. Check your .env file.");
  }

  const approximateDistance = calculateStraightLineDistance(
  startLocation,
  destinationLocation
);

if (approximateDistance > 200) {
  throw new Error(
    "This journey is outside RouteSmart's 200 km service area."
  );
}

  const coordinates = [
    [startLocation.longitude, startLocation.latitude],
    [destinationLocation.longitude, destinationLocation.latitude],
  ];

  const requestRoutes = async (useAlternatives) => {
    const body = {
      coordinates,
      instructions: false,
    };

    if (useAlternatives) {
      body.alternative_routes = {
        target_count: 3,
        weight_factor: 1.4,
        share_factor: 0.6,
      };
    }

    const response = await fetch(ORS_URL, {
      method: "POST",
      headers: {
        Authorization: apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

    const data = await response.json();

    return { response, data };
  };

  // Request alternative routes first.
  let { response, data } = await requestRoutes(true);

  // Retry without alternatives if ORS rejects the 100 km alternative limit.
  if (
    !response.ok &&
    data.error?.message?.includes("100000.0 meters")
  ) {
    console.log("Retrying without alternative routes...");

    ({ response, data } = await requestRoutes(false));
  }

  if (!response.ok) {
    const errorMessage = data.error?.message || "";

    if (errorMessage.includes("6000000.0 meters")) {
      throw new Error(
        "This journey exceeds the routing service's maximum supported distance."
      );
    }

    if (
      errorMessage.includes("Could not find routable point") ||
      errorMessage.includes("Connection between locations not found")
    ) {
      throw new Error(
        "No connected driving route was found. Please choose another nearby location."
      );
    }

    throw new Error(
      errorMessage || "Unable to calculate routes. Please try again."
    );
  }

  if (!data.features?.length) {
    throw new Error("No driving routes found between these locations.");
  }

  const routes = data.features
    .map((feature, index) => ({
      id: index + 1,
      name: `Route ${index + 1}`,
      description: "Driving route",
      distance: `${(
        feature.properties.summary.distance / 1000
      ).toFixed(2)} km`,
      duration: `${Math.round(
        feature.properties.summary.duration / 60
      )} min`,
      color: ["#32e6bd", "#8b83ff", "#f5b85c"][index % 3],
      coordinates: feature.geometry.coordinates.map(
        ([longitude, latitude]) => [latitude, longitude]
      ),
      distanceValue: feature.properties.summary.distance / 1000,
    }))
    .filter((route) => route.distanceValue <= 200)
    .sort((a, b) => a.distanceValue - b.distanceValue);

  if (routes.length === 0) {
    throw new Error(
      "This journey exceeds RouteSmart's 200 km limit. Please choose a closer destination."
    );
  }


  // Remove routes with identical road paths.
const uniqueRoutes = [];

for (const route of routes) {
  const isDuplicate = uniqueRoutes.some(
    (existingRoute) =>
      calculateRouteSimilarity(existingRoute, route) >= 90
  );

  if (!isDuplicate) {
    uniqueRoutes.push(route);
  }
}

return uniqueRoutes.map((route, index) => ({
  ...route,
  id: index + 1,
  name: `Route ${index + 1}`,
  description:
    index === 0 ? "Shortest distance" : "Alternative route",
  color: ["#32e6bd", "#8b83ff", "#f5b85c"][index % 3],
}));
}
