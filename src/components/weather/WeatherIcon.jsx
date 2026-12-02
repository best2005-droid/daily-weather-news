import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudMoon,
  CloudRain,
  CloudSun,
  Moon,
  Snowflake,
  Sun,
} from 'lucide-react'

const ICON_MAP = {
  '01d': { Icon: Sun, colorClass: 'text-amber-500 dark:text-amber-400' },
  '01n': { Icon: Moon, colorClass: 'text-indigo-500 dark:text-indigo-300' },
  '02d': { Icon: CloudSun, colorClass: 'text-amber-500 dark:text-amber-300' },
  '02n': { Icon: CloudMoon, colorClass: 'text-slate-500 dark:text-slate-300' },
  '03d': { Icon: Cloud, colorClass: 'text-slate-500 dark:text-slate-300' },
  '03n': { Icon: Cloud, colorClass: 'text-slate-500 dark:text-slate-400' },
  '04d': { Icon: Cloud, colorClass: 'text-slate-600 dark:text-slate-300' },
  '04n': { Icon: Cloud, colorClass: 'text-slate-500 dark:text-slate-400' },
  '09d': { Icon: CloudDrizzle, colorClass: 'text-sky-600 dark:text-sky-400' },
  '09n': { Icon: CloudDrizzle, colorClass: 'text-sky-500 dark:text-sky-400' },
  '10d': { Icon: CloudRain, colorClass: 'text-blue-600 dark:text-sky-400' },
  '10n': { Icon: CloudRain, colorClass: 'text-blue-500 dark:text-sky-400' },
  '11d': { Icon: CloudLightning, colorClass: 'text-violet-600 dark:text-violet-400' },
  '11n': { Icon: CloudLightning, colorClass: 'text-violet-500 dark:text-violet-300' },
  '13d': { Icon: Snowflake, colorClass: 'text-cyan-600 dark:text-cyan-300' },
  '13n': { Icon: Snowflake, colorClass: 'text-cyan-500 dark:text-cyan-300' },
  '50d': { Icon: CloudFog, colorClass: 'text-stone-500 dark:text-slate-400' },
  '50n': { Icon: CloudFog, colorClass: 'text-stone-500 dark:text-slate-400' },
}

/** แปลงรหัสไอคอนจาก OpenWeatherMap (เช่น 01d, 10n) เป็นไอคอน Lucide React พร้อมโทนสี */
export default function WeatherIcon({ code = '01d', className = 'h-6 w-6', label = '' }) {
  const { Icon, colorClass } = ICON_MAP[code] || ICON_MAP['01d']
  return (
    <Icon
      className={`${className} shrink-0 ${colorClass}`}
      aria-label={label || undefined}
      aria-hidden={label ? undefined : true}
    />
  )
}
