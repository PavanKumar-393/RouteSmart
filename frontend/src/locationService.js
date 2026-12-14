
const NOMINATIM_URL = "https://nominatim.openstreetmap.org/search";
const API_BASE_URL = "https://routesmart-backend.onrender.com/api";

export async function searchLocation(place) {
  if (!place.trim()) {
    throw new Error("Please enter a location.");
  }

  const params = new URLSearchParams({
    q: place,
    format: "jsonv2",
    limit: "5",
    countrycodes: "in",
    addressdetails: "1",
  });

  const response = await fetch(`${NOMINATIM_URL}?${params}`);

  if (!response.ok) {
    throw new Error("Unable to search for this location.");
  }

  const results = await response.json();

  if (!results.length) {
    throw new Error(
      `Location "${place}" not found in India. Please enter an Indian location.`
    );
  }

  const location = results.find(
    (result) => result.address?.country_code === "in"
  );

  if (!location) {
    throw new Error(
      "RouteSmart currently supports locations within India only."
    );
  }

  return {
    name: location.display_name,
    latitude: Number(location.lat),
    longitude: Number(location.lon),
  };
}


export async function searchLocationSuggestions(place) {
  if (!place.trim() || place.trim().length < 2) {
    return [];
  }

  const params = new URLSearchParams({
    q: place.trim(),
  });

  const response = await fetch(
    `${API_BASE_URL}/location-suggestions/?${params}`
  );

  if (!response.ok) {
    throw new Error("Unable to load location suggestions.");
  }

  const data = await response.json();

  return data.features
    .filter((feature) => {
      return (
        feature.properties?.country_code === "in" &&
        feature.geometry?.coordinates?.length === 2
      );
    })
    .map((feature) => {
      const properties = feature.properties;
      const [longitude, latitude] = feature.geometry.coordinates;

      return {
        name: properties.formatted,
        latitude: Number(latitude),
        longitude: Number(longitude),
      };
    });
}

const REVERSE_NOMINATIM_URL =
  "https://nominatim.openstreetmap.org/reverse";

export async function reverseGeocode(latitude, longitude) {
  const params = new URLSearchParams({
    lat: latitude,
    lon: longitude,
    format: "jsonv2",
    addressdetails: "1",
  });

  const response = await fetch(
    `${REVERSE_NOMINATIM_URL}?${params}`
  );

  if (!response.ok) {
    throw new Error("Unable to identify your current location.");
  }

  const result = await response.json();

  if (result.address?.country_code !== "in") {
    throw new Error("RouteSmart currently supports locations within India only.");
  }

  return {
    name: result.display_name,
    latitude: Number(result.lat),
    longitude: Number(result.lon),
  };
}