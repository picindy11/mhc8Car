import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  Map as GoogleMap,
  MapMouseEvent,
  Pin,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { isQuotaExceededMapsError, useAutocompleteSuggestions } from '../hooks/useAutocompleteSuggestions';
import { appState, showToast } from '../legacy/modules/coreAndAuth';
import {
  calculateFuel,
  renderDestinationInputs,
  setTripMode,
  transferFuelToBookingForm,
} from '../legacy/modules/fuelHotelsDashboard';

const ORIGIN_COORDS: google.maps.LatLngLiteral = { lat: 17.4156, lng: 102.7872 };
const ORIGIN_NAME = 'ศูนย์สุขภาพจิตที่ 8 อุดรธานี';

interface SelectedDestination {
  name: string;
  address: string;
  location: google.maps.LatLngLiteral;
}

interface RouteDetails {
  distanceMeters: number;
  durationMillis: number;
}

interface RouteOverlayProps {
  origin: google.maps.LatLngLiteral;
  destination: google.maps.LatLngLiteral | null;
  onRouteSummary: (details: RouteDetails | null) => void;
  onRouteLoadingChange: (loading: boolean) => void;
  onRouteError: (message: string | null) => void;
}

type ComputeRoutesPromise = ReturnType<typeof google.maps.routes.Route.computeRoutes>;

function serializeEndpoint(pt: google.maps.LatLngLiteral | null): string {
  if (!pt) return '';
  return `${pt.lat.toFixed(6)},${pt.lng.toFixed(6)}`;
}

function formatDurationThai(durationMillis: number): string {
  const totalMinutes = Math.max(1, Math.round(durationMillis / 60000));
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  if (hours === 0) return `${mins} นาที`;
  if (mins === 0) return `${hours} ชม.`;
  return `${hours} ชม. ${mins} นาที`;
}

function RouteOverlay({
  origin,
  destination,
  onRouteSummary,
  onRouteLoadingChange,
  onRouteError,
}: RouteOverlayProps) {
  const map = useMap();
  const routesLib = useMapsLibrary('routes');

  const polylinesRef = useRef<google.maps.Polyline[]>([]);
  const lastFetchedKeyRef = useRef<string | null>(null);
  const inFlightRef = useRef<{ key: string; promise: ComputeRoutesPromise } | null>(null);

  const originRef = useRef(origin);
  const destinationRef = useRef(destination);
  const onRouteSummaryRef = useRef(onRouteSummary);
  const onRouteLoadingChangeRef = useRef(onRouteLoadingChange);
  const onRouteErrorRef = useRef(onRouteError);

  useEffect(() => {
    originRef.current = origin;
    destinationRef.current = destination;
    onRouteSummaryRef.current = onRouteSummary;
    onRouteLoadingChangeRef.current = onRouteLoadingChange;
    onRouteErrorRef.current = onRouteError;
  });

  const originKey = serializeEndpoint(origin);
  const destinationKey = serializeEndpoint(destination);

  useEffect(() => {
    if (!originKey || !destinationKey) {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
      lastFetchedKeyRef.current = null;
      inFlightRef.current = null;
      onRouteSummaryRef.current(null);
      onRouteErrorRef.current(null);
      onRouteLoadingChangeRef.current(false);
      return;
    }

    if (!routesLib || !map) {
      polylinesRef.current.forEach((p) => p.setMap(null));
      onRouteLoadingChangeRef.current(false);
      return;
    }

    const requestKey = `${originKey}->${destinationKey}:DRIVING`;
    if (lastFetchedKeyRef.current === requestKey) {
      polylinesRef.current.forEach((p) => {
        if (p.getMap() !== map) p.setMap(map);
      });
      onRouteLoadingChangeRef.current(false);
      return;
    }

    let cancelled = false;
    const reusesInFlight = inFlightRef.current?.key === requestKey;
    let activePromise: ComputeRoutesPromise;

    if (reusesInFlight && inFlightRef.current) {
      activePromise = inFlightRef.current.promise;
    } else {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
      lastFetchedKeyRef.current = null;

      const destCoords = destinationRef.current;
      if (!destCoords) return;

      const request: google.maps.routes.ComputeRoutesRequest = {
        origin: originRef.current,
        destination: destCoords,
        travelMode: 'DRIVING',
        fields: ['path', 'distanceMeters', 'durationMillis', 'viewport'],
      };

      activePromise = routesLib.Route.computeRoutes(request);
      inFlightRef.current = { key: requestKey, promise: activePromise };
    }

    onRouteErrorRef.current(null);
    onRouteLoadingChangeRef.current(true);

    activePromise
      .then(({ routes }) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) {
          inFlightRef.current = null;
        }
        lastFetchedKeyRef.current = requestKey;
        onRouteLoadingChangeRef.current(false);

        if (!routes || routes.length === 0) {
          onRouteSummaryRef.current(null);
          onRouteErrorRef.current('ไม่พบเส้นทางรถยนต์ไปยังจุดหมายที่เลือก');
          return;
        }

        const primaryRoute = routes[0];
        const newPolylines = primaryRoute.createPolylines();
        newPolylines.forEach((polyline: google.maps.Polyline) => {
          polyline.setOptions({
            strokeColor: '#1d4ed8',
            strokeOpacity: 0.9,
            strokeWeight: 5,
          });
          polyline.setMap(map);
        });
        polylinesRef.current = newPolylines;

        if (primaryRoute.viewport) {
          map.fitBounds(primaryRoute.viewport);
        }

        onRouteSummaryRef.current({
          distanceMeters: primaryRoute.distanceMeters ?? 0,
          durationMillis: primaryRoute.durationMillis ?? 0,
        });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) {
          inFlightRef.current = null;
        }
        lastFetchedKeyRef.current = requestKey;
        onRouteLoadingChangeRef.current(false);
        onRouteSummaryRef.current(null);
        if (isQuotaExceededMapsError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        console.error('Error computing routes:', err);
        onRouteErrorRef.current('ไม่สามารถคำนวณเส้นทางได้ในขณะนี้ กรุณาลองเลือกจุดหมายใหม่อีกครั้ง');
      });

    return () => {
      cancelled = true;
    };
  }, [routesLib, map, originKey, destinationKey]);

  useEffect(() => {
    return () => {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
    };
  }, []);

  return null;
}

function MapsRouteWorkspace() {
  const map = useMap();
  const [searchInput, setSearchInput] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [selectedDest, setSelectedDest] = useState<SelectedDestination | null>(null);
  const [routeDetails, setRouteDetails] = useState<RouteDetails | null>(null);
  const [routeLoading, setRouteLoading] = useState(false);
  const [routeError, setRouteError] = useState<string | null>(null);
  const [selectingPlace, setSelectingPlace] = useState(false);

  const autocompleteOptions = useMemo<Partial<google.maps.places.AutocompleteRequest>>(
    () => ({
      language: 'th',
      region: 'th',
      includedRegionCodes: ['th'],
      locationBias: { center: ORIGIN_COORDS, radius: 50000 },
    }),
    []
  );

  const { suggestions, isLoading: suggestionsLoading, error: suggestionsError, resetSession } =
    useAutocompleteSuggestions(dropdownOpen ? searchInput : '', autocompleteOptions);

  const handleSelectSuggestion = useCallback(
    async (suggestion: google.maps.places.AutocompleteSuggestion) => {
      const prediction = suggestion.placePrediction;
      if (!prediction) return;

      setSelectingPlace(true);
      setDropdownOpen(false);
      setRouteError(null);

      try {
        const place = prediction.toPlace();
        await place.fetchFields({
          fields: ['displayName', 'formattedAddress', 'location', 'viewport'],
        });
        resetSession();

        if (!place.location) {
          setRouteError('ไม่พบพิกัดของสถานที่ที่เลือก กรุณาลองค้นหาใหม่ค่ะ');
          return;
        }

        const displayName =
          place.displayName || prediction.mainText?.text || prediction.text?.text || searchInput;
        const formattedAddress = place.formattedAddress || prediction.text?.text || displayName;
        const coords: google.maps.LatLngLiteral = {
          lat: place.location.lat(),
          lng: place.location.lng(),
        };

        setSearchInput(displayName);
        setSelectedDest({
          name: displayName,
          address: formattedAddress,
          location: coords,
        });

        if (map && place.viewport) {
          map.fitBounds(place.viewport);
        } else if (map) {
          map.panTo(coords);
        }
      } catch (err) {
        if (isQuotaExceededMapsError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        console.error('Place fetchFields failed:', err);
        setRouteError('ไม่สามารถดึงพิกัดสถานที่จาก Google Maps ได้ในขณะนี้');
      } finally {
        setSelectingPlace(false);
      }
    },
    [map, resetSession, searchInput]
  );

  const handleMapClick = useCallback((ev: MapMouseEvent) => {
    const latLng = ev.detail.latLng;
    if (!latLng) return;
    setDropdownOpen(false);
    setRouteError(null);
    const label = `จุดหมาย (${latLng.lat.toFixed(4)}, ${latLng.lng.toFixed(4)})`;
    setSearchInput(label);
    setSelectedDest({
      name: label,
      address: `พิกัด ${latLng.lat.toFixed(5)}, ${latLng.lng.toFixed(5)}`,
      location: { lat: latLng.lat, lng: latLng.lng },
    });
  }, []);

  const handleClearDestination = useCallback(() => {
    setSearchInput('');
    setDropdownOpen(false);
    setSelectedDest(null);
    setRouteDetails(null);
    setRouteError(null);
    resetSession();
    if (map) {
      map.panTo(ORIGIN_COORDS);
      map.setZoom(11);
    }
  }, [map, resetSession]);

  const oneWayKm = routeDetails ? Math.max(1, Math.round(routeDetails.distanceMeters / 1000)) : 0;
  const roundTripKm = oneWayKm * 2;

  const applyDistanceToFuelCalculator = useCallback(
    (scrollToFuel = true) => {
      if (!selectedDest || oneWayKm <= 0) {
        showToast('กรุณาค้นหาสถานที่หรือคลิกปักหมุดบนแผนที่ก่อนค่ะ', 'warning');
        return;
      }
      appState.fuelDestinations = [{ name: selectedDest.name, km: String(oneWayKm) }];
      setTripMode('single');
      renderDestinationInputs();
      const calc = calculateFuel();

      if (scrollToFuel) {
        const fuelEl = document.getElementById('fuelRateInput');
        if (fuelEl) {
          fuelEl.closest('.bg-white')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        showToast(
          `ส่งระยะทาง ${oneWayKm.toLocaleString()} กม. (สุทธิ ${calc.totalKm.toLocaleString()} กม.) เข้าคำนวณค่าน้ำมันแล้ว`,
          'success'
        );
      }
    },
    [oneWayKm, selectedDest]
  );

  const handleApplyToBookingForm = useCallback(() => {
    if (!selectedDest || oneWayKm <= 0) {
      showToast('กรุณาค้นหาสถานที่หรือคลิกปักหมุดบนแผนที่ก่อนค่ะ', 'warning');
      return;
    }
    applyDistanceToFuelCalculator(false);
    transferFuelToBookingForm();
  }, [applyDistanceToFuelCalculator, oneWayKm, selectedDest]);

  const externalMapsUrl = selectedDest
    ? `https://www.google.com/maps/dir/?api=1&origin=${ORIGIN_COORDS.lat},${ORIGIN_COORDS.lng}&destination=${selectedDest.location.lat},${selectedDest.location.lng}&travelmode=driving`
    : 'https://www.google.com/maps?authuser=0';

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm">
      <div className="bg-gradient-to-r from-[#1a73e8] to-[#0d47a1] px-4 py-3 flex items-center justify-between text-white rounded-t-2xl">
        <div className="flex items-center gap-2 min-w-0">
          <i className="fa-solid fa-map-location-dot text-sky-200 shrink-0"></i>
          <h2 className="font-heading font-semibold text-sm sm:text-base truncate">
            แผนที่ Google Maps &amp; ดึงระยะทาง
          </h2>
        </div>
        <a
          href={externalMapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs bg-white/15 hover:bg-white/25 px-2.5 py-1 rounded-lg font-medium transition flex items-center gap-1 shrink-0"
          title="เปิดหน้าต่าง Google Maps เต็มจอ"
        >
          Google Maps <i className="fa-solid fa-arrow-up-right-from-square text-[10px]"></i>
        </a>
      </div>

      <div className="p-4 space-y-3">
        {/* จุดเริ่มต้น */}
        <div className="flex items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 shrink-0"></span>
            <span className="text-slate-500 shrink-0">ต้นทาง:</span>
            <span className="font-heading font-semibold text-slate-800 truncate">{ORIGIN_NAME}</span>
          </div>
          <span className="text-[11px] text-slate-400 shrink-0">17.4156, 102.7872</span>
        </div>

        {/* ช่องค้นหาปลายทางด้วย Places API (New) */}
        <div className="relative">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <i className="fa-solid fa-magnifying-glass text-slate-400 text-xs absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"></i>
              <input
                type="text"
                value={searchInput}
                onChange={(e) => {
                  setSearchInput(e.target.value);
                  setDropdownOpen(true);
                }}
                onFocus={() => {
                  if (searchInput.trim()) setDropdownOpen(true);
                }}
                placeholder="ค้นหาปลายทาง (เช่น รพ.จิตเวชขอนแก่น, สสจ.เลย)..."
                className="w-full rounded-xl border border-slate-300 pl-8 pr-8 py-2 text-xs sm:text-sm bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
              />
              {(searchInput || selectedDest) && (
                <button
                  type="button"
                  onClick={handleClearDestination}
                  title="ล้างจุดหมาย"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 text-xs"
                >
                  <i className="fa-solid fa-xmark"></i>
                </button>
              )}
            </div>
          </div>

          {dropdownOpen && searchInput.trim().length > 0 && (
            <div className="absolute left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-xl shadow-xl z-30 max-h-60 overflow-y-auto divide-y divide-slate-100">
              {suggestionsLoading || selectingPlace ? (
                <div className="px-3 py-2.5 text-xs text-slate-500 flex items-center gap-2">
                  <i className="fa-solid fa-spinner fa-spin text-blue-600"></i> กำลังค้นหาสถานที่...
                </div>
              ) : suggestionsError ? (
                <div className="px-3 py-2.5 text-xs text-rose-600">
                  ไม่สามารถค้นหาสถานที่ได้ในขณะนี้ ลองคลิกปักหมุดบนแผนที่แทนได้ค่ะ
                </div>
              ) : suggestions.length === 0 ? (
                <div className="px-3 py-2.5 text-xs text-slate-500">
                  ไม่พบสถานที่ที่ตรงกับคำค้นหา ลองพิมพ์ชื่อจังหวัดเพิ่มเติม หรือคลิกปักหมุดบนแผนที่
                </div>
              ) : (
                suggestions.map((item, idx) => {
                  const pred = item.placePrediction;
                  if (!pred) return null;
                  const main = pred.mainText?.text || pred.text?.text || '';
                  const secondary = pred.secondaryText?.text || '';
                  return (
                    <button
                      key={pred.placeId || idx}
                      type="button"
                      onClick={() => void handleSelectSuggestion(item)}
                      className="w-full text-left px-3 py-2 hover:bg-blue-50 transition flex items-start gap-2"
                    >
                      <i className="fa-solid fa-location-dot text-blue-600 text-xs mt-1 shrink-0"></i>
                      <div className="min-w-0">
                        <div className="text-xs font-heading font-semibold text-slate-800 truncate">
                          {main}
                        </div>
                        {secondary && (
                          <div className="text-[11px] text-slate-500 truncate">{secondary}</div>
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          )}
        </div>

        {/* แผนที่ Google Map จริง */}
        <div
          className="w-full h-[320px] rounded-xl overflow-hidden border border-slate-200 relative bg-slate-100"
          style={{ width: '100%', height: '320px' }}
        >
          <GoogleMap
            mapId="DEMO_MAP_ID"
            defaultCenter={ORIGIN_COORDS}
            defaultZoom={11}
            gestureHandling="greedy"
            streetViewControl={false}
            mapTypeControl={false}
            onClick={handleMapClick}
            internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
            style={{ width: '100%', height: '100%' }}
          >
            <AdvancedMarker position={ORIGIN_COORDS} title={ORIGIN_NAME}>
              <Pin background="#059669" borderColor="#065f46" glyphColor="#ffffff" />
            </AdvancedMarker>

            {selectedDest && (
              <AdvancedMarker position={selectedDest.location} title={selectedDest.name}>
                <Pin background="#e11d48" borderColor="#9f1239" glyphColor="#ffffff" />
              </AdvancedMarker>
            )}

            <RouteOverlay
              origin={ORIGIN_COORDS}
              destination={selectedDest ? selectedDest.location : null}
              onRouteSummary={setRouteDetails}
              onRouteLoadingChange={setRouteLoading}
              onRouteError={setRouteError}
            />
          </GoogleMap>

          {!selectedDest && (
            <div className="pointer-events-none absolute bottom-2.5 left-2.5 right-2.5 bg-white/95 backdrop-blur border border-slate-200 rounded-lg px-2.5 py-1.5 text-[11px] text-slate-700 shadow-sm flex items-center gap-1.5">
              <i className="fa-solid fa-hand-pointer text-blue-600 shrink-0"></i>
              <span>พิมพ์ค้นหาสถานที่ด้านบน หรือคลิกจุดหมายบนแผนที่เพื่อคำนวณระยะทางจริง</span>
            </div>
          )}
        </div>

        {/* แสดงสรุประยะทาง + ปุ่มดึงเข้าคำนวณน้ำมัน & ฟอร์มขอรถ */}
        {routeLoading && (
          <div className="bg-blue-50 border border-blue-200 rounded-xl px-3 py-2.5 text-xs text-blue-800 flex items-center gap-2">
            <i className="fa-solid fa-spinner fa-spin"></i> กำลังคำนวณเส้นทางและระยะทางขับรถจริง...
          </div>
        )}

        {routeError && (
          <div className="bg-rose-50 border border-rose-200 rounded-xl px-3 py-2.5 text-xs text-rose-700 flex items-center gap-2">
            <i className="fa-solid fa-circle-exclamation shrink-0"></i>
            <span>{routeError}</span>
          </div>
        )}

        {selectedDest && routeDetails && !routeLoading && (
          <div className="bg-gradient-to-br from-blue-50 to-sky-50 border border-blue-200 rounded-2xl p-3 space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[11px] text-blue-700 font-semibold">ปลายทางที่เลือก</div>
                <div className="font-heading font-bold text-xs sm:text-sm text-slate-800 truncate">
                  {selectedDest.name}
                </div>
                {selectedDest.address !== selectedDest.name && (
                  <div className="text-[11px] text-slate-500 truncate">{selectedDest.address}</div>
                )}
              </div>
              <span className="px-2 py-0.5 bg-white border border-blue-200 text-blue-800 rounded-lg text-[11px] font-heading font-semibold shrink-0">
                {formatDurationThai(routeDetails.durationMillis)}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-center bg-white/85 border border-blue-100 rounded-xl py-2 px-2">
              <div>
                <div className="text-[11px] text-slate-500">ระยะทางขาเดียว</div>
                <div className="font-heading font-bold text-base text-blue-800 tabular-nums">
                  {oneWayKm.toLocaleString()} <span className="text-xs font-normal">กม.</span>
                </div>
              </div>
              <div className="border-l border-blue-100">
                <div className="text-[11px] text-slate-500">ระยะทางไป-กลับ (x2)</div>
                <div className="font-heading font-bold text-base text-slate-800 tabular-nums">
                  {roundTripKm.toLocaleString()} <span className="text-xs font-normal">กม.</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => applyDistanceToFuelCalculator(true)}
                className="py-2 px-3 bg-white hover:bg-orange-50 text-accent-700 border border-accent-300 rounded-xl text-xs font-heading font-semibold transition flex items-center justify-center gap-1.5 shadow-xs"
              >
                <i className="fa-solid fa-gas-pump"></i> ส่งเข้าคำนวณน้ำมัน
              </button>
              <button
                type="button"
                onClick={handleApplyToBookingForm}
                className="py-2 px-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-heading font-semibold transition flex items-center justify-center gap-1.5 shadow-sm"
              >
                <i className="fa-solid fa-car-side"></i> ดึงระยะทางใส่ฟอร์มขอรถ
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function GoogleMapsRoutePanel() {
  const apiKey = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) || '';

  if (!apiKey) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="bg-gradient-to-r from-[#1a73e8] to-[#0d47a1] px-4 py-3 flex items-center justify-between text-white">
          <div className="flex items-center gap-2">
            <i className="fa-solid fa-map-location-dot text-sky-200"></i>
            <h2 className="font-heading font-semibold text-sm sm:text-base">
              แผนที่ Google Maps &amp; ดึงระยะทาง
            </h2>
          </div>
          <a
            href="https://www.google.com/maps?authuser=0"
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs bg-white/15 hover:bg-white/25 px-2.5 py-1 rounded-lg font-medium transition flex items-center gap-1"
          >
            เปิด Google Maps <i className="fa-solid fa-arrow-up-right-from-square text-[10px]"></i>
          </a>
        </div>
        <div className="p-4 text-xs text-slate-600">
          ยังไม่ได้ตั้งค่าคีย์ Google Maps API สำหรับแสดงแผนที่ในหน้านี้ กรุณากดเปิด Google Maps ด้านบนเพื่อดูเส้นทางชั่วคราวค่ะ
        </div>
      </div>
    );
  }

  return (
    <APIProvider apiKey={apiKey} language="th" region="TH" libraries={['places', 'routes']}>
      <MapsRouteWorkspace />
    </APIProvider>
  );
}
