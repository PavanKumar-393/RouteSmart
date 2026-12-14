
import { getBrowserId } from "./browserService";

const API_URL = "https://routesmart-backend.onrender.com/api/journeys/";
export async function getRecentJourneys() {
  const browserId = getBrowserId();

  const response = await fetch(
    `${API_URL}?browser_id=${encodeURIComponent(browserId)}`
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Unable to load recent journeys.");
  }

  return data.journeys;
}

export async function saveJourney(journey) {
  const browserId = getBrowserId();

  const response = await fetch(`${API_URL}save/`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      ...journey,
      browser_id: browserId,
    }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Unable to save journey.");
  }

  return data.journey;
}

export async function getJourneyById(journeyId) {
  const browserId = getBrowserId();

  const response = await fetch(
    `${API_URL}${journeyId}/?browser_id=${encodeURIComponent(browserId)}`
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Unable to load journey.");
  }

  return data.journey;
}



export async function deleteJourney(journeyId) {
  const browserId = getBrowserId();

  const response = await fetch(
    `${API_URL}${journeyId}/delete/?browser_id=${encodeURIComponent(browserId)}`,
    {
      method: "DELETE",
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Unable to delete journey.");
  }

  return data;
}




export async function deleteAllJourneys() {
  const browserId = getBrowserId();

  const response = await fetch(
    `${API_URL}delete-all/?browser_id=${encodeURIComponent(browserId)}`,
    {
      method: "DELETE",
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Unable to delete all journeys.");
  }

  return data;
}