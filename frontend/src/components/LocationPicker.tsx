import React, { useState, useEffect, useRef } from 'react';
import {
  MapPin,
  Crosshair,
  CheckCircle2,
  AlertTriangle,
  Info,
  Navigation,
  Loader2,
  Map as MapIcon,
  HelpCircle
} from 'lucide-react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Button } from './ui/Button';
import { Input } from './ui/Input';
import { useToast } from '../contexts/ToastContext';
import { IncidentLocation } from '../services/api';

interface LocationPickerProps {
  value: IncidentLocation;
  onChange: (location: IncidentLocation) => void;
  disabled?: boolean;
}

export const LocationPicker: React.FC<LocationPickerProps> = ({
  value,
  onChange,
  disabled = false,
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);

  const [isLocating, setIsLocating] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const { toast } = useToast();
  const valueRef = useRef(value);
  const setMapLocationRef = useRef<(latitude: number, longitude: number) => void>(() => undefined);
  valueRef.current = value;

  // Local editable form fields
  const [roadName, setRoadName] = useState(value.road_name || '');
  const [landmark, setLandmark] = useState(value.landmark || '');
  const hasInitialCoordinates = value.latitude !== 0 || value.longitude !== 0;
  const [manualLat, setManualLat] = useState(hasInitialCoordinates ? value.latitude.toString() : '');
  const [manualLng, setManualLng] = useState(hasInitialCoordinates ? value.longitude.toString() : '');

  // Custom DivIcon for Leaflet to prevent bundler 404 image errors
  const createCustomPin = (isConfirmed: boolean) => {
    return L.divIcon({
      className: 'civic-custom-map-pin',
      html: `
        <div style="position: relative; display: flex; flex-direction: column; align-items: center; cursor: grab;">
          <div style="
            width: 32px;
            height: 32px;
            border-radius: 50% 50% 50% 0;
            background: ${isConfirmed ? '#059669' : '#dc2626'};
            transform: rotate(-45deg);
            display: flex;
            align-items: center;
            justify-content: center;
            box-shadow: 0 4px 10px rgba(0,0,0,0.35);
            border: 2px solid #ffffff;
          ">
            <div style="
              width: 12px;
              height: 12px;
              border-radius: 50%;
              background: #ffffff;
              transform: rotate(45deg);
            "></div>
          </div>
          <div style="
            width: 14px;
            height: 4px;
            background: rgba(0,0,0,0.25);
            border-radius: 50%;
            margin-top: 2px;
            filter: blur(1px);
          "></div>
        </div>
      `,
      iconSize: [32, 42],
      iconAnchor: [16, 42],
    });
  };

  // Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const hasCoordinates = value.latitude !== 0 || value.longitude !== 0;
    const initialLat = hasCoordinates ? value.latitude : 7.8731;
    const initialLng = hasCoordinates ? value.longitude : 80.7718;

    const map = L.map(mapContainerRef.current, {
      center: [initialLat, initialLng],
      zoom: hasCoordinates ? 15 : 7,
      zoomControl: true,
      attributionControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors | CivicSense 🇱🇰',
    }).addTo(map);

    const applyCoordinates = (latitude: number, longitude: number) => {
      const nextValue = {
        ...valueRef.current,
        latitude,
        longitude,
        citizen_confirmed: false,
        confirmation_timestamp: undefined,
      };
      valueRef.current = nextValue;
      setManualLat(latitude.toString());
      setManualLng(longitude.toString());
      onChange(nextValue);
    };

    const bindMarker = (marker: L.Marker) => {
      marker.on('dragend', () => {
        const pos = marker.getLatLng();
        applyCoordinates(
          parseFloat(pos.lat.toFixed(6)),
          parseFloat(pos.lng.toFixed(6))
        );
      });
    };

    const setMapLocation = (latitude: number, longitude: number) => {
      let marker = markerRef.current;
      if (!marker) {
        marker = L.marker([latitude, longitude], {
          draggable: !disabled,
          icon: createCustomPin(false),
        }).addTo(map);
        markerRef.current = marker;
        bindMarker(marker);
      } else {
        marker.setLatLng([latitude, longitude]);
      }
      map.panTo([latitude, longitude]);
      applyCoordinates(latitude, longitude);
    };

    if (hasCoordinates) {
      const marker = L.marker([initialLat, initialLng], {
        draggable: !disabled,
        icon: createCustomPin(value.citizen_confirmed),
      }).addTo(map);
      markerRef.current = marker;
      bindMarker(marker);
    }

    setMapLocationRef.current = setMapLocation;

    // Map click event
    map.on('click', (e: L.LeafletMouseEvent) => {
      if (disabled) return;
      const clickedLat = parseFloat(e.latlng.lat.toFixed(6));
      const clickedLng = parseFloat(e.latlng.lng.toFixed(6));
      setMapLocation(clickedLat, clickedLng);
    });

    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      markerRef.current = null;
      setMapLocationRef.current = () => undefined;
    };
  }, []);

  // Sync external value changes to map marker
  useEffect(() => {
    const hasCoordinates = value.latitude !== 0 || value.longitude !== 0;
    if (hasCoordinates && mapInstanceRef.current) {
      markerRef.current?.setLatLng([value.latitude, value.longitude]);
      markerRef.current?.setIcon(createCustomPin(value.citizen_confirmed));
      mapInstanceRef.current.panTo([value.latitude, value.longitude]);
    } else if (!hasCoordinates) {
      markerRef.current?.remove();
      markerRef.current = null;
      mapInstanceRef.current?.setView([7.8731, 80.7718], 7);
    }
    setManualLat(hasCoordinates ? value.latitude.toString() : '');
    setManualLng(hasCoordinates ? value.longitude.toString() : '');
    setRoadName(value.road_name || '');
    setLandmark(value.landmark || '');
  }, [value.latitude, value.longitude, value.citizen_confirmed]);

  // Browser Geolocation API Handler
  const handleLocateMe = () => {
    if (!navigator.geolocation) {
      setGeoError('Geolocation is not supported by your browser.');
      return;
    }

    setIsLocating(true);
    setGeoError(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setIsLocating(false);
        const lat = parseFloat(position.coords.latitude.toFixed(6));
        const lng = parseFloat(position.coords.longitude.toFixed(6));
        const acc = Math.round(position.coords.accuracy);
        setAccuracy(acc);

        toast.info(`Acquired GPS position (±${acc}m). Please confirm location below.`, {
          title: 'GPS Coordinates'
        });

        if (mapInstanceRef.current) {
          mapInstanceRef.current.setView([lat, lng], 17);
        }
        setMapLocationRef.current(lat, lng);
      },
      (error) => {
        setIsLocating(false);
        let errorMsg = 'Failed to retrieve location.';
        switch (error.code) {
          case error.PERMISSION_DENIED:
            errorMsg = 'Location permission was denied. Please click on the map or type coordinates manually.';
            break;
          case error.POSITION_UNAVAILABLE:
            errorMsg = 'GPS location information is currently unavailable.';
            break;
          case error.TIMEOUT:
            errorMsg = 'Location request timed out. Please try again or place marker manually.';
            break;
        }
        setGeoError(errorMsg);
        toast.error(errorMsg, { title: 'GPS Location Error' });
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  };

  // Manual Coordinates Change Handler
  const handleManualCoordUpdate = (newLatStr: string, newLngStr: string) => {
    setManualLat(newLatStr);
    setManualLng(newLngStr);
    const parsedLat = parseFloat(newLatStr);
    const parsedLng = parseFloat(newLngStr);

    if (!isNaN(parsedLat) && !isNaN(parsedLng) && parsedLat >= -90 && parsedLat <= 90 && parsedLng >= -180 && parsedLng <= 180) {
      if (mapInstanceRef.current && markerRef.current) {
        mapInstanceRef.current.panTo([parsedLat, parsedLng]);
      }
      setMapLocationRef.current(parsedLat, parsedLng);
    }
  };

  // Road Name / Landmark Change Handler
  const handleTextDetailsChange = (newRoad: string, newLandmark: string) => {
    setRoadName(newRoad);
    setLandmark(newLandmark);
    onChange({
      ...value,
      road_name: newRoad,
      landmark: newLandmark,
    });
  };

  // Explicit Citizen Confirmation Toggle
  const handleConfirmLocation = () => {
    if (value.latitude === 0 && value.longitude === 0) {
      const message = 'Select a location on the map or use GPS before confirming.';
      setGeoError(message);
      toast.error(message, { title: 'Location Required' });
      return;
    }
    toast.success(`Location calibrated: ${roadName || 'Road Reserve'} [${value.latitude.toFixed(4)}°N, ${value.longitude.toFixed(4)}°E]`, {
      title: 'Location Calibrated'
    });
    onChange({
      ...value,
      road_name: roadName,
      landmark: landmark,
      citizen_confirmed: true,
      confirmation_timestamp: new Date().toISOString(),
    });
  };

  return (
    <div className="space-y-4">
      {/* Geolocation Controls & Accuracy Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-center space-x-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleLocateMe}
            disabled={isLocating || disabled}
            className="flex items-center space-x-1.5 bg-white border-slate-300 text-slate-700 hover:bg-slate-50"
          >
            {isLocating ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-brand-600" />
            ) : (
              <Crosshair className="w-3.5 h-3.5 text-brand-600" />
            )}
            <span>{isLocating ? 'Acquiring GPS...' : 'Use Current GPS'}</span>
          </Button>

          {accuracy !== null && (
            <span className="text-[11px] text-slate-500 font-mono bg-slate-100 px-2 py-1 rounded border border-slate-200">
              GPS Accuracy: ±{accuracy}m
            </span>
          )}
        </div>

        {/* Status Badge */}
        <div>
          {value.citizen_confirmed ? (
            <div className="inline-flex items-center space-x-1 text-xs font-semibold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-300">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>Location Verified by Citizen</span>
            </div>
          ) : (
            <div className="inline-flex items-center space-x-1 text-xs font-semibold text-amber-800 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-300">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
              <span>Confirmation Required</span>
            </div>
          )}
        </div>
      </div>

      {/* Geolocation Error Alert */}
      {geoError && (
        <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-800 flex items-start space-x-2">
          <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            <span className="font-semibold">GPS Note: </span>
            <span>{geoError}</span>
          </div>
        </div>
      )}

      {/* Interactive Leaflet Map Container */}
      <div className="relative rounded-xl overflow-hidden border border-slate-300 shadow-inner bg-slate-100">
        <div
          ref={mapContainerRef}
          className="w-full h-64 sm:h-72 z-0"
          style={{ minHeight: '260px' }}
        />

        {/* Map Overlay Instruction Banner */}
        <div className="absolute top-2 left-2 right-2 z-[400] pointer-events-none">
          <div className="bg-slate-900/85 backdrop-blur-sm text-white px-3 py-1.5 rounded-lg text-[11px] flex items-center justify-between shadow-md">
            <span className="flex items-center space-x-1.5">
              <Navigation className="w-3.5 h-3.5 text-teal-400" />
              <span>
                {value.latitude === 0 && value.longitude === 0
                  ? 'Click the map or use GPS to select the incident location'
                  : 'Drag marker or click road carriageway to set exact incident spot'}
              </span>
            </span>
            {(value.latitude !== 0 || value.longitude !== 0) && (
              <span className="font-mono text-slate-300 hidden md:inline">
                [{value.latitude.toFixed(4)}, {value.longitude.toFixed(4)}]
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Manual Coordinate & Road Name Inputs */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
        <div>
          <label className="text-xs font-bold text-slate-700 block mb-1">
            Road Name / Highway Classification <span className="text-red-500">*</span>
          </label>
          <Input
            value={roadName}
            onChange={(e) => handleTextDetailsChange(e.target.value, landmark)}
            placeholder="Enter the road name or classification"
            className="text-xs"
          />
          <p className="text-[10px] text-slate-400 mt-0.5">
            Confirm the road classification with the relevant routing authority.
          </p>
        </div>

        <div>
          <label className="text-xs font-bold text-slate-700 block mb-1">
            Nearby Landmark / Junction
          </label>
          <Input
            value={landmark}
            onChange={(e) => handleTextDetailsChange(roadName, e.target.value)}
            placeholder="Enter a nearby landmark or junction"
            className="text-xs"
          />
          <p className="text-[10px] text-slate-400 mt-0.5">
            Helps dispatch crews identify exact physical boundaries.
          </p>
        </div>
      </div>

      {/* Lat / Lng Display & Manual Override */}
      <div className="grid grid-cols-2 gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200">
        <div>
          <label className="text-[11px] font-semibold text-slate-600 block mb-1">
            Latitude (°N)
          </label>
          <Input
            type="number"
            step="0.0001"
            value={manualLat}
            onChange={(e) => handleManualCoordUpdate(e.target.value, manualLng)}
            className="text-xs font-mono bg-white"
          />
        </div>
        <div>
          <label className="text-[11px] font-semibold text-slate-600 block mb-1">
            Longitude (°E)
          </label>
          <Input
            type="number"
            step="0.0001"
            value={manualLng}
            onChange={(e) => handleManualCoordUpdate(manualLat, e.target.value)}
            className="text-xs font-mono bg-white"
          />
        </div>
      </div>

      {/* Clear Citizen Confirmation Button */}
      <div className="pt-1">
        {value.citizen_confirmed ? (
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
              <div>
                <p className="text-xs font-bold text-emerald-900">
                  Location Verified by Citizen
                </p>
                <p className="text-[11px] text-emerald-700">
                  {value.road_name ? `Road: ${value.road_name}` : 'Coordinates locked'}{' '}
                  {value.confirmation_timestamp && `(${new Date(value.confirmation_timestamp).toLocaleTimeString()})`}
                </p>
              </div>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onChange({ ...value, citizen_confirmed: false })}
              className="text-xs text-slate-600 border-emerald-300 hover:bg-emerald-100"
            >
              Modify Location
            </Button>
          </div>
        ) : (
          <Button
            type="button"
            variant="primary"
            onClick={handleConfirmLocation}
            className="w-full bg-teal-600 hover:bg-teal-700 text-white font-semibold py-2.5 shadow-sm"
          >
            <CheckCircle2 className="w-4 h-4 mr-2" />
            <span>Confirm Incident Location</span>
          </Button>
        )}
      </div>

      {/* Disclaimer on Safety & Statutory Rule */}
      <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-[11px] text-slate-500 flex items-start space-x-2">
        <Info className="w-4 h-4 text-slate-400 flex-shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong>Citizen Verification Mandate:</strong> Browser GPS and image evidence are
          advisory only. Under Sri Lankan statutory procedure, an incident location must be confirmed
          by a citizen before municipal or highway dispatch tickets are generated.
        </p>
      </div>
    </div>
  );
};
