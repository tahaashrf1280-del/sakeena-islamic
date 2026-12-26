import React, {useEffect, useMemo, useState} from 'react';
import {CheckCircle2, Compass, MapPin, Navigation, Smartphone} from 'lucide-react';
import {LocationState} from '../types';
import {
  calculateDistanceToKaabaKm,
  calculateQiblaBearing,
  getCardinalDirectionAr,
} from '../utils/qibla';

interface QiblaViewProps {
  location: LocationState;
  onChangeLocation: (loc: LocationState) => void;
}

export const QiblaView: React.FC<QiblaViewProps> = ({location, onChangeLocation}) => {
  const [deviceHeading, setDeviceHeading] = useState<number>(0);
  const [sensorActive, setSensorActive] = useState<boolean>(false);
  const [sensorMessage, setSensorMessage] = useState<string | null>(null);
  const [geoLoading, setGeoLoading] = useState(false);

  const qiblaAngle = useMemo(
    () => calculateQiblaBearing(location.latitude, location.longitude),
    [location.latitude, location.longitude],
  );

  const distanceKm = useMemo(
    () => calculateDistanceToKaabaKm(location.latitude, location.longitude),
    [location.latitude, location.longitude],
  );

  const cardinalAr = useMemo(() => getCardinalDirectionAr(qiblaAngle), [qiblaAngle]);

  // Shortest signed angular difference between current device heading and Qibla bearing
  const deltaAngle = useMemo(() => {
    let diff = ((qiblaAngle - deviceHeading + 540) % 360) - 180;
    return diff;
  }, [qiblaAngle, deviceHeading]);

  const isAligned = Math.abs(deltaAngle) <= 5;

  // Listen for DeviceOrientationEvent when enabled
  useEffect(() => {
    if (!sensorActive) return;

    const handleOrientation = (event: DeviceOrientationEvent) => {
      const e = event as DeviceOrientationEvent & {webkitCompassHeading?: number};
      if (typeof e.webkitCompassHeading === 'number') {
        setDeviceHeading(e.webkitCompassHeading);
      } else if (typeof event.alpha === 'number') {
        setDeviceHeading((360 - event.alpha) % 360);
      }
    };

    window.addEventListener('deviceorientationabsolute' as keyof WindowEventMap, handleOrientation as EventListener);
    window.addEventListener('deviceorientation', handleOrientation);

    return () => {
      window.removeEventListener('deviceorientationabsolute' as keyof WindowEventMap, handleOrientation as EventListener);
      window.removeEventListener('deviceorientation', handleOrientation);
    };
  }, [sensorActive]);

  const enableCompassSensor = async () => {
    setSensorMessage(null);
    if (typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) {
      setSensorMessage('هذا المتصفح لا يدعم مستشعر البوصلة. يمكنك استخدام شريط التدوير أدناه.');
      return;
    }

    const DOE = DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };

    if (typeof DOE.requestPermission === 'function') {
      try {
        const res = await DOE.requestPermission();
        if (res === 'granted') {
          setSensorActive(true);
          setSensorMessage('تم تفعيل مستشعر البوصلة. وجّه هاتفك بشكل أفقي.');
        } else {
          setSensorMessage('تم رفض إذن مستشعر الحركة. يمكنك استخدام التدوير اليدوي.');
        }
      } catch {
        setSensorMessage('تعذر طلب إذن البوصلة. يمكنك استخدام التدوير اليدوي.');
      }
    } else {
      setSensorActive(true);
      setSensorMessage('مستشعر البوصلة نشط. إذا لم يتغير الاتجاه فاستخدم شريط التدوير اليدوي.');
    }
  };

  const refreshGps = () => {
    if (!navigator.geolocation) {
      setSensorMessage('المتصفح لا يدعم تحديد الموقع التلقائي.');
      return;
    }
    setGeoLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        onChangeLocation({
          ...location,
          nameAr: 'موقعي الحالي',
          countryAr: `${pos.coords.latitude.toFixed(2)}°، ${pos.coords.longitude.toFixed(2)}°`,
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          isAuto: true,
        });
        setGeoLoading(false);
        setSensorMessage('تم تحديث إحداثيات موقعك بنجاح.');
      },
      () => {
        setGeoLoading(false);
        setSensorMessage('تعذر الوصول إلى موقعك. تم الإبقاء على المدينة الحالية.');
      },
      {enableHighAccuracy: true, timeout: 10000},
    );
  };

  const dialRotation = -deviceHeading;
  const ticks = Array.from({length: 36}, (_, i) => i * 10);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      {/* Main Compass Surface */}
      <section className="flex flex-col items-center rounded-3xl border border-[#0F513E]/10 bg-white px-5 py-8 text-center sm:p-10 dark:border-[#C5A059]/15 dark:bg-[#0E211C]">
        <div className="mb-2 flex items-center gap-2 text-xs text-[#556B63] dark:text-[#8CA39A]">
          <MapPin className="h-3.5 w-3.5 text-[#C5A059]" />
          <span>
            {location.nameAr} · {location.countryAr}
          </span>
        </div>

        <h2 className="text-lg font-semibold text-[#0B3B2E] dark:text-[#EAF0EC]">
          اتجاه الكعبة المشرفة
        </h2>

        <p className="mt-1 text-xs text-[#6B7F77] dark:text-[#8CA39A]">
          زاوية القبلة{' '}
          <span className="tabular-nums font-semibold text-[#0B3B2E] dark:text-[#D9BB7C]">
            {qiblaAngle.toFixed(1)}°
          </span>{' '}
          ({cardinalAr}) · المسافة{' '}
          <span className="tabular-nums font-semibold text-[#0B3B2E] dark:text-[#D9BB7C]">
            {Math.round(distanceKm).toLocaleString('en-US')}
          </span>{' '}
          كم
        </p>

        {/* Alignment indicator */}
        <div className="mt-4 min-h-[28px]">
          {isAligned ? (
            <div className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F513E] dark:text-[#D9BB7C]">
              <CheckCircle2 className="h-4 w-4" />
              <span>أنت الآن باتجاه القبلة</span>
            </div>
          ) : (
            <p className="text-xs text-[#556B63] dark:text-[#8CA39A]">
              {deltaAngle > 0
                ? `استدر يميناً بمقدار ${Math.round(Math.abs(deltaAngle))}°`
                : `استدر يساراً بمقدار ${Math.round(Math.abs(deltaAngle))}°`}
            </p>
          )}
        </div>

        {/* SVG Compass Dial */}
        <div className="relative my-6 flex h-[288px] w-[288px] items-center justify-center sm:h-[320px] sm:w-[320px]">
          {/* Fixed top alignment marker */}
          <div
            aria-hidden="true"
            className="absolute -top-2 left-1/2 z-20 -translate-x-1/2"
          >
            <div
              className={`h-4 w-1 rounded-full transition-colors ${
                isAligned ? 'bg-[#C5A059]' : 'bg-[#0B3B2E] dark:bg-[#9BB2A8]'
              }`}
            />
          </div>

          <svg
            viewBox="0 0 320 320"
            className="h-full w-full transition-transform duration-150 ease-out"
            style={{transform: `rotate(${dialRotation}deg)`}}
            role="img"
            aria-label={`بوصلة القبلة تشير إلى زاوية ${qiblaAngle.toFixed(1)} درجة`}
          >
            {/* Outer subtle halo when aligned */}
            <circle
              cx="160"
              cy="160"
              r="146"
              fill="none"
              stroke={isAligned ? '#C5A059' : 'currentColor'}
              strokeWidth={isAligned ? '3' : '1.5'}
              className={isAligned ? '' : 'text-[#0F513E]/18 dark:text-[#C5A059]/22'}
            />
            <circle
              cx="160"
              cy="160"
              r="128"
              fill="none"
              stroke="currentColor"
              strokeWidth="1"
              strokeDasharray="3 5"
              className="text-[#0F513E]/15 dark:text-[#C5A059]/18"
            />
            <circle
              cx="160"
              cy="160"
              r="52"
              fill="none"
              stroke="currentColor"
              strokeWidth="1"
              className="text-[#0F513E]/12 dark:text-[#C5A059]/15"
            />

            {/* Degree ticks */}
            {ticks.map((deg) => {
              const isMajor = deg % 90 === 0;
              const isMid = deg % 30 === 0;
              return (
                <line
                  key={deg}
                  x1="160"
                  y1={isMajor ? 18 : isMid ? 20 : 23}
                  x2="160"
                  y2="30"
                  stroke={deg === 0 ? '#C5A059' : 'currentColor'}
                  strokeWidth={isMajor ? '2.5' : '1.2'}
                  transform={`rotate(${deg} 160 160)`}
                  className={deg === 0 ? '' : 'text-[#476058]/45 dark:text-[#9BB2A8]/45'}
                />
              );
            })}

            {/* Cardinal letters */}
            <text x="160" y="54" textAnchor="middle" className="fill-[#C5A059] text-[18px] font-bold">
              ش
            </text>
            <text x="270" y="166" textAnchor="middle" className="fill-current text-[15px] font-semibold text-[#476058] dark:text-[#9BB2A8]">
              ق
            </text>
            <text x="160" y="280" textAnchor="middle" className="fill-current text-[15px] font-semibold text-[#476058] dark:text-[#9BB2A8]">
              ج
            </text>
            <text x="50" y="166" textAnchor="middle" className="fill-current text-[15px] font-semibold text-[#476058] dark:text-[#9BB2A8]">
              غ
            </text>

            {/* Qibla Bearing Pointer */}
            <g transform={`rotate(${qiblaAngle} 160 160)`}>
              {/* Needle shaft */}
              <line
                x1="160"
                y1="160"
                x2="160"
                y2="68"
                stroke="#C5A059"
                strokeWidth="3.5"
                strokeLinecap="round"
              />
              {/* Tail counterweight */}
              <line
                x1="160"
                y1="160"
                x2="160"
                y2="196"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                className="text-[#0B3B2E]/30 dark:text-[#D9BB7C]/30"
              />
              {/* Pointer arrowhead */}
              <path d="M160 56 L168 74 L160 70 L152 74 Z" fill="#C5A059" />
              {/* Stylized Kaaba icon near tip */}
              <g transform="translate(148, 80)">
                <rect width="24" height="24" rx="4" fill="#0B3B2E" stroke="#C5A059" strokeWidth="1.5" />
                <line x1="2" y1="7" x2="22" y2="7" stroke="#D9BB7C" strokeWidth="2.5" />
              </g>
            </g>

            {/* Center hub */}
            <circle cx="160" cy="160" r="8" fill="#0B3B2E" stroke="#C5A059" strokeWidth="2.5" />
          </svg>
        </div>

        {/* Manual Rotation Control (great for desktop & calibration) */}
        <div className="w-full max-w-sm space-y-2">
          <div className="flex items-center justify-between text-xs text-[#556B63] dark:text-[#8CA39A]">
            <span>تدوير البوصلة يدوياً</span>
            <span className="tabular-nums font-medium text-[#0B3B2E] dark:text-[#EAF0EC]">
              {Math.round(deviceHeading)}°
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={359}
            value={Math.round(deviceHeading)}
            onChange={(e) => {
              setSensorActive(false);
              setDeviceHeading(Number(e.target.value));
            }}
            aria-label="تدوير اتجاه البوصلة"
            className="h-2 w-full cursor-pointer appearance-none rounded-full bg-[#0B3B2E]/15 accent-[#C5A059] dark:bg-white/15"
          />
        </div>

        {/* Action Buttons */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={enableCompassSensor}
            className="flex min-h-[44px] items-center gap-2 rounded-2xl bg-[#0B3B2E] px-5 py-2.5 text-xs font-medium text-white transition-colors hover:bg-[#0F513E] dark:bg-[#C5A059] dark:text-[#071310] dark:hover:bg-[#D9BB7C]"
          >
            <Smartphone className="h-4 w-4" />
            <span>{sensorActive ? 'المستشعر مفعّل' : 'تفعيل مستشعر البوصلة'}</span>
          </button>

          <button
            type="button"
            onClick={refreshGps}
            disabled={geoLoading}
            className="flex min-h-[44px] items-center gap-2 rounded-2xl border border-[#0F513E]/15 bg-transparent px-4 py-2.5 text-xs font-medium text-[#0B3B2E] transition-colors hover:bg-[#F4F6F4] disabled:opacity-50 dark:border-[#C5A059]/25 dark:text-[#EAF0EC] dark:hover:bg-[#142F28]"
          >
            <Navigation className="h-4 w-4" />
            <span>{geoLoading ? 'جارٍ التحديد...' : 'تحديث موقعي'}</span>
          </button>
        </div>

        {sensorMessage && (
          <p className="mt-4 max-w-md text-xs text-[#556B63] dark:text-[#9BB2A8]">
            {sensorMessage}
          </p>
        )}
      </section>

      {/* Brief guidance note */}
      <div className="flex items-start gap-3 rounded-2xl border border-[#0F513E]/10 bg-white px-5 py-4 text-xs leading-relaxed text-[#476058] dark:border-[#C5A059]/15 dark:bg-[#0E211C] dark:text-[#9BB2A8]">
        <Compass className="mt-0.5 h-4 w-4 shrink-0 text-[#C5A059]" />
        <p>
          للحصول على أدق قراءة على الهاتف المحمول، أمسك الجهاز بشكل أفقي بعيداً عن المعادن أو
          الأغطية المغناطيسية، ثم فعّل مستشعر البوصلة وقم بتحريكه برفق حتى تتطابق أيقونة الكعبة مع
          المؤشر العلوي.
        </p>
      </div>
    </div>
  );
};
