
import { useState } from "react";
import {
  GoogleMap,
  LoadScript,
  Marker,
} from "@react-google-maps/api";

interface ConfirmedLocation {
  address: string;
  latitude: number;
  longitude: number;
  city: string;
  state: string;
}

interface GoogleMapLocationProps {
  onLocationSelect?: (location: ConfirmedLocation) => void;
}

const containerStyle = {
  width: "100%",
  height: "350px",
};

const defaultCenter = {
  lat: 20.5937,
  lng: 78.9629,
};

const GoogleMapLocation = ({
  onLocationSelect,
}: GoogleMapLocationProps) => {
  const [selectedLocation, setSelectedLocation] =
    useState(defaultCenter);

  const [selectedAddress, setSelectedAddress] =
    useState("");

  const [city, setCity] = useState("");
  const [state, setState] = useState("");

  const [isConfirmed, setIsConfirmed] = useState(false);
  const [isFindingAddress, setIsFindingAddress] =
    useState(false);

  const [error, setError] = useState("");

  const handleMapClick = (
    event: google.maps.MapMouseEvent
  ) => {
    if (!event.latLng) return;

    const newLocation = {
      lat: event.latLng.lat(),
      lng: event.latLng.lng(),
    };

    setSelectedLocation(newLocation);
    setSelectedAddress("");
    setCity("");
    setState("");
    setIsConfirmed(false);
    setIsFindingAddress(true);
    setError("");

    const geocoder = new google.maps.Geocoder();

    geocoder.geocode(
      { location: newLocation },
      (results, status) => {
        setIsFindingAddress(false);

        if (
          status === "OK" &&
          results &&
          results.length > 0
        ) {
          const result = results[0];

          setSelectedAddress(result.formatted_address);

          let detectedCity = "";
          let detectedState = "";

          result.address_components.forEach((component) => {
            if (
              component.types.includes("locality") ||
              component.types.includes("postal_town")
            ) {
              detectedCity = component.long_name;
            }

            if (
              component.types.includes(
                "administrative_area_level_1"
              )
            ) {
              detectedState = component.long_name;
            }
          });

          // Fallback for locations where locality is unavailable.
          if (!detectedCity) {
            const sublocality = result.address_components.find(
              (component) =>
                component.types.includes("administrative_area_level_2")
            );

            detectedCity = sublocality?.long_name || "";
          }

          setCity(detectedCity);
          setState(detectedState);
        } else {
          setError(
            "We couldn't find this address. Please select another location."
          );
        }
      }
    );
  };

  const handleConfirmLocation = () => {
    if (!selectedAddress) return;

    setIsConfirmed(true);

    onLocationSelect?.({
      address: selectedAddress,
      latitude: selectedLocation.lat,
      longitude: selectedLocation.lng,
      city,
      state,
    });
  };

  return (
    <div className="w-full space-y-5">

      {/* Section Heading */}
      <div>
        <div className="flex items-center gap-2">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-100 text-orange-600">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-5 w-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={1.8}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 21s7-4.5 7-11a7 7 0 10-14 0c0 6.5 7 11 7 11z"
              />
              <circle cx="12" cy="10" r="2.5" />
            </svg>
          </span>

          <div>
            <h3 className="text-lg font-bold text-[#082D50]">
              Locate Your Delivery Address
            </h3>
            <p className="text-sm text-gray-500">
              Select your exact location on the map.
            </p>
          </div>
        </div>
      </div>

      {/* Map Card */}
      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">

        <div className="flex items-center justify-between gap-2 border-b border-gray-100 bg-gray-50 px-4 py-3">
          <p className="text-sm font-semibold text-gray-700">
            Choose your location
          </p>

          <span className="rounded-full bg-orange-100 px-3 py-1 text-xs font-semibold text-orange-700">
            Interactive Map
          </span>
        </div>

        <LoadScript
          googleMapsApiKey={
            import.meta.env.VITE_GOOGLE_MAPS_API_KEY
          }
        >
          <GoogleMap
            mapContainerStyle={containerStyle}
            center={selectedLocation}
            zoom={selectedAddress ? 15 : 5}
            onClick={handleMapClick}
            options={{
              streetViewControl: false,
              mapTypeControl: false,
              fullscreenControl: true,
              clickableIcons: false,
            }}
          >
            <Marker position={selectedLocation} />
          </GoogleMap>
        </LoadScript>

        <div className="space-y-4 p-4">

          {/* Location Instructions */}
          <div className="flex items-start gap-3 rounded-xl bg-blue-50 p-3">
            <span className="text-lg">📍</span>
            <p className="text-sm leading-relaxed text-blue-800">
              Tap or click on the map to select your delivery
              location. You can move the marker by selecting
              another point.
            </p>
          </div>

          {/* Selected Address */}
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-wider text-gray-500">
              Selected Address
            </p>

            <div className="min-h-16 rounded-xl border border-gray-200 bg-gray-50 p-3">
              {isFindingAddress ? (
                <div className="flex items-center gap-2 text-sm text-gray-500">
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-orange-500 border-t-transparent" />
                  Finding your address...
                </div>
              ) : selectedAddress ? (
                <p className="text-sm leading-relaxed text-gray-800">
                  {selectedAddress}
                </p>
              ) : (
                <p className="text-sm text-gray-400">
                  Your selected location will appear here.
                </p>
              )}
            </div>
          </div>

          {/* Error */}
          {error && (
            <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
              {error}
            </p>
          )}

          {/* Confirm Button */}
          <button
            type="button"
            onClick={handleConfirmLocation}
            disabled={
              !selectedAddress ||
              isFindingAddress ||
              isConfirmed
            }
            className={`w-full rounded-xl px-5 py-3.5 text-sm font-bold transition-all duration-200 ${
              isConfirmed
                ? "cursor-default bg-green-100 text-green-700"
                : "bg-[#F58220] text-white shadow-md shadow-orange-200 hover:bg-[#E66F12] hover:shadow-lg disabled:cursor-not-allowed disabled:bg-gray-300 disabled:shadow-none"
            }`}
          >
            {isConfirmed
              ? "✓ Location Confirmed"
              : "Confirm Delivery Location"}
          </button>

          <p className="text-center text-xs text-gray-400">
            You can still edit your address details manually.
          </p>
        </div>
      </div>
    </div>
  );
};

export default GoogleMapLocation;
