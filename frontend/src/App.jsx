
import { useState, useEffect, useRef } from "react";
import { useMap } from "react-leaflet";
import L from "leaflet";
import { motion } from "framer-motion";
import {searchLocation,reverseGeocode,searchLocationSuggestions, } from "./locationService";
import { getRoutes, calculateRemainingDistance, calculateDistanceFromRoute,  } from "./routeService";
import { askAssistant } from "./assistantService";
import {
  getRecentJourneys,
  getJourneyById,
  saveJourney,
  deleteJourney,
  deleteAllJourneys
} from "./journeyService";
import {
  Navigation,
  MapPin,
  Search,
  Compass,
  Route,
  Bot,
  History,
  Settings,
  LocateFixed,
  ArrowUpRight,
  Clock3,
  Ruler,
  Sparkles,
  ChevronRight,
  Menu,
  Send, X,
} from "lucide-react";

import {
  MapContainer,
  TileLayer,
  Polyline,
  CircleMarker,
  ZoomControl,
} from "react-leaflet";

import "leaflet/dist/leaflet.css";
import "./App.css";

const routes = [
  {
    id: 1,
    name: "Route Alpha",
    distance: "8.4 km",
    duration: "22 min",
    color: "#32e6bd",
    description: "Shortest distance",
  },
  {
    id: 2,
    name: "Route Beta",
    distance: "10.2 km",
    duration: "27 min",
    color: "#8b83ff",
    description: "Alternative route",
  },
  {
    id: 3,
    name: "Route Gamma",
    distance: "12.7 km",
    duration: "32 min",
    color: "#f5b85c",
    description: "Alternative route",
  },
];

const routeLines = {
  1: [
    [12.9716, 77.5946],
    [12.975, 77.605],
    [12.982, 77.613],
    [12.991, 77.622],
  ],
  2: [
    [12.9716, 77.5946],
    [12.963, 77.606],
    [12.970, 77.620],
    [12.991, 77.622],
  ],
  3: [
    [12.9716, 77.5946],
    [12.980, 77.580],
    [12.994, 77.590],
    [12.991, 77.622],
  ],
};

// Existing imports


function FitSelectedRoute({ routes, selectedRoute }) {
  const map = useMap();

  useEffect(() => {
    if (!routes?.length) return;

    const activeRoute = routes.find(
      (route) => route.id === selectedRoute
    );

    if (!activeRoute?.coordinates?.length) return;

    const bounds = L.latLngBounds(activeRoute.coordinates);

    if (!bounds.isValid()) return;

    map.stop();

    map.fitBounds(bounds, {
      padding: [80, 80],
      maxZoom: 14,
      animate: false,
    });

  }, [routes, selectedRoute, map]);

  return null;
}


function FollowLiveLocation({ liveLocation, isNavigating }) {
  const map = useMap();

  useEffect(() => {
    if (isNavigating && liveLocation) {
      map.panTo(
        [liveLocation.latitude, liveLocation.longitude],
        {
          animate: true,
          duration: 0.5,
        }
      );
    }
  }, [liveLocation, isNavigating, map]);

  return null;
}



function App() {
  const [selectedRoute, setSelectedRoute] = useState(1);
  const [routes, setRoutes] = useState([]);
  const [recentJourneys, setRecentJourneys] = useState([]);
const [isHistoryLoading, setIsHistoryLoading] = useState(false);
const [isDetectingLocation, setIsDetectingLocation] = useState(false);
const [isCurrentLocation, setIsCurrentLocation] = useState(false);
const [isNavigating, setIsNavigating] = useState(false);
const [liveLocation, setLiveLocation] = useState(null);
const [liveSpeed, setLiveSpeed] = useState(0);
const [remainingDistance, setRemainingDistance] = useState(null);
const [remainingTime, setRemainingTime] = useState(null);
const [isRouteDeviated, setIsRouteDeviated] = useState(false);

const watchIdRef = useRef(null);
const deviationCountRef = useRef(0);
const [historyError, setHistoryError] = useState("");

useEffect(() => {
  const loadRecentJourneys = async () => {
    try {
      setIsHistoryLoading(true);
      setHistoryError("");

      const journeys = await getRecentJourneys();
      setRecentJourneys(journeys);
    } catch (error) {
      console.error("Failed to load journey history:", error);
      setHistoryError("Unable to load recent journeys.");
    } finally {
      setIsHistoryLoading(false);
    }
  };

  loadRecentJourneys();
}, []);



const handleReopenJourney = async (journeyId) => {
  try {
    setLocationError("");

    const journey = await getJourneyById(journeyId);
    const savedRoute = journey.selected_route;

    if (!savedRoute?.coordinates?.length) {
      throw new Error("Saved route coordinates are unavailable.");
    }

    const coordinates = savedRoute.coordinates;

    setStart(journey.start_location);
    setDestination(journey.destination);

    setStartCoordinates({
      name: journey.start_location,
      latitude: coordinates[0][0],
      longitude: coordinates[0][1],
    });

    setDestinationCoordinates({
      name: journey.destination,
      latitude: coordinates[coordinates.length - 1][0],
      longitude: coordinates[coordinates.length - 1][1],
    });

    setRoutes([savedRoute]);
    setSelectedRoute(savedRoute.id);

    console.log("Previous journey reopened successfully!");
  } catch (error) {
    console.error("Unable to reopen journey:", error);
    setLocationError(error.message || "Unable to reopen this journey.");
  }
};


const handleDeleteJourney = async (journeyId) => {
  const confirmDelete = window.confirm(
    "Are you sure you want to delete this journey?"
  );

  if (!confirmDelete) return;

  try {
    await deleteJourney(journeyId);

    setRecentJourneys((previous) =>
      previous.filter((journey) => journey.id !== journeyId)
    );

    console.log("Journey deleted successfully!");
  } catch (error) {
    console.error("Unable to delete journey:", error);
    setHistoryError("Unable to delete this journey. Please try again.");
  }
};


const handleDeleteAllJourneys = async () => {
  const confirmDelete = window.confirm(
    "Are you sure you want to delete ALL recent journeys? This action cannot be undone."
  );

  if (!confirmDelete) return;

  try {
    await deleteAllJourneys();

    setRecentJourneys([]);

    setHistoryError("");

    console.log("All recent journeys deleted successfully!");
  } catch (error) {
    console.error("Unable to delete all journeys:", error);
    setHistoryError("Unable to delete all journeys. Please try again.");
  }
};

const [startCoordinates, setStartCoordinates] = useState(null);
const [destinationCoordinates, setDestinationCoordinates] = useState(null);
  const [start, setStart] = useState("Bengaluru");
  const [destination, setDestination] = useState("Indiranagar");


useEffect(() => {
  if (selectedStartSuggestion.current) {
    selectedStartSuggestion.current = false;
    return;
  }

  if (start.trim().length < 2) {
    setStartSuggestions([]);
    setShowStartSuggestions(false);
    return;
  }

  const timer = setTimeout(async () => {
    try {
      const suggestions = await searchLocationSuggestions(start);
      setStartSuggestions(suggestions);
      setShowStartSuggestions(true);
    } catch (error) {
      console.error("Starting location suggestions failed:", error);
      setStartSuggestions([]);
    }
  }, 600);

  return () => clearTimeout(timer);
}, [start]);



useEffect(() => {
  if (selectedDestinationSuggestion.current) {
    selectedDestinationSuggestion.current = false;
    return;
  }

  if (destination.trim().length < 2) {
    setDestinationSuggestions([]);
    setShowDestinationSuggestions(false);
    return;
  }

  const timer = setTimeout(async () => {
    try {
      const suggestions = await searchLocationSuggestions(destination);
      setDestinationSuggestions(suggestions);
      setShowDestinationSuggestions(true);
    } catch (error) {
      console.error("Destination suggestions failed:", error);
      setDestinationSuggestions([]);
    }
  }, 600);

  return () => clearTimeout(timer);
}, [destination]);

const [startSuggestions, setStartSuggestions] = useState([]);
const [destinationSuggestions, setDestinationSuggestions] = useState([]);

const [showStartSuggestions, setShowStartSuggestions] = useState(false);
const [showDestinationSuggestions, setShowDestinationSuggestions] = useState(false);
const selectedStartSuggestion = useRef(false);
const selectedDestinationSuggestion = useRef(false);
const [isSearching, setIsSearching] = useState(false);
const [locationError, setLocationError] = useState("");


const handleRouteSearch = async () => {
  if (!start.trim() || !destination.trim()) {
    setLocationError("Please enter both starting point and destination.");
    return;
  }

  try {
    setIsSearching(true);
    setLocationError("");

    const [startLocation, destinationLocation] = await Promise.all([
  startCoordinates?.name === start
    ? Promise.resolve(startCoordinates)
    : searchLocation(start),

  destinationCoordinates?.name === destination
    ? Promise.resolve(destinationCoordinates)
    : searchLocation(destination),
]);

    console.log("Starting location:", startLocation);
    console.log("Destination:", destinationLocation);

    const routes = await getRoutes(startLocation, destinationLocation);
    setStartCoordinates(startLocation);
setDestinationCoordinates(destinationLocation);
setRoutes(routes);
setSelectedRoute(routes[0].id);

// Save this journey to Recent Journeys
const selectedRouteData = routes[0];


try {
  const savedJourney = await saveJourney({
    start_location: startLocation.name,
    destination: destinationLocation.name,
    distance: selectedRouteData.distance,
    duration: selectedRouteData.duration,
    selected_route: selectedRouteData,
  });

  setRecentJourneys((previous) =>
    [savedJourney, ...previous].slice(0, 5)
  );

  console.log("Journey saved successfully!");
} catch (saveError) {

  console.error("Journey could not be saved:", saveError);
}

    console.log("Available routes:", routes);

    console.log("Route calculation successful!");

} catch (error) {
  console.error("Route search failed:", error);

  if (error.message === "Failed to fetch") {
    setLocationError(
      "Unable to connect to the routing service. Please check your internet connection and try again."
    );
  } else {
    setLocationError(
      error.message || "Something went wrong. Please try again."
    );
  }
} finally {
    setIsSearching(false);
  }
};


const handleUseCurrentLocation = () => {
  if (!navigator.geolocation) {
    setLocationError("Geolocation is not supported by your browser.");
    return;
  }

  setLocationError("");
  setIsDetectingLocation(true);
  navigator.geolocation.getCurrentPosition(
    async (position) => {
      try {
        const { latitude, longitude } = position.coords;

        console.log("Current GPS location:", latitude, longitude);

        const currentLocation = await reverseGeocode(
          latitude,
          longitude
        );

        setStart(currentLocation.name);
        setStartCoordinates(currentLocation);
        setIsCurrentLocation(true);

        console.log("Detected address:", currentLocation);
      } catch (error) {
        console.error("Reverse geocoding failed:", error);

        setLocationError(
          error.message || "Unable to identify your current location."
        );
      }   finally {
  setIsDetectingLocation(false);
}
    },
    (error) => {
      console.error("Location detection failed:", error);
      setIsDetectingLocation(false);
      setLocationError(
        "Unable to detect your location. Please allow location access."
      );
    },
    {
      enableHighAccuracy: true,
      timeout: 15000,
      maximumAge: 0,
    }
  );
};


const handleStartNavigation = () => {
  if (!navigator.geolocation) {
    setLocationError("Live location is not supported by your browser.");
    return;
  }

  if (watchIdRef.current !== null) {
    return;
  }

  setLocationError("");
  setIsNavigating(true);

  watchIdRef.current = navigator.geolocation.watchPosition(
    (position) => {
      const { latitude, longitude, speed } = position.coords;

      setLiveLocation({
        latitude,
        longitude,
      });

      const activeRoute = routes.find(
  (route) => route.id === selectedRoute
);

if (activeRoute) {
  const remaining = calculateRemainingDistance(
    activeRoute.coordinates,
    { latitude, longitude }
  );

  const distanceFromRoute = calculateDistanceFromRoute(
  activeRoute.coordinates,
  { latitude, longitude }
);

if (distanceFromRoute !== null) {
  if (distanceFromRoute > 50) {
    deviationCountRef.current += 1;

    if (deviationCountRef.current >= 2) {
      setIsRouteDeviated(true);
    }
  } else {
    deviationCountRef.current = 0;

    if (distanceFromRoute < 35) {
      setIsRouteDeviated(false);
    }
  }
}

  setRemainingDistance(remaining);

  const originalDistance = activeRoute.distanceValue;
  const originalDuration = parseInt(activeRoute.duration, 10);

  const averageSpeed =
    originalDistance > 0 && originalDuration > 0
      ? (originalDistance / originalDuration) * 60
      : 0;

  const effectiveSpeed =
    speed !== null && speed > 1
      ? speed * 3.6
      : averageSpeed;

  if (remaining !== null && effectiveSpeed > 0) {
    setRemainingTime((remaining / effectiveSpeed) * 60);
  } else {
    setRemainingTime(null);
  }
}

      setLiveSpeed(
        speed !== null ? Math.max(0, speed * 3.6) : 0
      );
    },
    (error) => {
      console.error("Live tracking error:", error);

      setLocationError(
        "Unable to track your live location. Please check location permissions."
      );

      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }

      setIsNavigating(false);
    },
    {
      enableHighAccuracy: true,
      maximumAge: 1000,
      timeout: 15000,
    }
  );
};

const handleStopNavigation = () => {
  if (watchIdRef.current !== null) {
    navigator.geolocation.clearWatch(watchIdRef.current);
    watchIdRef.current = null;
  }

  setIsNavigating(false);
  setLiveLocation(null);
  setLiveSpeed(0);
  setRemainingDistance(null);
  setRemainingTime(null);
  setIsRouteDeviated(false);
  deviationCountRef.current = 0;
};




const handleChatSubmit = async (event) => {
  event.preventDefault();

  const question = chatInput.trim();

  if (!question || isChatLoading) return;

  if (!routes.length) {
    setChatError("Please search for a route first before asking questions.");
    return;
  }

  setChatMessages((previous) => [
    ...previous,
    { role: "user", content: question },
  ]);

  setChatInput("");
  setChatError("");
  setIsChatLoading(true);

  try {
    const answer = await askAssistant(
      question,
      routes.map(({ name, distance, duration, description }) => ({
        name,
        distance,
        duration,
        description,
      }))
    );

    setChatMessages((previous) => [
      ...previous,
      { role: "assistant", content: answer },
    ]);
  } catch (error) {
    setChatError(
      error.message || "Unable to connect to the AI assistant."
    );
  } finally {
    setIsChatLoading(false);
  }
};


  const [menuOpen, setMenuOpen] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);

const [chatMessages, setChatMessages] = useState([
  {
    role: "assistant",
    content:
      "Hey! I'm your RouteSmart AI assistant. Ask me anything about your available routes!",
  },
]);

const [chatInput, setChatInput] = useState("");
const [isChatLoading, setIsChatLoading] = useState(false);
const [chatError, setChatError] = useState("");


const selected = routes.find((route) => route.id === selectedRoute) || {
  name: "No route selected",
  distance: "-- km",
  duration: "-- min",
};

useEffect(() => {
  return () => {
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
    }
  };
}, []);


  return (
    <div className="app-shell">
      <aside className={`sidebar ${menuOpen ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-icon">
            <Navigation size={23} />
          </div>
          <div>
            <h2>Route<span>Smart</span></h2>
            <p>INTELLIGENT JOURNEYS</p>
          </div>
        </div>

        <div className="sidebar-label">WORKSPACE</div>

        <nav className="nav-menu">
          <a className="nav-item active" href="#explore">
            <Compass size={19} /> Explore routes
          </a>
          <a className="nav-item" href="#saved">
            <History size={19} /> Recent journeys
          </a>
          <a className="nav-item" href="#assistant">
            <Bot size={19} /> AI assistant
          </a>
        </nav>

        <div className="sidebar-label tools-label">PREFERENCES</div>

        <nav className="nav-menu">
          <a className="nav-item" href="#settings">
            <Settings size={19} /> Settings
          </a>
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-glow">
            <Sparkles size={20} />
            <h3>Travel smarter.</h3>
            <p>Discover better routes with intelligent distance comparison.</p>
          </div>
          <div className="profile">
            <div className="avatar">P</div>
            <div>
              <strong>Route Explorer</strong>
              <span>Welcome aboard</span>
            </div>
          </div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <button
            className="mobile-menu"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Toggle menu"
          >
            <Menu size={22} />
          </button>

          <div className="breadcrumb">
            Workspace <ChevronRight size={15} /> <span>Explore</span>
          </div>

          <div className="topbar-right">
            <div className="system-status">
              <span className="status-dot"></span>
              Navigation system ready
            </div>
            <div className="top-avatar">P</div>
          </div>
        </header>

        <section className="workspace" id="explore">
          <div className="heading-row">
            <div>
              <motion.div
                className="eyebrow"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
              >
                <Sparkles size={14} /> INTELLIGENT DISTANCE PLANNING
              </motion.div>

              <motion.h1
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
              >
                Every journey.
                <br />
                <span>A smarter route.</span>
              </motion.h1>

              <p className="page-description">
                Explore alternative paths. Compare distances. Choose your way.
              </p>
            </div>

            <div className="map-coordinates">
              <Compass size={18} />
              <span>EXPLORE THE MAP</span>
            </div>
          </div>

          <div className="planner-layout">
            <motion.section
              className="control-panel"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5 }}
            >
              <div className="panel-heading">
                <div>
                  <span className="section-kicker">YOUR JOURNEY</span>
                  <h2>Plan a route</h2>
                </div>
                <div className="panel-icon">
                  <Route size={20} />
                </div>
              </div>


<div className="location-inputs">
  <div className="location-line"></div>

  {/* STARTING POINT */}
  <label className="location-field">
    <span className="field-icon origin-icon">
      <MapPin size={17} />
    </span>

    <span className="field-content">
      <small>STARTING POINT</small>

      <input
        value={start}
        onFocus={() => setShowStartSuggestions(true)}
        onChange={(e) => {
          setStart(e.target.value);
          setStartCoordinates(null);
          setIsCurrentLocation(false);
          setStartSuggestions([]);
          setShowStartSuggestions(true);
        }}
        placeholder="Enter starting location"
      />

      {showStartSuggestions && startSuggestions.length > 0 && (
        <div className="location-suggestions">
          {startSuggestions.map((location, index) => (
            <button
              type="button"
              className="location-suggestion"
              key={`${location.latitude}-${location.longitude}-${index}`}
              onClick={() => {
                selectedStartSuggestion.current = true;
                setStart(location.name);
                setStartCoordinates(location);
                setIsCurrentLocation(false);
                setStartSuggestions([]);
                setShowStartSuggestions(false);
              }}
            >
              <MapPin size={15} />
              <span>{location.name}</span>
            </button>
          ))}
        </div>
      )}

      <button
        type="button"
        className={`current-location-button ${
          isCurrentLocation && !isDetectingLocation
            ? "location-detected"
            : ""
        }`}
        onClick={handleUseCurrentLocation}
        disabled={isDetectingLocation}
      >
        {isDetectingLocation ? (
          <>
            <MapPin size={15} />
            Detecting location...
          </>
        ) : isCurrentLocation ? (
          <>
            <MapPin size={15} />
            Current location detected
            <span className="location-success-dot"></span>
          </>
        ) : (
          <>
            <MapPin size={15} />
            Use my current location
          </>
        )}
      </button>
    </span>
  </label>

  {/* DESTINATION */}
  <label className="location-field">
    <span className="field-icon destination-icon">
      <MapPin size={17} />
    </span>

    <span className="field-content">
      <small>DESTINATION</small>

      <input
        value={destination}
        onFocus={() => setShowDestinationSuggestions(true)}
        onChange={(e) => {
          setDestination(e.target.value);
          setDestinationCoordinates(null);
          setDestinationSuggestions([]);
          setShowDestinationSuggestions(true);
        }}
        placeholder="Where are you going?"
      />

      {showDestinationSuggestions && destinationSuggestions.length > 0 && (
        <div className="location-suggestions">
          {destinationSuggestions.map((location, index) => (
            <button
              type="button"
              className="location-suggestion"
              key={`${location.latitude}-${location.longitude}-${index}`}
              onClick={() => {
                selectedDestinationSuggestion.current = true;
                setDestination(location.name);
                setDestinationCoordinates(location);
                setDestinationSuggestions([]);
                setShowDestinationSuggestions(false);
              }}
            >
              <MapPin size={15} />
              <span>{location.name}</span>
            </button>
          ))}
        </div>
      )}
    </span>
  </label>
</div>



<button
  className="primary-button"
  onClick={handleRouteSearch}
  disabled={isSearching}
>
  <Search size={18} />
  {isSearching ? "Finding locations..." : "Explore routes"}
  <ArrowUpRight size={18} />
</button>
{locationError && (
  <p className="location-error">{locationError}</p>
)}


              <div className="results-heading">
                <div>
                  <span className="section-kicker">ROUTE OPTIONS</span>
                  <h3>Distance comparison</h3>
                </div>
               <span className="route-count">
  {String(routes.length).padStart(2, "0")} OPTIONS
</span>
              </div>

              <div className="route-list">
                {routes.map((route, index) => (
                  <motion.button
                    key={route.id}
                    className={`route-card ${selectedRoute === route.id ? "selected" : ""}`}
                    onClick={() => setSelectedRoute(route.id)}
                    whileHover={{ y: -3 }}
                    whileTap={{ scale: 0.98 }}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 + index * 0.1 }}
                  >
                    <div
                      className="route-color"
                      style={{ background: route.color }}
                    ></div>
                    <div className="route-info">
                      <div className="route-name-row">
                        <strong>{route.name}</strong>
                        {index === 0 && (
                          <span className="shortest-badge">SHORTEST</span>
                        )}
                      </div>
                      <span>{route.description}</span>
                      <div className="route-metrics">
                        <span><Ruler size={14} /> {route.distance}</span>
                        <span><Clock3 size={14} /> {route.duration}</span>
                      </div>
                    </div>
                    <ChevronRight size={18} className="route-arrow" />
                  </motion.button>
                ))}
              </div>


{isNavigating ? (
  <div className="navigation-controls">
    <div className="navigation-status">
      <span className="status-dot"></span>
      <strong>Live navigation active</strong>
    </div>

    {isRouteDeviated && (
  <div className="route-deviation-alert">
    <strong>⚠️ Route deviation detected!</strong>
    <p>You appear to be away from your selected route.</p>
  </div>
)}

    <div className="navigation-speed">
      <span>Current speed</span>
      <strong>{liveSpeed.toFixed(1)} km/h</strong>
    </div>

    <div className="navigation-speed">
  <span>Remaining distance</span>
  <strong>
    {remainingDistance !== null
      ? `${remainingDistance.toFixed(2)} km`
      : "Calculating..."}
  </strong>
</div>

<div className="navigation-speed">
  <span>Estimated time remaining</span>
  <strong>
    {remainingTime !== null
      ? remainingTime >= 60
        ? `${Math.floor(remainingTime / 60)} hr ${Math.ceil(remainingTime % 60)} min`
        : `${Math.ceil(remainingTime)} min`
      : "Calculating..."}
  </strong>
</div>



    <button
      type="button"
      className="delete-journey-button"
      onClick={handleStopNavigation}
    >
      Stop Navigation
    </button>
  </div>
) : (
  <div className="navigation-controls">
    <button
      type="button"
      className="primary-button"
      onClick={handleStartNavigation}
      disabled={routes.length === 0}
    >
      <Navigation size={18} />
      Start Navigation
      <ArrowUpRight size={18} />
    </button>
    <p>Explore a route first to start live GPS navigation.</p>
  </div>
)}


              <div className="assistant-card" id="assistant">
                <div className="assistant-icon">
                  <Bot size={22} />
                </div>
                <div className="assistant-copy">
                  <strong>Meet your route assistant</strong>
                  <p>Need help comparing your journeys?</p>
                </div>
                <button
                  aria-label="Open assistant"
                  onClick={() => setAssistantOpen(true)}
                >
                  <ArrowUpRight size={18} />
                </button>
              </div>
            </motion.section>

            <motion.section
              className="map-section"
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6 }}
            >
              <div className="map-top-overlay">
                <div className="map-location">
                  <div className="live-map-dot"></div>
                  <div>
                    <strong>Map exploration</strong>
                    <span>Bengaluru, India</span>
                  </div>
                </div>
                <button className="map-action" title="Locate me">
                  <LocateFixed size={18} />
                </button>
              </div>


<MapContainer
  key={
    startCoordinates
      ? `${startCoordinates.latitude}-${startCoordinates.longitude}`
      : "default-map"
  }
  center={
    startCoordinates
      ? [startCoordinates.latitude, startCoordinates.longitude]
      : [12.981, 77.607]
  }
  zoom={startCoordinates ? 8 : 13}
  zoomControl={false}
  scrollWheelZoom={true}
  className="real-map"
>

<FitSelectedRoute
  routes={routes}
  selectedRoute={selectedRoute}
/>

<FollowLiveLocation
  liveLocation={liveLocation}
  isNavigating={isNavigating}
/>


  <TileLayer
    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
  />

  {routes.map((route, index) => (
    <Polyline
      key={route.id}
      positions={route.coordinates}
      pathOptions={{
        color:
          selectedRoute === route.id
            ? "#32e6bd"
            : ["#8b83ff", "#f6a84d", "#4da6ff"][index % 3],
        weight: selectedRoute === route.id ? 7 : 4,
        opacity: selectedRoute === route.id ? 1 : 0.45,
      }}
    />
  ))}

  {routes.length > 0 && (
    <>
      <CircleMarker
        center={routes.find((route) => route.id === selectedRoute)?.coordinates[0] || routes[0].coordinates[0]}
        radius={9}
        pathOptions={{
          color: "#ffffff",
          fillColor: "#32e6bd",
          fillOpacity: 1,
          weight: 3,
        }}
      />

      <CircleMarker
        center={
          routes.find((route) => route.id === selectedRoute)?.coordinates.at(-1) ||
          routes[0].coordinates.at(-1)
        }
        radius={9}
        pathOptions={{
          color: "#ffffff",
          fillColor: "#8b83ff",
          fillOpacity: 1,
          weight: 3,
        }}
      />
    </>
  )}

  {isNavigating && liveLocation && (
  <CircleMarker
    center={[
      liveLocation.latitude,
      liveLocation.longitude,
    ]}
    radius={11}
    pathOptions={{
      color: "#ffffff",
      fillColor: "#2196f3",
      fillOpacity: 1,
      weight: 4,
    }}
  />
)}


  <ZoomControl position="bottomright" />
</MapContainer>


              <div className="map-bottom-overlay">
                <div>
                  <span>SELECTED JOURNEY</span>
                  <strong>{selected.name}</strong>
                </div>
                <div className="map-distance">
                  <strong>{selected.distance}</strong>
                  <span>{selected.duration} estimated</span>
                </div>
              </div>

              <div className="map-legend">
                <span><i className="legend-origin"></i> Start</span>
                <span><i className="legend-destination"></i> Destination</span>
              </div>
            </motion.section>
          </div>

<section className="recent-journeys" id="saved">
  <div className="results-heading">
  <div>
    <span className="section-kicker">YOUR TRAVEL ACTIVITY</span>
    <h3>Recent journeys</h3>
  </div>

  <div className="recent-journeys-heading-actions">
    <span className="route-count">
      {recentJourneys.length} SAVED
    </span>

    {recentJourneys.length > 0 && (
      <button
        className="delete-all-journeys-button"
        onClick={handleDeleteAllJourneys}
      >
        Delete all
      </button>
    )}
  </div>
</div>

  {isHistoryLoading ? (
    <p>Loading your recent journeys...</p>
  ) : historyError ? (
    <p className="location-error">{historyError}</p>
  ) : recentJourneys.length === 0 ? (
    <p>No journeys saved yet. Explore a route to get started!</p>
  ) : (
    <div className="journey-list">
      {recentJourneys.map((journey) => (
        <div className="journey-card" key={journey.id}>
          <div className="journey-details">
            <strong>{journey.start_location}</strong>
            <span>↓</span>
            <strong>{journey.destination}</strong>

            <div className="route-metrics">
              <span><Ruler size={14} /> {journey.distance}</span>
              <span><Clock3 size={14} /> {journey.duration}</span>
            </div>

            <small>
              {new Date(journey.created_at).toLocaleString()}
            </small>
          </div>

          <div className="journey-actions">
  <button
    className="primary-button"
    onClick={() => handleReopenJourney(journey.id)}
  >
    Reopen journey <ArrowUpRight size={16} />
  </button>

  <button
    className="delete-journey-button"
    onClick={() => handleDeleteJourney(journey.id)}
  >
    Delete
  </button>
</div>
        </div>
      ))}
    </div>
  )}
</section>


          <footer className="page-footer">
            <span>© 2026 RouteSmart</span>
            <span>EXPLORE SMARTER · TRAVEL BETTER</span>
            <span>Maps © OpenStreetMap contributors</span>
          </footer>
        </section>
      </main>

      {assistantOpen && (
  <motion.div
    className="chatbot-window"
    initial={{ opacity: 0, y: 25, scale: 0.95 }}
    animate={{ opacity: 1, y: 0, scale: 1 }}
    exit={{ opacity: 0, y: 25, scale: 0.95 }}
  >
    <div className="chatbot-header">
      <div className="chatbot-brand">
        <div className="chatbot-brand-icon">
          <Bot size={21} />
        </div>

        <div>
          <strong>RouteSmart AI</strong>
          <span>Gemini-powered assistant</span>
        </div>
      </div>

      <button
        className="chatbot-close"
        onClick={() => setAssistantOpen(false)}
        aria-label="Close chatbot"
      >
        <X size={19} />
      </button>
    </div>

    <div className="chatbot-messages">
      {chatMessages.map((message, index) => (
        <div
          key={index}
          className={`chat-message ${message.role}`}
        >
          {message.role === "assistant" && (
            <Bot size={16} />
          )}

          <div className="message-bubble">
            {message.content}
          </div>
        </div>
      ))}

      {isChatLoading && (
        <div className="chat-message assistant">
          <Bot size={16} />
          <div className="message-bubble typing-indicator">
            Gemini is thinking...
          </div>
        </div>
      )}
    </div>

    {chatError && (
      <p className="chat-error">{chatError}</p>
    )}

    <form
      className="chatbot-input-area"
      onSubmit={handleChatSubmit}
    >
      <input
        type="text"
        placeholder="Ask about your routes..."
        value={chatInput}
        onChange={(event) => setChatInput(event.target.value)}
        disabled={isChatLoading}
      />

      <button
        type="submit"
        disabled={isChatLoading || !chatInput.trim()}
        aria-label="Send message"
      >
        <Send size={17} />
      </button>
    </form>
  </motion.div>
)}
    </div>
  );
}

export default App;
