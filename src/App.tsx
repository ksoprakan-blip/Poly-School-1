import { useCallback, useMemo, useState } from 'react';
import {
  Building2,
  ChevronLeft,
  ChevronRight,
  Compass,
  Eye,
  EyeOff,
  MapPin,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCcw,
  Sun,
  Sunset,
  X,
} from 'lucide-react';
import { SchoolMapCanvas } from './components/SchoolMapCanvas';
import {
  CAMPUS_LOCATIONS,
  CampusLocation,
  CampusZone,
  OVERVIEW_CAMERA,
  ZONE_META,
} from './data/campusLocations';

const ZONE_ORDER: CampusZone[] = ['front', 'center', 'left', 'right'];

function formatThaiTime(hourFloat: number): string {
  const wrapped = ((hourFloat % 24) + 24) % 24;
  const h = Math.floor(wrapped);
  const m = Math.floor((wrapped - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')} น.`;
}

function getTimePhaseLabel(hourFloat: number): {
  label: string;
  isNight: boolean;
  isSunset: boolean;
} {
  if (hourFloat >= 17.0 && hourFloat < 19.2) {
    return { label: 'ยามเย็น · ท้องฟ้าสีส้ม', isNight: false, isSunset: true };
  }
  if (hourFloat >= 5.5 && hourFloat < 7.2) {
    return { label: 'ยามเช้า · แสงแรก', isNight: false, isSunset: true };
  }
  if (hourFloat >= 7.2 && hourFloat < 17.0) {
    return { label: 'กลางวัน · แสงแดดสดใส', isNight: false, isSunset: false };
  }
  return { label: 'กลางคืน · เปิดไฟอาคารและถนน', isNight: true, isSunset: false };
}

export default function App() {
  const [selectedLocation, setSelectedLocation] = useState<CampusLocation | null>(
    null,
  );
  const [timeOfDay, setTimeOfDay] = useState<number>(10.5);
  const [showLabels, setShowLabels] = useState<boolean>(true);
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(true);
  const [activeZoneFilter, setActiveZoneFilter] = useState<CampusZone | 'all'>(
    'all',
  );
  const [cameraRequestTick, setCameraRequestTick] = useState<number>(0);
  const [flightGoal, setFlightGoal] = useState<{
    position: [number, number, number];
    target: [number, number, number];
  }>(OVERVIEW_CAMERA);

  const timePhase = useMemo(() => getTimePhaseLabel(timeOfDay), [timeOfDay]);
  const isDarkSurface = timePhase.isNight;

  const groupedLocations = useMemo(() => {
    const zonesToShow =
      activeZoneFilter === 'all' ? ZONE_ORDER : [activeZoneFilter];
    return zonesToShow.map((zone) => ({
      zone,
      meta: ZONE_META[zone],
      items: CAMPUS_LOCATIONS.filter((l) => l.zone === zone),
    }));
  }, [activeZoneFilter]);

  const handleSelectLocation = useCallback((loc: CampusLocation | null) => {
    setSelectedLocation(loc);
    if (loc) {
      setFlightGoal({
        position: loc.cameraPosition,
        target: loc.cameraTarget,
      });
    } else {
      setFlightGoal(OVERVIEW_CAMERA);
    }
    setCameraRequestTick((t) => t + 1);
  }, []);

  const handleResetOverview = useCallback(() => {
    setSelectedLocation(null);
    setFlightGoal(OVERVIEW_CAMERA);
    setCameraRequestTick((t) => t + 1);
  }, []);

  const handleStepLocation = useCallback(
    (direction: -1 | 1) => {
      if (!selectedLocation) {
        handleSelectLocation(CAMPUS_LOCATIONS[0]);
        return;
      }
      const idx = CAMPUS_LOCATIONS.findIndex((l) => l.id === selectedLocation.id);
      const nextIdx =
        (idx + direction + CAMPUS_LOCATIONS.length) % CAMPUS_LOCATIONS.length;
      handleSelectLocation(CAMPUS_LOCATIONS[nextIdx]);
    },
    [selectedLocation, handleSelectLocation],
  );

  const surfaceClass = isDarkSurface
    ? 'bg-slate-900/95 text-slate-100 border-slate-700/90 shadow-xl'
    : 'bg-white/95 text-slate-800 border-slate-200/90 shadow-lg';

  const mutedTextClass = isDarkSurface ? 'text-slate-400' : 'text-slate-500';

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-sky-200">
      {/* Full-Viewport 3D Interactive Campus Canvas */}
      <SchoolMapCanvas
        selectedId={selectedLocation?.id ?? null}
        timeOfDay={timeOfDay}
        showLabels={showLabels}
        cameraRequestTick={cameraRequestTick}
        flightGoal={flightGoal}
        onSelectLocation={handleSelectLocation}
      />

      {/* Top Header Bar */}
      <header
        className={`pointer-events-auto fixed top-3 left-3 right-3 z-30 flex items-center justify-between gap-4 rounded-xl border px-4 py-2.5 transition-colors duration-200 ${surfaceClass}`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setIsSidebarOpen((v) => !v)}
            className={`inline-flex items-center justify-center rounded-lg border p-2 transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
              isDarkSurface
                ? 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700'
                : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
            }`}
            title={isSidebarOpen ? 'ซ่อนเมนูอาคารด้านซ้าย' : 'แสดงเมนูอาคารด้านซ้าย'}
          >
            {isSidebarOpen ? (
              <PanelLeftClose className="w-4 h-4" />
            ) : (
              <PanelLeftOpen className="w-4 h-4" />
            )}
          </button>

          <div className="min-w-0">
            <h1 className="font-display text-sm sm:text-base font-bold tracking-tight truncate">
              วิทยาลัยเทคโนโลยีดรุณาโปลีเทคนิค
            </h1>
            <p className={`text-xs truncate ${mutedTextClass}`}>
              แผนที่วิทยาลัย 3 มิติ · {CAMPUS_LOCATIONS.length} จุดสำคัญ · ถนนเพชรเกษม (ทิศตะวันตก)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowLabels((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
              showLabels
                ? isDarkSurface
                  ? 'border-sky-500/60 bg-sky-500/20 text-sky-200'
                  : 'border-sky-200 bg-sky-50 text-sky-800'
                : isDarkSurface
                  ? 'border-slate-700 bg-slate-800 text-slate-300'
                  : 'border-slate-200 bg-slate-50 text-slate-600'
            }`}
          >
            {showLabels ? (
              <Eye className="w-3.5 h-3.5" />
            ) : (
              <EyeOff className="w-3.5 h-3.5" />
            )}
            <span className="hidden sm:inline">
              {showLabels ? 'ซ่อนป้ายชื่อ' : 'แสดงป้ายชื่อ'}
            </span>
          </button>

          <button
            type="button"
            onClick={handleResetOverview}
            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 px-3 py-1.5 text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>ภาพรวมทั้งหมด</span>
          </button>
        </div>
      </header>

      {/* Left Sidebar: Campus Building Directory */}
      <aside
        className={`pointer-events-auto fixed top-[74px] left-3 bottom-4 z-20 w-64 sm:w-72 flex flex-col rounded-xl border transition-transform duration-200 ease-out ${surfaceClass} ${
          isSidebarOpen ? 'translate-x-0' : '-translate-x-[calc(100%+20px)]'
        }`}
        aria-label="รายชื่ออาคารและสถานที่"
      >
        <div
          className={`px-3.5 pt-3 pb-2.5 border-b ${
            isDarkSurface ? 'border-slate-800' : 'border-slate-100'
          }`}
        >
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold">
              <Building2 className="w-3.5 h-3.5 text-sky-500" />
              <span>เลือกชมอาคารและโซน</span>
            </div>
            <span className={`text-[11px] tabular-nums ${mutedTextClass}`}>
              {CAMPUS_LOCATIONS.length} จุด
            </span>
          </div>

          {/* Zone Filter Tabs */}
          <div
            className={`grid grid-cols-5 gap-1 p-1 rounded-lg text-[11px] font-medium ${
              isDarkSurface ? 'bg-slate-800' : 'bg-slate-100'
            }`}
          >
            {(
              [
                { id: 'all', label: 'ทั้งหมด' },
                { id: 'front', label: 'หน้า' },
                { id: 'center', label: 'กลาง' },
                { id: 'left', label: 'ซ้าย' },
                { id: 'right', label: 'ขวา' },
              ] as const
            ).map((tab) => {
              const active = activeZoneFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveZoneFilter(tab.id)}
                  className={`py-1 px-1 rounded-md whitespace-nowrap cursor-pointer transition-colors ${
                    active
                      ? isDarkSurface
                        ? 'bg-amber-500 text-slate-950 font-semibold'
                        : 'bg-white text-slate-900 shadow-sm font-semibold'
                      : isDarkSurface
                        ? 'text-slate-300 hover:text-white'
                        : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Building List */}
        <div className="flex-1 overflow-y-auto campus-scroll p-2.5 space-y-3">
          {groupedLocations.map(({ zone, meta, items }) => (
            <section key={zone}>
              <h2
                className={`px-2 mb-1.5 text-[11px] font-semibold tracking-wide flex items-center justify-between ${mutedTextClass}`}
              >
                <span>{meta.label}</span>
                <span className="tabular-nums">{items.length}</span>
              </h2>
              <div className="space-y-1">
                {items.map((loc) => {
                  const isActive = selectedLocation?.id === loc.id;
                  return (
                    <button
                      key={loc.id}
                      type="button"
                      onClick={() => handleSelectLocation(loc)}
                      className={`w-full flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                        isActive
                          ? 'bg-amber-500 text-slate-950 font-semibold shadow-sm'
                          : isDarkSurface
                            ? 'text-slate-200 hover:bg-slate-800/90'
                            : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <MapPin
                          className={`w-3.5 h-3.5 shrink-0 ${
                            isActive ? 'text-slate-950' : 'text-sky-500'
                          }`}
                        />
                        <span className="truncate">{loc.name}</span>
                      </span>
                      {loc.mapNumber && (
                        <span
                          className={`text-[10px] font-bold tabular-nums px-1.5 py-0.5 rounded shrink-0 ${
                            isActive
                              ? 'bg-slate-950/15 text-slate-950'
                              : isDarkSurface
                                ? 'bg-slate-800 text-slate-400'
                                : 'bg-slate-200/80 text-slate-600'
                          }`}
                        >
                          {loc.mapNumber}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      </aside>

      {/* Right Control Panel: Day / Night Time Slider */}
      <aside
        className={`pointer-events-auto fixed top-[74px] right-3 z-20 w-56 sm:w-64 rounded-xl border p-3.5 transition-colors duration-200 ${surfaceClass}`}
        aria-label="แถบปรับเวลากลางวันและกลางคืน"
      >
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-2">
            {timePhase.isNight ? (
              <Moon className="w-4 h-4 text-amber-400" />
            ) : timePhase.isSunset ? (
              <Sunset className="w-4 h-4 text-orange-500" />
            ) : (
              <Sun className="w-4 h-4 text-amber-500" />
            )}
            <span className="text-xs font-semibold">ปรับเวลากลางวัน / กลางคืน</span>
          </div>
          <span className="text-xs font-bold tabular-nums text-amber-500">
            {formatThaiTime(timeOfDay)}
          </span>
        </div>

        <p className={`text-[11px] mb-3 ${mutedTextClass}`}>{timePhase.label}</p>

        {/* Gradient Time Track + Slider */}
        <div className="relative flex items-center h-6 mb-3">
          <div
            className="absolute inset-x-0 h-2 rounded-full"
            style={{
              background:
                'linear-gradient(90deg, #0f172a 0%, #1e293b 20%, #fb923c 28%, #38bdf8 50%, #fb923c 74%, #1e293b 84%, #0f172a 100%)',
            }}
          />
          <input
            type="range"
            min={0}
            max={24}
            step={0.25}
            value={timeOfDay}
            onChange={(e) => setTimeOfDay(parseFloat(e.target.value))}
            aria-label="เวลาของวัน"
            className="time-slider relative z-10 w-full"
          />
        </div>

        {/* Quick Time Presets */}
        <div className="grid grid-cols-3 gap-1.5 text-[11px] font-medium">
          <button
            type="button"
            onClick={() => setTimeOfDay(10.5)}
            className={`inline-flex items-center justify-center gap-1 rounded-lg border py-1.5 px-2 cursor-pointer transition-colors ${
              timeOfDay >= 7.2 && timeOfDay < 17
                ? 'bg-sky-500 text-white border-sky-400 font-semibold'
                : isDarkSurface
                  ? 'border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Sun className="w-3 h-3" />
            <span>กลางวัน</span>
          </button>

          <button
            type="button"
            onClick={() => setTimeOfDay(17.75)}
            className={`inline-flex items-center justify-center gap-1 rounded-lg border py-1.5 px-2 cursor-pointer transition-colors ${
              timeOfDay >= 17 && timeOfDay < 19.2
                ? 'bg-orange-500 text-white border-orange-400 font-semibold'
                : isDarkSurface
                  ? 'border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Sunset className="w-3 h-3" />
            <span>ยามเย็น</span>
          </button>

          <button
            type="button"
            onClick={() => setTimeOfDay(21.5)}
            className={`inline-flex items-center justify-center gap-1 rounded-lg border py-1.5 px-2 cursor-pointer transition-colors ${
              timeOfDay >= 19.2 || timeOfDay < 5.5
                ? 'bg-indigo-600 text-white border-indigo-400 font-semibold'
                : isDarkSurface
                  ? 'border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Moon className="w-3 h-3" />
            <span>กลางคืน</span>
          </button>
        </div>
      </aside>

      {/* Bottom Selected Building Detail Card or Subtle Navigation Hint */}
      {selectedLocation ? (
        <div
          className={`pointer-events-auto fixed bottom-4 z-20 left-1/2 -translate-x-1/2 w-[min(92vw,460px)] rounded-xl border p-4 transition-colors duration-200 ${surfaceClass}`}
        >
          <div className="flex items-start justify-between gap-3 mb-1.5">
            <div className="min-w-0">
              <div className={`text-[11px] font-medium mb-0.5 ${mutedTextClass}`}>
                <span>{selectedLocation.zoneLabel}</span>
                {selectedLocation.mapNumber && (
                  <>
                    <span aria-hidden="true"> · </span>
                    <span className="tabular-nums">
                      หมายเลข {selectedLocation.mapNumber}
                    </span>
                  </>
                )}
              </div>
              <h2 className="font-display text-base font-bold truncate">
                {selectedLocation.name}
              </h2>
            </div>

            <button
              type="button"
              onClick={handleResetOverview}
              className={`rounded-lg p-1.5 cursor-pointer transition-colors shrink-0 ${
                isDarkSurface
                  ? 'text-slate-400 hover:bg-slate-800 hover:text-white'
                  : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'
              }`}
              title="ปิดและกลับสู่มุมมองรวม"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <p
            className={`text-xs leading-relaxed mb-3 ${
              isDarkSurface ? 'text-slate-300' : 'text-slate-600'
            }`}
          >
            {selectedLocation.description}
          </p>

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleStepLocation(-1)}
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                  isDarkSurface
                    ? 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>ก่อนหน้า</span>
              </button>
              <button
                type="button"
                onClick={() => handleStepLocation(1)}
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                  isDarkSurface
                    ? 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <span>ถัดไป</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={handleResetOverview}
              className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors"
            >
              <Compass className="w-3.5 h-3.5" />
              <span>ภาพรวมทั้งหมด</span>
            </button>
          </div>
        </div>
      ) : (
        <div
          className={`pointer-events-none fixed bottom-4 left-1/2 -translate-x-1/2 z-20 hidden md:flex items-center gap-2 rounded-lg border px-3.5 py-1.5 text-xs whitespace-nowrap ${surfaceClass}`}
        >
          <Compass className="w-3.5 h-3.5 text-sky-500 shrink-0" />
          <span>
            ลากเมาส์หมุนกล้อง 360° · เลื่อนลูกกลิ้งเพื่อซูม · คลิกขวาเลื่อนมุมมอง · คลิกป้ายชื่ออาคารเพื่อเจาะดู
          </span>
        </div>
      )}
    </div>
  );
}
