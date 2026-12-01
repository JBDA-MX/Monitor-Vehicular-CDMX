// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// always-run-in-app: false;
// icon-color: deep-blue; icon-glyph: car;

/**
 * Monitor Vehicular CDMX & CAMe · v10.0 Public Release (Apple HIG + macOS Window Edition)
 * -------------------------------------------------------------------------
 * Mejoras de diseño y arquitectura implementadas:
 * 1. Barra de título estilo ventana macOS conservada y perfeccionada (separador sin bug de tamaño).
 * 2. Tarjetas ultra minimalistas estilo Apple HIG:
 *    - Barra lateral de acento (3.5px) con el color del engomado para identificación instantánea.
 *    - Fondos neutros translúcidos (sin falsas alarmas rojas cuando el auto SÍ circula);
 *      solo se tintan en rojo/ámbar cuando existe restricción activa o verificación urgente.
 * 3. SF Symbols nativos (`SFSymbol.named`) con alineación tipográfica exacta en lugar de emojis.
 * 4. Smart Sort: Ordena automáticamente arriba los autos restringidos hoy o con verificación próxima.
 * 5. Cuenta regresiva horaria en tiempo real cuando un auto está restringido ("Libre en Xh Ym").
 * 6. Eliminación de duplicidad de clima en Extra Large (módulo de clima unificado + bento limpio).
 * 7. Corrección de bugs:
 *    - Foráneos con Holograma 0 / 00 (verificación voluntaria) exentan restricciones de foráneo.
 *    - Detección de verificación vencida/pendiente al registrar autos a mitad de año + switch inicial.
 *    - Escaneo completo del contenido de gob.mx/comisionambiental (hasta 35,000 chars limpios).
 *    - Soporte nativo para modo Tinted / Clear de iOS 18+.
 */

// ======================================================
// CONFIGURACIÓN BASE Y ALMACENAMIENTO LOCAL
// ======================================================

const APP_CONFIG = {
  appName: "Monitor Vehicular CDMX",
  settingsFileName: "monitor_vehicular_cdmx_settings.json",
  vehiclesFileName: "monitor_vehicular_cdmx_autos.json",
  contingencyCacheFileName: "monitor_vehicular_cdmx_contingencia.json",
  weatherCacheFileName: "monitor_vehicular_cdmx_clima.json",
  notifyStateFileName: "monitor_vehicular_cdmx_notify_state.json",
  refreshIntervalMinutes: 60,
  minAutoSyncMinutes: 55
};

const fm = FileManager.local();
const docsDir = fm.documentsDirectory();
const settingsPath = fm.joinPath(docsDir, APP_CONFIG.settingsFileName);
const vehiclesPath = fm.joinPath(docsDir, APP_CONFIG.vehiclesFileName);
const contingencyPath = fm.joinPath(docsDir, APP_CONFIG.contingencyCacheFileName);
const weatherPath = fm.joinPath(docsDir, APP_CONFIG.weatherCacheFileName);
const notifyStatePath = fm.joinPath(docsDir, APP_CONFIG.notifyStateFileName);

const ESTADOS_CAME_MAP = {
  "CDMX": { isCame: true, shortName: "CDMX" },
  "Estado de México": { isCame: true, shortName: "EdoMéx" },
  "Morelos": { isCame: true, shortName: "Morelos" },
  "Hidalgo": { isCame: true, shortName: "Hidalgo" },
  "Puebla": { isCame: true, shortName: "Puebla" },
  "Tlaxcala": { isCame: true, shortName: "Tlaxcala" },
  "Querétaro": { isCame: true, shortName: "Querétaro" },
  "Otro estado (Foráneo)": { isCame: false, shortName: "Foráneo" }
};

const ESTADOS_LISTA = Object.keys(ESTADOS_CAME_MAP);

const HOLOGRAMAS_LISTA = [
  "Exento",
  "00",
  "0",
  "1",
  "2",
  "Sin holograma"
];

// ======================================================
// SISTEMA DE TEMAS Y PERSONALIZACIÓN (HOMOLOGADO CON macOS)
// ======================================================

const THEMES = {
  macos: {
    name: "macOS Sequoia Dark",
    isLight: false,
    bgStart: "#16171A",
    bgEnd: "#1E2024",
    titleBarBg: "#26282E",
    cardBg: "#FFFFFF",
    cardAlpha: 0.055,
    border: "#FFFFFF",
    borderAlpha: 0.09,
    primary: "#0A84FF",
    danger: "#FF453A",
    warning: "#FF9F0A",
    success: "#30D158",
    textMain: "#F5F5F7",
    textSub: "#98989E",
    textMuted: "#636366"
  },
  midnight: {
    name: "Azul Ejecutivo",
    isLight: false,
    bgStart: "#0B1622",
    bgEnd: "#132336",
    titleBarBg: "#172A40",
    cardBg: "#FFFFFF",
    cardAlpha: 0.06,
    border: "#FFFFFF",
    borderAlpha: 0.10,
    primary: "#38BDF8",
    danger: "#EF4444",
    warning: "#FACC15",
    success: "#22C55E",
    textMain: "#FFFFFF",
    textSub: "#9FB3C8",
    textMuted: "#6B8299"
  },
  oled: {
    name: "OLED Puro",
    isLight: false,
    bgStart: "#000000",
    bgEnd: "#06080B",
    titleBarBg: "#111319",
    cardBg: "#FFFFFF",
    cardAlpha: 0.055,
    border: "#FFFFFF",
    borderAlpha: 0.09,
    primary: "#0A84FF",
    danger: "#FF453A",
    warning: "#FFD60A",
    success: "#30D158",
    textMain: "#FFFFFF",
    textSub: "#98989E",
    textMuted: "#5E626A"
  },
  light: {
    name: "macOS Claro",
    isLight: true,
    bgStart: "#F5F5F7",
    bgEnd: "#EAEAEF",
    titleBarBg: "#E2E2E8",
    cardBg: "#FFFFFF",
    cardAlpha: 0.82,
    border: "#000000",
    borderAlpha: 0.07,
    primary: "#007AFF",
    danger: "#FF3B30",
    warning: "#FF9500",
    success: "#28CD41",
    textMain: "#1D1D1F",
    textSub: "#6E6E73",
    textMuted: "#86868B"
  },
  emerald: {
    name: "Midnight Emerald",
    isLight: false,
    bgStart: "#061612",
    bgEnd: "#0C2922",
    titleBarBg: "#11382F",
    cardBg: "#FFFFFF",
    cardAlpha: 0.06,
    border: "#FFFFFF",
    borderAlpha: 0.10,
    primary: "#10B981",
    danger: "#F43F5E",
    warning: "#FBBF24",
    success: "#34D399",
    textMain: "#FFFFFF",
    textSub: "#A7D7C5",
    textMuted: "#5C8F7D"
  },
  cyber: {
    name: "Cyber Neon",
    isLight: false,
    bgStart: "#0D0B1E",
    bgEnd: "#181236",
    titleBarBg: "#21194A",
    cardBg: "#FFFFFF",
    cardAlpha: 0.06,
    border: "#FFFFFF",
    borderAlpha: 0.11,
    primary: "#00F0FF",
    danger: "#FF2A85",
    warning: "#FFE600",
    success: "#00FF9D",
    textMain: "#F8FAFC",
    textSub: "#B8B2D8",
    textMuted: "#736B9E"
  }
};

function readSettings() {
  try {
    if (fm.fileExists(settingsPath)) {
      const parsed = JSON.parse(fm.readString(settingsPath));
      return {
        theme: (parsed && THEMES[parsed.theme] ? parsed.theme : "macos"),
        showWeather: parsed ? parsed.showWeather !== false : true,
        notificationsEnabled: parsed ? parsed.notificationsEnabled !== false : true
      };
    }
  } catch (e) {}
  return { theme: "macos", showWeather: true, notificationsEnabled: true };
}

function saveSettings(settings) {
  try {
    fm.writeString(settingsPath, JSON.stringify(settings, null, 2));
  } catch (e) {}
}

function readVehicles() {
  try {
    if (!fm.fileExists(vehiclesPath)) return [];
    const list = JSON.parse(fm.readString(vehiclesPath));
    return Array.isArray(list) ? list : [];
  } catch (e) {
    return [];
  }
}

function saveVehicles(list) {
  try {
    fm.writeString(vehiclesPath, JSON.stringify(list, null, 2));
  } catch (e) {}
}

function readContingencyCache() {
  try {
    if (fm.fileExists(contingencyPath)) {
      const parsed = JSON.parse(fm.readString(contingencyPath));
      if (parsed && typeof parsed === "object") return parsed;
    }
  } catch (e) {}
  return { active: false, phase: null, summary: "Sin contingencia ambiental", checkedAt: null };
}

function saveContingencyCache(data) {
  try {
    fm.writeString(contingencyPath, JSON.stringify(data, null, 2));
  } catch (e) {}
}

function readWeatherCache() {
  try {
    if (fm.fileExists(weatherPath)) {
      const parsed = JSON.parse(fm.readString(weatherPath));
      if (parsed && typeof parsed === "object" && parsed.tempC !== null && parsed.tempC !== undefined) {
        return parsed;
      }
    }
  } catch (e) {}
  return null;
}

function saveWeatherCache(data) {
  try {
    fm.writeString(weatherPath, JSON.stringify(data, null, 2));
  } catch (e) {}
}

function getLocalDateKey(dateInput = new Date()) {
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (isNaN(d.getTime())) return new Date().toISOString().slice(0, 10);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function minutesSince(isoString) {
  if (!isoString) return 9999;
  const d = new Date(isoString);
  if (isNaN(d.getTime())) return 9999;
  return Math.floor((Date.now() - d.getTime()) / 60000);
}

function resolveVisualConfig(settings) {
  const rawParam = (args.widgetParameter || "").trim().toLowerCase();
  let themeKey = (settings && settings.theme) || "macos";
  let vehicleFilter = null;

  if (rawParam) {
    const parts = rawParam.split(/[;,|]+/);
    for (const p of parts) {
      const t = p.trim();
      if (!t) continue;
      if (THEMES[t]) {
        themeKey = t;
      } else if (t.startsWith("tema=") || t.startsWith("theme=")) {
        const k = t.split("=")[1].trim();
        if (THEMES[k]) themeKey = k;
      } else {
        vehicleFilter = t;
      }
    }
  }

  return {
    themeKey,
    theme: THEMES[themeKey] || THEMES.macos,
    vehicleFilter
  };
}

// ======================================================
// ESCALA TIPOGRÁFICA HOMOLOGADA (APPLE HIG · LEGIBILIDAD GARANTIZADA)
// ======================================================

const TYPE_SCALE = {
  windowTitle: 11,
  windowTitleCompact: 10,
  cardTitle: 14.5,
  cardTitleCompact: 12.5,
  cardSub: 10.5,
  cardSubCompact: 9.5,
  cardRule: 10,
  cardVerif: 10.5,
  cardVerifCompact: 9.5,
  sectionHeader: 8.5,
  bentoTitle: 10.5,
  bentoSub: 9.5,
  pill: 8.5,
  pillCompact: 8,
  footer: 9.5
};

function getTabularFont(size, style = "regular") {
  if (style === "bold") return Font.boldSystemFont(size);
  if (style === "semibold") return Font.semiboldSystemFont(size);
  if (style === "medium") return Font.mediumSystemFont(size);
  try {
    return Font.monospacedDigitSystemFont(size);
  } catch (e) {
    return Font.systemFont(size);
  }
}

// ======================================================
// UTILIDADES SF SYMBOLS NATIVOS (APPLE HIG)
// ======================================================

function createSFSymbolImage(symbolName, size, weight = "semibold") {
  try {
    const sym = SFSymbol.named(symbolName);
    if (!sym) return null;
    if (weight === "bold") sym.applyFont(Font.boldSystemFont(size));
    else if (weight === "semibold") sym.applyFont(Font.semiboldSystemFont(size));
    else if (weight === "medium") sym.applyFont(Font.mediumSystemFont(size));
    else sym.applyFont(Font.systemFont(size));
    return sym.image;
  } catch (e) {
    return null;
  }
}

function addInlineSymbol(parentStack, symbolName, size, tintHex, weight = "semibold") {
  const imgData = createSFSymbolImage(symbolName, size, weight);
  if (imgData) {
    const img = parentStack.addImage(imgData);
    img.imageSize = new Size(size, size);
    if (tintHex) img.tintColor = new Color(tintHex);
    img.resizable = true;
    return img;
  }
  return null;
}

function drawHorizontalHairline(colorHex, alpha) {
  const ctx = new DrawContext();
  ctx.size = new Size(400, 1);
  ctx.opaque = false;
  ctx.respectScreenScale = false;
  ctx.setFillColor(new Color(colorHex, alpha));
  ctx.fillRect(new Rect(0, 0, 400, 1));
  return ctx.getImage();
}

function drawVerticalAccentPill(colorHex, width = 3.5, height = 42) {
  const scale = 3;
  const w = width * scale;
  const h = height * scale;
  const ctx = new DrawContext();
  ctx.size = new Size(w, h);
  ctx.opaque = false;
  ctx.respectScreenScale = false;
  ctx.setFillColor(new Color(colorHex));
  const path = new Path();
  path.addRoundedRect(new Rect(0, 0, w, h), w / 2, w / 2);
  ctx.addPath(path);
  ctx.fillPath();
  return ctx.getImage();
}

// ======================================================
// DETECCIÓN AUTOMÁTICA DE DÍAS FESTIVOS OFICIALES (MÉXICO)
// ======================================================

function getNthWeekdayOfMonth(year, monthIndex, weekday, nth) {
  const firstDay = new Date(year, monthIndex, 1).getDay();
  const offset = (weekday - firstDay + 7) % 7;
  return 1 + offset + (nth - 1) * 7;
}

function getMexicanHolidayInfo(dateObj) {
  const y = dateObj.getFullYear();
  const m = dateObj.getMonth();
  const d = dateObj.getDate();

  if (m === 0 && d === 1) return { isHoliday: true, name: "Año Nuevo" };
  if (m === 4 && d === 1) return { isHoliday: true, name: "Día del Trabajo" };
  if (m === 8 && d === 16) return { isHoliday: true, name: "Independencia" };
  if (m === 11 && d === 25) return { isHoliday: true, name: "Navidad" };

  if (m === 1 && d === getNthWeekdayOfMonth(y, 1, 1, 1)) return { isHoliday: true, name: "Día Constitución" };
  if (m === 2 && d === getNthWeekdayOfMonth(y, 2, 1, 3)) return { isHoliday: true, name: "Natalicio B. Juárez" };
  if (m === 10 && d === getNthWeekdayOfMonth(y, 10, 1, 3)) return { isHoliday: true, name: "Revolución Mex." };

  if (m === 9 && d === 1 && (y - 2024) % 6 === 0) return { isHoliday: true, name: "Transmisión Poder" };

  return { isHoliday: false, name: null };
}

// ======================================================
// CLIMA DETALLADO CDMX (CON SF SYMBOLS Y PRONÓSTICO 3 DÍAS)
// ======================================================

function decodeWMOWeatherCDMX(code, hour24 = null) {
  const isNight = hour24 !== null && (hour24 >= 19 || hour24 < 6);

  if (code === 0 || code === 113) {
    return isNight
      ? { icon: "🌙", sf: "moon.stars.fill", sfColor: "#A5B4FC", label: "Despejado" }
      : { icon: "☀️", sf: "sun.max.fill", sfColor: "#FBBF24", label: "Soleado" };
  }
  if (code === 1) {
    return isNight
      ? { icon: "🌙", sf: "moon.fill", sfColor: "#A5B4FC", label: "Despejado" }
      : { icon: "🌤️", sf: "sun.max.fill", sfColor: "#FBBF24", label: "Despejado" };
  }
  if (code === 2 || code === 116) {
    return isNight
      ? { icon: "☁️", sf: "cloud.moon.fill", sfColor: "#94A3B8", label: "Parc. nublado" }
      : { icon: "⛅", sf: "cloud.sun.fill", sfColor: "#FBBF24", label: "Parc. nublado" };
  }
  if (code === 3 || code === 119 || code === 122) {
    return { icon: "☁️", sf: "cloud.fill", sfColor: "#94A3B8", label: "Nublado" };
  }
  if (code === 45 || code === 48 || code === 143 || code === 248) {
    return { icon: "🌫️", sf: "cloud.fog.fill", sfColor: "#94A3B8", label: "Neblina" };
  }
  if ((code >= 51 && code <= 57) || (code >= 263 && code <= 266)) {
    return { icon: "🌦️", sf: "cloud.drizzle.fill", sfColor: "#38BDF8", label: "Llovizna" };
  }
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82) || (code >= 293 && code <= 308)) {
    return { icon: "🌧️", sf: "cloud.rain.fill", sfColor: "#38BDF8", label: "Lluvia" };
  }
  if (code >= 71 && code <= 77) {
    return { icon: "🌨️", sf: "cloud.hail.fill", sfColor: "#7DD3FC", label: "Granizo / Frío" };
  }
  if ((code >= 95 && code <= 99) || code >= 386) {
    return { icon: "⛈️", sf: "cloud.bolt.rain.fill", sfColor: "#FACC15", label: "Tormenta" };
  }
  return isNight
    ? { icon: "🌙", sf: "moon.fill", sfColor: "#A5B4FC", label: "Templado" }
    : { icon: "🌤️", sf: "cloud.sun.fill", sfColor: "#FBBF24", label: "Templado" };
}

async function tryFetchOpenMeteo() {
  const url = "https://api.open-meteo.com/v1/forecast?latitude=19.4326&longitude=-99.1332&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m&hourly=temperature_2m,weather_code,precipitation_probability&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=4";
  const req = new Request(url);
  req.timeoutInterval = 9;
  req.headers = {
    "Accept": "application/json",
    "User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15"
  };

  const raw = await req.loadString();
  const json = JSON.parse(raw);

  if (!json || !json.current || !Number.isFinite(json.current.temperature_2m)) {
    throw new Error("Open-Meteo sin datos");
  }

  const nowHour = new Date().getHours();
  const tempC = Math.round(json.current.temperature_2m);
  const feelsLike = Number.isFinite(json.current.apparent_temperature) ? Math.round(json.current.apparent_temperature) : tempC;
  const windKmh = Number.isFinite(json.current.wind_speed_10m) ? Math.round(json.current.wind_speed_10m) : null;
  const code = Number.isFinite(json.current.weather_code) ? json.current.weather_code : 1;
  const d = json.daily || {};

  const tempMax = Array.isArray(d.temperature_2m_max) && d.temperature_2m_max.length > 0 ? Math.round(d.temperature_2m_max[0]) : null;
  const tempMin = Array.isArray(d.temperature_2m_min) && d.temperature_2m_min.length > 0 ? Math.round(d.temperature_2m_min[0]) : null;
  const rainProb = Array.isArray(d.precipitation_probability_max) && d.precipitation_probability_max.length > 0 ? Math.round(d.precipitation_probability_max[0]) : 0;
  const sky = decodeWMOWeatherCDMX(code, nowHour);

  const hourlySlots = [];
  const hObj = json.hourly || {};
  if (Array.isArray(hObj.time) && Array.isArray(hObj.temperature_2m)) {
    const todayKey = getLocalDateKey(new Date());
    let startIdx = hObj.time.findIndex(t => t.startsWith(todayKey) && parseInt(t.slice(11, 13), 10) >= nowHour);
    if (startIdx < 0) startIdx = 0;

    for (let step = 0; step < 4; step++) {
      const idx = startIdx + (step * 3);
      if (idx < hObj.time.length) {
        const slotHourNum = parseInt(hObj.time[idx].slice(11, 13), 10);
        const hStr = hObj.time[idx].slice(11, 13) + "h";
        const hTemp = Math.round(hObj.temperature_2m[idx]);
        const hCode = Array.isArray(hObj.weather_code) ? hObj.weather_code[idx] : 1;
        const hRain = Array.isArray(hObj.precipitation_probability) ? Math.round(hObj.precipitation_probability[idx] || 0) : 0;
        const hSky = decodeWMOWeatherCDMX(hCode, slotHourNum);
        hourlySlots.push({
          hour: hStr,
          icon: hSky.icon,
          sf: hSky.sf,
          sfColor: hSky.sfColor,
          temp: hTemp,
          rain: hRain
        });
      }
    }
  }

  const extendedDays = [];
  const diasSemana = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
  if (Array.isArray(d.temperature_2m_max)) {
    for (let i = 1; i <= 3 && i < d.temperature_2m_max.length; i++) {
      const futureDate = new Date(Date.now() + i * 86400000);
      const dayLabel = diasSemana[futureDate.getDay()];
      const dCode = Array.isArray(d.weather_code) && d.weather_code.length > i ? d.weather_code[i] : 1;
      const dSky = decodeWMOWeatherCDMX(dCode, 12);
      extendedDays.push({
        dayName: dayLabel,
        icon: dSky.icon,
        sf: dSky.sf,
        sfColor: dSky.sfColor,
        conditionText: dSky.label,
        tempMax: Math.round(d.temperature_2m_max[i]),
        tempMin: Array.isArray(d.temperature_2m_min) && d.temperature_2m_min.length > i ? Math.round(d.temperature_2m_min[i]) : null,
        rainProb: Array.isArray(d.precipitation_probability_max) && d.precipitation_probability_max.length > i ? Math.round(d.precipitation_probability_max[i] || 0) : 0
      });
    }
  }

  return {
    enabled: true,
    tempC,
    feelsLike,
    windKmh,
    tempMax,
    tempMin,
    rainProb,
    weatherCode: code,
    icon: sky.icon,
    sf: sky.sf,
    sfColor: sky.sfColor,
    conditionText: sky.label,
    hourlySlots,
    tomorrow: extendedDays.length > 0 ? extendedDays[0] : null,
    extendedDays,
    updatedAt: new Date().toISOString()
  };
}

async function tryFetchWttrBackup() {
  const url = "https://wttr.in/Mexico+City?format=j1";
  const req = new Request(url);
  req.timeoutInterval = 8;
  req.headers = { "Accept": "application/json", "User-Agent": "curl/8.4.0" };
  const raw = await req.loadString();
  const json = JSON.parse(raw);

  const cur = json && Array.isArray(json.current_condition) ? json.current_condition[0] : null;
  const days = json && Array.isArray(json.weather) ? json.weather : [];
  if (!cur || !cur.temp_C) throw new Error("wttr sin datos");

  const tempC = parseInt(cur.temp_C, 10);
  const feelsLike = cur.FeelsLikeC ? parseInt(cur.FeelsLikeC, 10) : tempC;
  const windKmh = cur.windspeedKmph ? parseInt(cur.windspeedKmph, 10) : null;
  const wCode = parseInt(cur.weatherCode || "116", 10);
  const day0 = days[0] || null;
  const tempMax = day0 && day0.maxtempC ? parseInt(day0.maxtempC, 10) : null;
  const tempMin = day0 && day0.mintempC ? parseInt(day0.mintempC, 10) : null;

  let rainProb = 0;
  if (day0 && Array.isArray(day0.hourly)) {
    for (const h of day0.hourly) {
      const p = parseInt(h.chanceofrain || "0", 10);
      if (p > rainProb) rainProb = p;
    }
  }

  const extendedDays = [];
  const diasSemana = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
  for (let i = 1; i < days.length; i++) {
    const dy = days[i];
    let tRain = 0;
    let tCode = 116;
    if (Array.isArray(dy.hourly)) {
      for (const h of dy.hourly) {
        const p = parseInt(h.chanceofrain || "0", 10);
        if (p > tRain) tRain = p;
      }
      if (dy.hourly[4] && dy.hourly[4].weatherCode) {
        tCode = parseInt(dy.hourly[4].weatherCode, 10);
      }
    }
    const tSky = decodeWMOWeatherCDMX(tCode, 12);
    const futureDate = new Date(Date.now() + i * 86400000);
    extendedDays.push({
      dayName: diasSemana[futureDate.getDay()],
      icon: tSky.icon,
      sf: tSky.sf,
      sfColor: tSky.sfColor,
      conditionText: tSky.label,
      tempMax: dy.maxtempC ? parseInt(dy.maxtempC, 10) : null,
      tempMin: dy.mintempC ? parseInt(dy.mintempC, 10) : null,
      rainProb: tRain
    });
  }

  const sky = decodeWMOWeatherCDMX(wCode, new Date().getHours());
  return {
    enabled: true,
    tempC,
    feelsLike,
    windKmh,
    tempMax,
    tempMin,
    rainProb,
    weatherCode: wCode,
    icon: sky.icon,
    sf: sky.sf,
    sfColor: sky.sfColor,
    conditionText: sky.label,
    hourlySlots: [],
    tomorrow: extendedDays.length > 0 ? extendedDays[0] : null,
    extendedDays,
    updatedAt: new Date().toISOString()
  };
}

async function fetchCDMXWeather(forceNetwork = false) {
  const settings = readSettings();
  const cached = readWeatherCache();
  if (!settings.showWeather) return { enabled: false };

  if (!forceNetwork && cached && cached.extendedDays && minutesSince(cached.updatedAt) < 45) {
    return { ...cached, enabled: true };
  }

  try {
    const data = await tryFetchOpenMeteo();
    saveWeatherCache(data);
    return data;
  } catch (e1) {
    try {
      const backupData = await tryFetchWttrBackup();
      saveWeatherCache(backupData);
      return backupData;
    } catch (e2) {
      if (cached) return { ...cached, enabled: true };
      return {
        enabled: true,
        tempC: null,
        feelsLike: null,
        windKmh: null,
        tempMax: null,
        tempMin: null,
        rainProb: null,
        icon: "🌤️",
        sf: "cloud.sun.fill",
        sfColor: "#FBBF24",
        conditionText: "Sin red",
        hourlySlots: [],
        tomorrow: null,
        extendedDays: [],
        updatedAt: null
      };
    }
  }
}

function buildWeatherSummaries(weather) {
  if (!weather || weather.enabled === false) {
    return { compact: "", tempText: "", sf: null, sfColor: null, nextDayLine: "" };
  }
  if (weather.tempC === null || weather.tempC === undefined) {
    return { compact: "CDMX", tempText: "", sf: "cloud.sun.fill", sfColor: "#FBBF24", nextDayLine: "Pronóstico sin conexión" };
  }
  let nextStr = "Pronóstico no disponible";
  if (weather.tomorrow && weather.tomorrow.tempMax !== null) {
    const t = weather.tomorrow;
    const minPart = t.tempMin !== null ? `/${t.tempMin}°` : "";
    nextStr = `Mañana: ${t.conditionText} ${t.tempMax}°${minPart} · Lluvia ${t.rainProb ?? 0}%`;
  }
  return {
    compact: `${weather.tempC}°`,
    tempText: `${weather.tempC}°`,
    sf: weather.sf || "cloud.sun.fill",
    sfColor: weather.sfColor || "#FBBF24",
    nextDayLine: nextStr
  };
}

// ======================================================
// UTILIDADES DE PLACA, REGLAS CDMX / CAMe, HORARIOS Y SEMÁFORO
// ======================================================

function getEstadoMeta(estadoNombre) {
  return ESTADOS_CAME_MAP[estadoNombre] || { isCame: false, shortName: "Foráneo" };
}

function getLastDigit(placa) {
  const digits = String(placa || "").replace(/\D/g, "");
  return digits.length > 0 ? parseInt(digits.slice(-1), 10) : 0;
}

function getPlateEndingLabel(placa) {
  const digits = String(placa || "").replace(/\D/g, "");
  return digits.length === 0 ? "•?" : `•${digits.slice(-1)}`;
}

function getDigitSchedule(digit) {
  const map = {
    5: { engomado: "Amarillo", hex: "#FACC15", dia: "Lunes",     diaShort: "Lun", diaNum: 1, m1: [1, 2],   m2: [7, 8],   periodoTxt: "Ene-Feb y Jul-Ago", b1Txt: "Ene-Feb", b2Txt: "Jul-Ago" },
    6: { engomado: "Amarillo", hex: "#FACC15", dia: "Lunes",     diaShort: "Lun", diaNum: 1, m1: [1, 2],   m2: [7, 8],   periodoTxt: "Ene-Feb y Jul-Ago", b1Txt: "Ene-Feb", b2Txt: "Jul-Ago" },
    7: { engomado: "Rosa",     hex: "#F472B6", dia: "Martes",    diaShort: "Mar", diaNum: 2, m1: [2, 3],   m2: [8, 9],   periodoTxt: "Feb-Mar y Ago-Sep", b1Txt: "Feb-Mar", b2Txt: "Ago-Sep" },
    8: { engomado: "Rosa",     hex: "#F472B6", dia: "Martes",    diaShort: "Mar", diaNum: 2, m1: [2, 3],   m2: [8, 9],   periodoTxt: "Feb-Mar y Ago-Sep", b1Txt: "Feb-Mar", b2Txt: "Ago-Sep" },
    3: { engomado: "Rojo",     hex: "#EF4444", dia: "Miércoles", diaShort: "Mié", diaNum: 3, m1: [3, 4],   m2: [9, 10],  periodoTxt: "Mar-Abr y Sep-Oct", b1Txt: "Mar-Abr", b2Txt: "Sep-Oct" },
    4: { engomado: "Rojo",     hex: "#EF4444", dia: "Miércoles", diaShort: "Mié", diaNum: 3, m1: [3, 4],   m2: [9, 10],  periodoTxt: "Mar-Abr y Sep-Oct", b1Txt: "Mar-Abr", b2Txt: "Sep-Oct" },
    1: { engomado: "Verde",    hex: "#22C55E", dia: "Jueves",    diaShort: "Jue", diaNum: 4, m1: [4, 5],   m2: [10, 11], periodoTxt: "Abr-May y Oct-Nov", b1Txt: "Abr-May", b2Txt: "Oct-Nov" },
    2: { engomado: "Verde",    hex: "#22C55E", dia: "Jueves",    diaShort: "Jue", diaNum: 4, m1: [4, 5],   m2: [10, 11], periodoTxt: "Abr-May y Oct-Nov", b1Txt: "Abr-May", b2Txt: "Oct-Nov" },
    9: { engomado: "Azul",     hex: "#3B82F6", dia: "Viernes",   diaShort: "Vie", diaNum: 5, m1: [5, 6],   m2: [11, 12], periodoTxt: "May-Jun y Nov-Dic", b1Txt: "May-Jun", b2Txt: "Nov-Dic" },
    0: { engomado: "Azul",     hex: "#3B82F6", dia: "Viernes",   diaShort: "Vie", diaNum: 5, m1: [5, 6],   m2: [11, 12], periodoTxt: "May-Jun y Nov-Dic", b1Txt: "May-Jun", b2Txt: "Nov-Dic" }
  };
  return map[digit] || map[0];
}

function getSaturdayOrdinalOfMonth(dateObj) {
  return Math.ceil(dateObj.getDate() / 7);
}

function getShortMotorLabel(tipo) {
  if (!tipo) return "Gasolina";
  if (tipo.includes("Eléctrico")) return "Eléctrico";
  if (tipo.includes("Híbrido")) return "Híbrido";
  return "Gasolina";
}

function getCameRuleForDate(dateObj) {
  const holiday = getMexicanHolidayInfo(dateObj);
  if (holiday.isHoliday) {
    return {
      title: `Festivo · ${holiday.name}`,
      sub: "Hoy No Circula habitual suspendido",
      short: `Festivo (${holiday.name})`,
      tintHex: "#30D158"
    };
  }

  const d = dateObj.getDay();
  const map = {
    0: { title: "Dom · Circulan todos", sub: "Sin restricción dominical", short: "Dom: Libre", tintHex: null },
    1: { title: "Lun · Engomado Amarillo", sub: "Descansan 5 y 6 (5:00–22:00h)", short: "Lun: Amarillo (5 y 6)", tintHex: "#FACC15" },
    2: { title: "Mar · Engomado Rosa", sub: "Descansan 7 y 8 (5:00–22:00h)", short: "Mar: Rosa (7 y 8)", tintHex: "#F472B6" },
    3: { title: "Mié · Engomado Rojo", sub: "Descansan 3 y 4 (5:00–22:00h)", short: "Mié: Rojo (3 y 4)", tintHex: "#EF4444" },
    4: { title: "Jue · Engomado Verde", sub: "Descansan 1 y 2 (5:00–22:00h)", short: "Jue: Verde (1 y 2)", tintHex: "#22C55E" },
    5: { title: "Vie · Engomado Azul", sub: "Descansan 9 y 0 (5:00–22:00h)", short: "Vie: Azul (9 y 0)", tintHex: "#3B82F6" },
    6: (() => {
      const sat = getSaturdayOrdinalOfMonth(dateObj);
      if (sat === 5) return { title: "5º Sáb · H-1 circula", sub: "Descansan H-2 y Foráneos (5–22h)", short: "5º Sáb: H-2 y For.", tintHex: null };
      return sat % 2 === 1
        ? { title: `${sat}º Sáb · H-1 impar`, sub: "Descansan 1,3,5,7,9 · H-2 (5–22h)", short: `${sat}º Sáb: Impar (1,3,5,7,9)`, tintHex: null }
        : { title: `${sat}º Sáb · H-1 par`, sub: "Descansan 0,2,4,6,8 · H-2 (5–22h)", short: `${sat}º Sáb: Par (0,2,4,6,8)`, tintHex: null };
    })()
  };
  return map[d] || { title: "CAMe Activo", sub: "Horario 5:00–22:00h", short: "CAMe Activo", tintHex: null };
}

function getTodayCameCompactSummary() {
  return getCameRuleForDate(new Date());
}

function getNextDayCameCompactSummary() {
  return getCameRuleForDate(new Date(Date.now() + 86400000));
}

function daysBetweenDates(startDate, endDate) {
  const s = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate());
  const e = new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate());
  return Math.max(0, Math.round((e - s) / 86400000));
}

function getTimeRemainingUntil(refDate, endHour) {
  const endTarget = new Date(refDate.getFullYear(), refDate.getMonth(), refDate.getDate(), endHour, 0, 0);
  const diffMs = endTarget - refDate;
  if (diffMs <= 0) return null;
  const totalMins = Math.ceil(diffMs / 60000);
  const h = Math.floor(totalMins / 60);
  const m = totalMins % 60;
  if (h > 0 && m > 0) return `${h}h ${m}m`;
  if (h > 0) return `${h}h`;
  return `${m}m`;
}

function evaluateVerificationTrafficLight(vehicle, schedule, estadoMeta) {
  const holo = vehicle.holograma || "Sin holograma";
  const tipo = vehicle.tipo || "Gasolina / Diésel";

  if (tipo === "Eléctrico (EV)" || holo === "Exento") {
    return {
      status: "green",
      colorHex: "#30D158",
      shortLabel: "Exento de verificación",
      compactLabel: "Exento",
      bimestreActual: "Exento",
      daysLeftInBimester: null,
      detailText: "Vehículo exento de verificación"
    };
  }

  if (holo === "00") {
    return {
      status: "green",
      colorHex: "#30D158",
      shortLabel: "Exento (Holograma 00)",
      compactLabel: "Holograma 00",
      bimestreActual: "Exento 2 años",
      daysLeftInBimester: null,
      detailText: "Exento por 2 años (Holograma 00)"
    };
  }

  // Foráneo sin holograma voluntario (0 o 00) verifica según su entidad
  if (!estadoMeta.isCame && holo !== "0") {
    return {
      status: "neutral",
      colorHex: "#94A3B8",
      shortLabel: "Calendario de su estado",
      compactLabel: "Foráneo",
      bimestreActual: "Según su estado",
      daysLeftInBimester: null,
      detailText: "Verifica según calendario de su estado"
    };
  }

  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1;
  const day = now.getDate();
  const lastDayOfMonth = new Date(year, month, 0).getDate();

  const isFirstHalf = month <= 6;
  const bimestre = isFirstHalf ? schedule.m1 : schedule.m2;
  const bimestreTxt = isFirstHalf ? schedule.b1Txt : schedule.b2Txt;
  const mStart = bimestre[0];
  const mEnd = bimestre[1];

  if (month < mStart) {
    const deadlineDate = new Date(year, mEnd, 0);
    const daysToClose = daysBetweenDates(now, deadlineDate);
    return {
      status: "green",
      colorHex: "#30D158",
      shortLabel: `Próx: ${bimestreTxt} ${year} · Faltan ${daysToClose}d`,
      compactLabel: `Próx: ${bimestreTxt} (${daysToClose}d)`,
      bimestreActual: bimestreTxt,
      daysLeftInBimester: null,
      detailText: `Próxima en ${bimestreTxt} ${year} · Faltan ${daysToClose} días`
    };
  }

  const currentPeriodKey = `${year}-${isFirstHalf ? "1" : "2"}`;
  const isVerifiedThisPeriod = vehicle.verifiedPeriod === currentPeriodKey;

  const nextYear = isFirstHalf ? year : year + 1;
  const nextBimestreTxt = isFirstHalf ? schedule.b2Txt : schedule.b1Txt;
  const nextMEnd = isFirstHalf ? schedule.m2[1] : schedule.m1[1];
  const nextDeadlineDate = new Date(nextYear, nextMEnd, 0);
  const daysToNextClose = daysBetweenDates(now, nextDeadlineDate);

  if (month === mStart || month === mEnd) {
    if (isVerifiedThisPeriod) {
      return {
        status: "green",
        colorHex: "#30D158",
        isDueNow: false,
        verifiedCompleted: true,
        currentPeriodKey,
        shortLabel: `Próx: ${nextBimestreTxt} ${nextYear} · Faltan ${daysToNextClose}d`,
        compactLabel: `Próx: ${nextBimestreTxt} (${daysToNextClose}d)`,
        bimestreActual: `${nextBimestreTxt} ${nextYear}`,
        daysLeftInBimester: null,
        detailText: `Verificado · Siguiente: ${nextBimestreTxt} ${nextYear} (${daysToNextClose}d)`
      };
    }

    const daysLeft = month === mStart
      ? (lastDayOfMonth - day) + new Date(year, mEnd, 0).getDate()
      : (lastDayOfMonth - day);

    if (month === mEnd && daysLeft <= 10) {
      return {
        status: "red",
        colorHex: "#FF453A",
        isDueNow: true,
        verifiedCompleted: false,
        currentPeriodKey,
        shortLabel: `¡Cierra en ${daysLeft}d! (${bimestreTxt})`,
        compactLabel: `Cierra en ${daysLeft}d`,
        bimestreActual: bimestreTxt,
        daysLeftInBimester: daysLeft,
        detailText: `Últimos ${daysLeft} días (${bimestreTxt})`
      };
    }

    return {
      status: "yellow",
      colorHex: "#FF9F0A",
      isDueNow: true,
      verifiedCompleted: false,
      currentPeriodKey,
      shortLabel: `En tiempo (${bimestreTxt}) · Quedan ${daysLeft}d`,
      compactLabel: `En tiempo (${daysLeft}d)`,
      bimestreActual: bimestreTxt,
      daysLeftInBimester: daysLeft,
      detailText: `En bimestre (${bimestreTxt}) · Quedan ${daysLeft} días`
    };
  }

  // Si ya pasó el bimestre en curso (ej. registrado en junio con terminación ene-feb) y no está marcado como verificado
  if (month > mEnd && !isVerifiedThisPeriod) {
    return {
      status: "red",
      colorHex: "#FF453A",
      isDueNow: true,
      verifiedCompleted: false,
      currentPeriodKey,
      shortLabel: `Pendiente / Vencida (${bimestreTxt})`,
      compactLabel: `Pendiente (${bimestreTxt})`,
      bimestreActual: bimestreTxt,
      daysLeftInBimester: 0,
      detailText: `Periodo ${bimestreTxt} sin registro · Verifica o marca como completado`
    };
  }

  return {
    status: "green",
    colorHex: "#30D158",
    shortLabel: `Próx: ${nextBimestreTxt} ${nextYear} · Faltan ${daysToNextClose}d`,
    compactLabel: `Próx: ${nextBimestreTxt} (${daysToNextClose}d)`,
    bimestreActual: `${nextBimestreTxt} ${nextYear}`,
    daysLeftInBimester: null,
    detailText: `Siguiente: ${nextBimestreTxt} ${nextYear} · Faltan ${daysToNextClose} días`
  };
}

function evaluateVehicleCirculation(vehicle, contingency, refDate = new Date(), applyCurrentTimeWindow = true) {
  const dayOfWeek = refDate.getDay();
  const hour = refDate.getHours();
  const digit = getLastDigit(vehicle.placa);
  const schedule = getDigitSchedule(digit);
  const isEven = digit % 2 === 0;
  const holo = vehicle.holograma || "Sin holograma";
  const tipo = vehicle.tipo || "Gasolina / Diésel";
  const estadoMeta = getEstadoMeta(vehicle.estado);
  const isExemptType = tipo === "Eléctrico (EV)" || holo === "Exento";
  const hasVoluntaryZeroHolo = !estadoMeta.isCame && (holo === "00" || holo === "0");
  const holiday = getMexicanHolidayInfo(refDate);

  let restAndContingencyLine = "";
  let restrictionRuleShort = "";
  let restrictionRuleFull = "";
  let restrictedDayNormal = false;
  let restrictionHoursLabel = "5–22h";
  let restrictionEndHour = 22;
  let hasSaturdayRestriction = false;

  if (isExemptType) {
    restAndContingencyLine = "Exento de Hoy No Circula y Contingencia";
    restrictionRuleShort = "Exento";
    restrictionRuleFull = "Exento de Hoy No Circula";
  } else if (holo === "00" || holo === "0") {
    // Aplica tanto a estados CAMe como a foráneos con verificación voluntaria H-0 / H-00
    restAndContingencyLine = `Solo en Contingencia Fase I descansa ${schedule.dia} (5–22h)`;
    restrictionRuleShort = `Solo Fase I: ${schedule.diaShort}`;
    restrictionRuleFull = `Solo en Contingencia Fase I descansa ${schedule.dia} (5–22h)`;
  } else if (!estadoMeta.isCame) {
    hasSaturdayRestriction = true;
    restAndContingencyLine = `Descansa L-V (5–11h), ${schedule.diaShort} y Sáb (5–22h)`;
    restrictionRuleShort = `L-V 5–11h, ${schedule.diaShort} y Sáb`;
    restrictionRuleFull = `L-V (5–11h), ${schedule.dia} y Sábados (5–22h)`;
    if (dayOfWeek === schedule.diaNum || dayOfWeek === 6) {
      restrictedDayNormal = true;
      restrictionHoursLabel = "5–22h";
      restrictionEndHour = 22;
    } else if (dayOfWeek >= 1 && dayOfWeek <= 5) {
      restrictedDayNormal = true;
      restrictionHoursLabel = "5–11h";
      restrictionEndHour = 11;
    }
  } else if (holo === "1") {
    hasSaturdayRestriction = true;
    const sabRule = isEven ? "2º/4º Sáb" : "1º/3º Sáb";
    restAndContingencyLine = `Descansa ${schedule.dia} y ${sabRule} (5–22h) · Fase I: Doble NC`;
    restrictionRuleShort = `${schedule.diaShort} y ${sabRule} (5–22h)`;
    restrictionRuleFull = `${schedule.dia} y ${isEven ? "2º/4º Sáb" : "1º/3º Sáb"} (5:00–22:00h)`;
    if (dayOfWeek === schedule.diaNum) restrictedDayNormal = true;
    if (dayOfWeek === 6) {
      const satOrd = getSaturdayOrdinalOfMonth(refDate);
      if ((isEven && (satOrd === 2 || satOrd === 4)) || (!isEven && (satOrd === 1 || satOrd === 3))) {
        restrictedDayNormal = true;
      }
    }
  } else {
    hasSaturdayRestriction = true;
    restAndContingencyLine = `Descansa ${schedule.dia} y Sábados (5–22h) · Fase I: Descansa`;
    restrictionRuleShort = `${schedule.diaShort} y Sábados (5–22h)`;
    restrictionRuleFull = `${schedule.dia} y Sábados (5:00–22:00h)`;
    if (dayOfWeek === schedule.diaNum || dayOfWeek === 6) {
      restrictedDayNormal = true;
    }
  }

  if (holiday.isHoliday) {
    restrictedDayNormal = false;
  }

  let affectedByContingency = false;
  let contingencyReason = "";

  if (contingency && contingency.active) {
    if (isExemptType) {
      affectedByContingency = false;
      contingencyReason = "Exento en contingencia";
    } else if (holo === "00" || holo === "0") {
      if (dayOfWeek === schedule.diaNum) {
        affectedByContingency = true;
        contingencyReason = `Contingencia Fase I: term. ${digit} descansa (5–22h)`;
        restrictionHoursLabel = "5–22h";
        restrictionEndHour = 22;
      } else {
        affectedByContingency = false;
        contingencyReason = `H-${holo} circula hoy`;
      }
    } else if (!estadoMeta.isCame) {
      affectedByContingency = true;
      contingencyReason = "Foráneo restringido por contingencia (5–22h)";
      restrictionHoursLabel = "5–22h";
      restrictionEndHour = 22;
    } else if (holo === "2" || holo === "Sin holograma") {
      affectedByContingency = true;
      contingencyReason = "Holograma 2 restringido por contingencia (5–22h)";
      restrictionHoursLabel = "5–22h";
      restrictionEndHour = 22;
    } else if (holo === "1") {
      affectedByContingency = true;
      contingencyReason = "Holograma 1 en Doble No Circula (5–22h)";
      restrictionHoursLabel = "5–22h";
      restrictionEndHour = 22;
    }
  }

  const dayRestricted = (contingency && contingency.active)
    ? affectedByContingency
    : restrictedDayNormal;

  let inRestrictedHours = true;
  if (applyCurrentTimeWindow && dayRestricted) {
    inRestrictedHours = hour >= 5 && hour < restrictionEndHour;
  }

  const circulatesTodayFinal = !(dayRestricted && inRestrictedHours);
  const timeLeftRestricted = !circulatesTodayFinal ? getTimeRemainingUntil(refDate, restrictionEndHour) : null;

  let pillStatusText = "CIRCULA";
  if (!circulatesTodayFinal) {
    pillStatusText = timeLeftRestricted
      ? `NO CIRCULA · Libre en ${timeLeftRestricted}`
      : `NO CIRCULA · ${restrictionHoursLabel}`;
  } else if (dayRestricted && !inRestrictedHours) {
    pillStatusText = "CIRCULA (LIBRE)";
  } else if (holiday.isHoliday && !(contingency && contingency.active) && !isExemptType && holo !== "0" && holo !== "00") {
    pillStatusText = "CIRCULA · FESTIVO";
  }

  let statusSubExtended = "";
  if (!circulatesTodayFinal) {
    statusSubExtended = (contingency && contingency.active && affectedByContingency)
      ? contingencyReason
      : `Descansa: ${restrictionRuleFull}`;
  } else if (dayRestricted && !inRestrictedHours) {
    statusSubExtended = `Fuera de horario restringido (${restrictionHoursLabel})`;
  } else if (holiday.isHoliday && !(contingency && contingency.active)) {
    statusSubExtended = `Festivo oficial (${holiday.name}) · Sin restricción habitual`;
  } else {
    statusSubExtended = restAndContingencyLine;
  }

  const verification = evaluateVerificationTrafficLight(vehicle, schedule, estadoMeta);

  // Prioridad para Smart Sort (menor número = mayor urgencia)
  let priorityScore = 10;
  if (!circulatesTodayFinal) priorityScore = 1;
  else if (verification.status === "red") priorityScore = 2;
  else if (verification.status === "yellow") priorityScore = 3;

  return {
    ...vehicle,
    apodo: vehicle.apodo || "Auto",
    placa: vehicle.placa || "",
    holograma: holo,
    hasVoluntaryZeroHolo,
    motorShort: getShortMotorLabel(tipo),
    estadoMeta,
    digit,
    endingLabel: getPlateEndingLabel(vehicle.placa),
    schedule,
    hasSaturdayRestriction,
    restAndContingencyLine,
    restrictionRuleShort,
    restrictionRuleFull,
    dayRestricted,
    circulatesTodayFinal,
    pillStatusText,
    statusSubExtended,
    affectedByContingency,
    contingencyReason,
    verification,
    priorityScore
  };
}

function sortVehiclesByPriority(evaluatedList) {
  return [...evaluatedList].sort((a, b) => a.priorityScore - b.priorityScore);
}

// ======================================================
// CONSULTA DE CONTINGENCIA AMBIENTAL (CAMe) - ACTUALIZACIÓN HORARIA
// ======================================================

async function fetchContingencyStatus(forceNetwork = false) {
  const cached = readContingencyCache();
  if (!forceNetwork && cached && minutesSince(cached.checkedAt) < APP_CONFIG.minAutoSyncMinutes) {
    return cached;
  }

  try {
    const req = new Request("https://www.gob.mx/comisionambiental");
    req.timeoutInterval = 10;
    req.headers = {
      "User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15"
    };
    const html = await req.loadString();

    const cleanText = html
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<[^>]*>/g, " ")
      .replace(/&nbsp;/gi, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 35000);

    const lower = cleanText.toLowerCase();

    const findFirstPos = (patterns) => {
      let minIdx = -1;
      for (const pat of patterns) {
        const idx = lower.indexOf(pat);
        if (idx !== -1 && (minIdx === -1 || idx < minIdx)) {
          minIdx = idx;
        }
      }
      return minIdx;
    };

    const idxActiva = findFirstPos([
      "se activa la fase i",
      "se activa la fase ii",
      "se activa contingencia ambiental",
      "continúa la fase i",
      "continua la fase i",
      "se mantiene la fase i",
      "se mantiene la fase ii",
      "doble hoy no circula"
    ]);
    const idxSuspende = findFirstPos([
      "se suspende la contingencia",
      "suspensión de la contingencia",
      "suspension de la contingencia"
    ]);

    let isActive = false;
    if (idxActiva !== -1 && (idxSuspende === -1 || idxActiva < idxSuspende)) {
      isActive = true;
    }

    const isPhase2 = isActive && lower.indexOf("fase ii") !== -1;

    const result = {
      active: isActive,
      phase: isActive ? (isPhase2 ? "Fase II" : "Fase I") : null,
      summary: isActive
        ? `Contingencia Ambiental ${isPhase2 ? "Fase II" : "Fase I"} ACTIVA`
        : "Sin contingencia ambiental",
      checkedAt: new Date().toISOString()
    };

    saveContingencyCache(result);
    return result;
  } catch (e) {
    return cached;
  }
}

// ======================================================
// NOTIFICACIONES INTELIGENTES (CONTINGENCIA Y VERIFICACIÓN)
// ======================================================

async function evaluateSmartNotifications(vehicles, contingency, settings) {
  if (!settings || settings.notificationsEnabled === false) return;
  if (!Array.isArray(vehicles) || vehicles.length === 0) return;

  let state = {};
  try {
    if (fm.fileExists(notifyStatePath)) {
      state = JSON.parse(fm.readString(notifyStatePath)) || {};
    }
  } catch (e) {}

  const today = getLocalDateKey(new Date());
  const evaluated = vehicles.map(v => evaluateVehicleCirculation(v, contingency));

  if (contingency && contingency.active) {
    const affected = evaluated.filter(v => v.affectedByContingency);
    const contKey = `CONT_${today}`;
    if (affected.length > 0 && !state[contKey]) {
      try {
        const n = new Notification();
        n.title = `⚠️ Contingencia Ambiental ${contingency.phase || "Fase I"}`;
        n.body = `Hoy NO circulan (5:00–22:00h): ${affected.map(a => `${a.apodo} (${a.endingLabel})`).join(", ")}.`;
        n.sound = "default";
        await n.schedule();
        state[contKey] = true;
      } catch (e) {}
    }
  }

  for (const item of evaluated) {
    const dLeft = item.verification.daysLeftInBimester;
    if (dLeft !== null && dLeft <= 10) {
      const vKey = `VERIF_${item.id || item.placa}_${today}`;
      if (!state[vKey]) {
        try {
          const n = new Notification();
          n.title = dLeft === 0
            ? `🚨 Verificación pendiente · ${item.apodo}`
            : `🚗 Verificación por vencer · ${item.apodo}`;
          n.body = dLeft === 0
            ? `El periodo ${item.verification.bimestreActual} de tu auto (${item.endingLabel}) requiere atención.`
            : `Quedan ${dLeft} día(s) para verificar (${item.verification.bimestreActual}) tu auto terminación ${item.endingLabel}.`;
          n.sound = "default";
          await n.schedule();
          state[vKey] = true;
        } catch (e) {}
      }
    }
  }

  try {
    fm.writeString(notifyStatePath, JSON.stringify(state, null, 2));
  } catch (e) {}
}

// ======================================================
// MOTOR VISUAL APPLE HIG + VENTANA macOS (TODOS LOS TAMAÑOS)
// ======================================================

function applyGradientBackground(widget, theme) {
  const grad = new LinearGradient();
  grad.colors = [new Color(theme.bgStart), new Color(theme.bgEnd)];
  grad.locations = [0, 1];
  widget.backgroundGradient = grad;
}

function createStyledCard(parentStack, theme, paddingArr = [8, 10, 8, 10], radius = 11, options = {}) {
  const card = parentStack.addStack();
  card.layoutVertically();
  const tintHex = options.tintHex || null;
  if (tintHex) {
    card.backgroundColor = new Color(tintHex, options.tintAlpha || 0.12);
    card.borderColor = new Color(tintHex, options.borderAlpha || 0.35);
    card.borderWidth = 0.75;
  } else {
    card.backgroundColor = new Color(theme.cardBg, theme.cardAlpha);
    card.borderColor = new Color(theme.border, theme.borderAlpha);
    card.borderWidth = 0.5;
  }
  card.cornerRadius = radius;
  card.setPadding(paddingArr[0], paddingArr[1], paddingArr[2], paddingArr[3]);
  return card;
}

function drawTrafficLightPill(statusColorHex, size = 8.5) {
  const scale = 3;
  const s = size * scale;
  const ctx = new DrawContext();
  ctx.size = new Size(s, s);
  ctx.opaque = false;
  ctx.respectScreenScale = false;

  ctx.setFillColor(new Color(statusColorHex, 0.25));
  ctx.fillEllipse(new Rect(0, 0, s, s));

  const inset = s * 0.22;
  ctx.setFillColor(new Color(statusColorHex));
  ctx.fillEllipse(new Rect(inset, inset, s - inset * 2, s - inset * 2));

  return ctx.getImage();
}

function renderMacWindowHeader(widget, theme, options = {}) {
  const {
    windowTitle = "CDMX · Movilidad",
    wTexts = null,
    showWeatherInHeader = false,
    contingency = { active: false },
    compact = false
  } = options;

  const titleBar = widget.addStack();
  titleBar.centerAlignContent();
  titleBar.backgroundColor = new Color(theme.titleBarBg || theme.cardBg, theme.isLight ? 0.90 : 0.76);
  titleBar.setPadding(compact ? 4.5 : 5.5, compact ? 10 : 12, compact ? 4.5 : 5.5, compact ? 10 : 12);

  // Semáforo macOS clásico intacto
  const dotSize = compact ? 7 : 8.5;
  const dotGap = compact ? 4.5 : 5.5;
  const trafficColors = ["#FF5F56", "#FFBD2E", "#27C93F"];

  for (let i = 0; i < trafficColors.length; i++) {
    const dot = titleBar.addStack();
    dot.size = new Size(dotSize, dotSize);
    dot.cornerRadius = dotSize / 2;
    dot.backgroundColor = new Color(trafficColors[i]);
    if (i < trafficColors.length - 1) titleBar.addSpacer(dotGap);
  }

  titleBar.addSpacer();

  if (showWeatherInHeader && wTexts && wTexts.tempText && !compact) {
    if (wTexts.sf) {
      addInlineSymbol(titleBar, wTexts.sf, 10, wTexts.sfColor, "semibold");
      titleBar.addSpacer(3);
    }
    const wLbl = titleBar.addText(wTexts.tempText);
    wLbl.textColor = new Color(theme.textSub);
    wLbl.font = getTabularFont(TYPE_SCALE.windowTitle, "semibold");
    wLbl.lineLimit = 1;
    titleBar.addSpacer(7);
  }

  if (compact && wTexts && wTexts.sf && wTexts.tempText) {
    addInlineSymbol(titleBar, wTexts.sf, 9.5, wTexts.sfColor, "semibold");
    titleBar.addSpacer(3);
  }

  const titleLbl = titleBar.addText(windowTitle);
  titleLbl.textColor = new Color(theme.textMain);
  titleLbl.font = Font.semiboldSystemFont(compact ? TYPE_SCALE.windowTitleCompact : TYPE_SCALE.windowTitle);
  titleLbl.lineLimit = 1;
  titleLbl.minimumScaleFactor = 0.75;

  titleBar.addSpacer(6);

  const statusPill = titleBar.addStack();
  statusPill.centerAlignContent();
  const stColor = contingency && contingency.active ? theme.danger : theme.success;
  statusPill.backgroundColor = new Color(stColor, 0.18);
  statusPill.borderColor = new Color(stColor, 0.45);
  statusPill.borderWidth = 0.75;
  statusPill.cornerRadius = 5.5;
  statusPill.setPadding(1.5, 5.5, 1.5, 5.5);

  const phaseTxt = contingency && contingency.phase ? contingency.phase.toUpperCase() : "FASE I";
  const stTxt = statusPill.addText(contingency && contingency.active ? phaseTxt : (compact ? "OK" : "Sin conting."));
  stTxt.textColor = new Color(stColor);
  stTxt.font = Font.boldSystemFont(compact ? TYPE_SCALE.pillCompact : TYPE_SCALE.pill);
  stTxt.lineLimit = 1;

  // Separador horizontal limpio con DrawContext (sin bug de ancho 0)
  const sepWrap = widget.addStack();
  const lineImg = sepWrap.addImage(drawHorizontalHairline(theme.border, theme.borderAlpha * 1.4));
  lineImg.resizable = true;

  return titleBar;
}

function addCirculationPill(parentStack, item, theme, compact = false) {
  const pill = parentStack.addStack();
  pill.centerAlignContent();
  const colorHex = item.circulatesTodayFinal ? theme.success : theme.danger;
  pill.backgroundColor = new Color(colorHex, 0.15);
  pill.borderColor = new Color(colorHex, 0.45);
  pill.borderWidth = 0.75;
  pill.cornerRadius = 5.5;
  pill.setPadding(compact ? 1.5 : 2, compact ? 5.5 : 6.5, compact ? 1.5 : 2, compact ? 5.5 : 6.5);

  const symName = item.circulatesTodayFinal ? "checkmark.circle.fill" : "xmark.circle.fill";
  addInlineSymbol(pill, symName, compact ? 8 : 8.5, colorHex, "bold");
  pill.addSpacer(3);

  const pillLabel = compact && !item.circulatesTodayFinal ? "NO CIRCULA" : item.pillStatusText;
  const txt = pill.addText(pillLabel);
  txt.textColor = new Color(colorHex);
  txt.font = Font.boldSystemFont(compact ? TYPE_SCALE.pillCompact : TYPE_SCALE.pill);
  txt.lineLimit = 1;
  txt.minimumScaleFactor = 0.78;
  return pill;
}

/**
 * Tarjeta de vehículo minimalista estilo Apple HIG:
 * - Fondo neutro limpio (solo se tinta en rojo/ámbar si hay restricción activa o verificación urgente).
 * - Barra vertical lateral (3.5px) con el color oficial del engomado.
 */
function renderAppleStackedVehicleCard(parentStack, item, theme, options = {}) {
  const {
    padV = 8,
    padH = 10,
    radius = 11,
    titleSize = compact ? TYPE_SCALE.cardTitleCompact : TYPE_SCALE.cardTitle,
    subSize = compact ? TYPE_SCALE.cardSubCompact : TYPE_SCALE.cardSub,
    verifSize = compact ? TYPE_SCALE.cardVerifCompact : TYPE_SCALE.cardVerif,
    ruleSize = TYPE_SCALE.cardRule,
    showRuleLine = true,
    compact = false,
    lineGap = 3.5,
    accentHeight = 44,
    cardUrl = null
  } = options;

  // Colorimetría semántica estricta:
  // Solo tintamos el fondo cuando requiere atención real (no circula o verificación roja/amarilla)
  let cardTintOpts = {};
  if (!item.circulatesTodayFinal) {
    cardTintOpts = { tintHex: theme.danger, tintAlpha: 0.13, borderAlpha: 0.42 };
  } else if (item.verification.status === "red") {
    cardTintOpts = { tintHex: theme.danger, tintAlpha: 0.09, borderAlpha: 0.32 };
  } else if (item.verification.status === "yellow") {
    cardTintOpts = { tintHex: theme.warning, tintAlpha: 0.09, borderAlpha: 0.32 };
  }

  const card = createStyledCard(parentStack, theme, [padV, padH, padV, padH], radius, cardTintOpts);
  if (cardUrl) card.url = cardUrl;

  const outerRow = card.addStack();
  outerRow.centerAlignContent();

  // Indicador lateral del color del engomado (estilo Apple Calendar)
  const barImg = outerRow.addImage(drawVerticalAccentPill(item.schedule.hex, 3.5, accentHeight));
  barImg.imageSize = new Size(3.5, accentHeight);

  outerRow.addSpacer(8.5);

  const bodyCol = outerRow.addStack();
  bodyCol.layoutVertically();

  // 1. Apodo (izq.) + Píldora CIRCULA / NO CIRCULA (der.)
  const r1 = bodyCol.addStack();
  r1.centerAlignContent();
  const nameTxt = r1.addText(item.apodo);
  nameTxt.textColor = new Color(theme.textMain);
  nameTxt.font = Font.boldSystemFont(titleSize);
  nameTxt.lineLimit = 1;
  nameTxt.minimumScaleFactor = 0.8;
  r1.addSpacer();
  addCirculationPill(r1, item, theme, compact);

  bodyCol.addSpacer(lineGap);

  // 2. Placa, terminación, holograma, estado y motor
  const r2 = bodyCol.addStack();
  r2.centerAlignContent();
  const plateLine = compact
    ? `${item.placa} (${item.endingLabel}) · H-${item.holograma}`
    : `${item.placa} (${item.endingLabel}) · H-${item.holograma} · ${item.estadoMeta.shortName} · ${item.motorShort}`;
  const plateTxt = r2.addText(plateLine);
  plateTxt.textColor = new Color(theme.textSub);
  plateTxt.font = getTabularFont(subSize, "medium");
  plateTxt.lineLimit = 1;
  plateTxt.minimumScaleFactor = 0.8;
  r2.addSpacer();
  if (compact) {
    const dShort = r2.addText(item.schedule.diaShort);
    dShort.textColor = new Color(item.schedule.hex);
    dShort.font = Font.boldSystemFont(subSize);
  }

  // 3. Regla clara (sin ambigüedades)
  if (showRuleLine && !compact) {
    bodyCol.addSpacer(lineGap);
    const r3 = bodyCol.addStack();
    r3.centerAlignContent();
    const ruleTxt = r3.addText(item.statusSubExtended);
    ruleTxt.textColor = new Color(!item.circulatesTodayFinal ? theme.danger : theme.textMuted);
    ruleTxt.font = Font.mediumSystemFont(ruleSize);
    ruleTxt.lineLimit = 1;
    ruleTxt.minimumScaleFactor = 0.8;
    r3.addSpacer();
  }

  bodyCol.addSpacer(lineGap);

  // 4. Próxima verificación + días restantes
  const r4 = bodyCol.addStack();
  r4.centerAlignContent();
  const dot = r4.addImage(drawTrafficLightPill(item.verification.colorHex, 8));
  dot.imageSize = new Size(8, 8);
  r4.addSpacer(4.5);
  const verifLabel = compact ? item.verification.compactLabel : item.verification.shortLabel;
  const verifTxt = r4.addText(verifLabel);
  verifTxt.textColor = new Color(item.verification.colorHex);
  verifTxt.font = getTabularFont(verifSize, "semibold");
  verifTxt.lineLimit = 1;
  verifTxt.minimumScaleFactor = 0.8;
  r4.addSpacer();

  return card;
}

function renderLargeBentoFooterGrid(parentStack, theme, wInfo, contingency, showExtendedWeather = false, padV = 8.5) {
  const grid = parentStack.addStack();
  grid.centerAlignContent();

  // Columna 1: Clima CDMX Actual
  const weatherCard = createStyledCard(grid, theme, [padV, 10, padV, 10], 11);
  const wHead = weatherCard.addStack();
  wHead.centerAlignContent();
  const wLbl = wHead.addText("CLIMA CDMX");
  wLbl.textColor = new Color(theme.textMuted);
  wLbl.font = Font.boldSystemFont(TYPE_SCALE.sectionHeader);
  wHead.addSpacer();
  addInlineSymbol(wHead, "drop.fill", 7.5, theme.primary, "bold");
  wHead.addSpacer(2);
  const rainBadge = wHead.addText(
    wInfo && wInfo.rainProb !== null && wInfo.rainProb !== undefined
      ? `${wInfo.rainProb}%`
      : "Hoy"
  );
  rainBadge.textColor = new Color(theme.primary);
  rainBadge.font = getTabularFont(TYPE_SCALE.sectionHeader, "bold");

  weatherCard.addSpacer(4.5);

  const wMainRow = weatherCard.addStack();
  wMainRow.centerAlignContent();
  if (wInfo && wInfo.tempC !== null && wInfo.tempC !== undefined) {
    addInlineSymbol(wMainRow, wInfo.sf || "cloud.sun.fill", 11, wInfo.sfColor || "#FBBF24", "semibold");
    wMainRow.addSpacer(4.5);
    const showFeels = showExtendedWeather && wInfo.feelsLike !== null && wInfo.conditionText.length <= 10;
    const feelsPart = showFeels ? ` (Sens. ${wInfo.feelsLike}°)` : "";
    const wMainTxt = wMainRow.addText(`${wInfo.conditionText} · ${wInfo.tempC}°C${feelsPart}`);
    wMainTxt.textColor = new Color(theme.textMain);
    wMainTxt.font = getTabularFont(TYPE_SCALE.bentoTitle, "semibold");
    wMainTxt.lineLimit = 1;
    wMainTxt.minimumScaleFactor = 0.78;
  } else {
    const wMainTxt = wMainRow.addText("Sin datos de red");
    wMainTxt.textColor = new Color(theme.textSub);
    wMainTxt.font = Font.semiboldSystemFont(TYPE_SCALE.bentoTitle);
  }
  wMainRow.addSpacer();

  weatherCard.addSpacer(3.5);

  const wSubRow = weatherCard.addStack();
  wSubRow.centerAlignContent();
  let wSubLine = (wInfo && wInfo.tempMax !== null && wInfo.tempMin !== null)
    ? `Máx ${wInfo.tempMax}° · Mín ${wInfo.tempMin}°`
    : "Pronóstico del día";
  if (showExtendedWeather && wInfo && wInfo.windKmh !== null) {
    wSubLine += ` · Viento ${wInfo.windKmh} km/h`;
  }
  const wSubTxt = wSubRow.addText(wSubLine);
  wSubTxt.textColor = new Color(theme.textSub);
  wSubTxt.font = getTabularFont(TYPE_SCALE.bentoSub, "regular");
  wSubTxt.lineLimit = 1;
  wSubTxt.minimumScaleFactor = 0.78;
  wSubRow.addSpacer();

  grid.addSpacer(7);

  // Columna 2: Regla CAMe Vigente Hoy
  const cameToday = getTodayCameCompactSummary();
  const ruleCardOptions = cameToday.tintHex
    ? { tintHex: cameToday.tintHex, tintAlpha: 0.13, borderAlpha: 0.40 }
    : {};
  const ruleCard = createStyledCard(grid, theme, [padV, 10, padV, 10], 11, ruleCardOptions);

  const rHead = ruleCard.addStack();
  rHead.centerAlignContent();
  const rLbl = rHead.addText("REGLA CAME HOY");
  rLbl.textColor = new Color(cameToday.tintHex || theme.textMuted);
  rLbl.font = Font.boldSystemFont(TYPE_SCALE.sectionHeader);
  rHead.addSpacer();
  const rState = rHead.addText(contingency.active ? (contingency.phase || "FASE I") : "Normal");
  rState.textColor = new Color(contingency.active ? theme.danger : theme.success);
  rState.font = Font.boldSystemFont(TYPE_SCALE.sectionHeader);

  ruleCard.addSpacer(4.5);

  const rMainRow = ruleCard.addStack();
  rMainRow.centerAlignContent();
  const rMainTxt = rMainRow.addText(cameToday.title);
  rMainTxt.textColor = new Color(theme.textMain);
  rMainTxt.font = Font.boldSystemFont(TYPE_SCALE.bentoTitle);
  rMainTxt.lineLimit = 1;
  rMainTxt.minimumScaleFactor = 0.78;
  rMainRow.addSpacer();

  ruleCard.addSpacer(3.5);

  const rSubRow = ruleCard.addStack();
  rSubRow.centerAlignContent();
  const rSubTxt = rSubRow.addText(cameToday.sub);
  rSubTxt.textColor = new Color(theme.textSub);
  rSubTxt.font = Font.systemFont(TYPE_SCALE.bentoSub);
  rSubTxt.lineLimit = 1;
  rSubTxt.minimumScaleFactor = 0.78;
  rSubRow.addSpacer();

  return grid;
}

function renderNextJourneyCard(parentStack, theme, vehicles, contingency, wInfo, padV = 8.5, includeTomorrowWeather = true) {
  const nextDate = new Date(Date.now() + 86400000);
  const nextRule = getNextDayCameCompactSummary();
  const evalNext = vehicles.map(v => evaluateVehicleCirculation(v, contingency, nextDate, false));
  const blockedNext = evalNext.filter(v => v.dayRestricted);
  const anySaturdayRestricted = evalNext.some(v => v.hasSaturdayRestriction);

  const cardOpts = nextRule.tintHex
    ? { tintHex: nextRule.tintHex, tintAlpha: 0.08, borderAlpha: 0.28 }
    : {};
  const tCard = createStyledCard(parentStack, theme, [padV, 10, padV, 10], 11, cardOpts);

  const hRow = tCard.addStack();
  hRow.centerAlignContent();
  const hTitle = hRow.addText("PRÓXIMA JORNADA");
  hTitle.textColor = new Color(theme.textMuted);
  hTitle.font = Font.boldSystemFont(TYPE_SCALE.sectionHeader);
  hRow.addSpacer();
  const hEng = hRow.addText(nextRule.short);
  hEng.textColor = new Color(nextRule.tintHex || theme.primary);
  hEng.font = Font.boldSystemFont(TYPE_SCALE.sectionHeader);

  tCard.addSpacer(4);

  const mainRow = tCard.addStack();
  mainRow.centerAlignContent();
  const statusText = blockedNext.length === 0
    ? `${vehicles.length === 1 ? "Tu vehículo circula" : `Tus ${vehicles.length} vehículos circulan`} sin restricción`
    : `Descansan (5–22h): ${blockedNext.map(b => `${b.apodo} (${b.endingLabel})`).join(", ")}`;
  const mainLine = mainRow.addText(statusText);
  mainLine.textColor = new Color(blockedNext.length === 0 ? theme.success : theme.warning);
  mainLine.font = Font.semiboldSystemFont(TYPE_SCALE.bentoTitle);
  mainLine.lineLimit = 1;
  mainLine.minimumScaleFactor = 0.78;
  mainRow.addSpacer();

  if (includeTomorrowWeather || anySaturdayRestricted) {
    tCard.addSpacer(3.5);
    const wTexts = buildWeatherSummaries(wInfo);
    const subRow = tCard.addStack();
    subRow.centerAlignContent();

    if (includeTomorrowWeather && wInfo && wInfo.tomorrow) {
      addInlineSymbol(subRow, wInfo.tomorrow.sf || "cloud.sun.fill", 9.5, wInfo.tomorrow.sfColor || "#FBBF24", "medium");
      subRow.addSpacer(4);
      const wNextTxt = subRow.addText(wTexts.nextDayLine);
      wNextTxt.textColor = new Color(theme.textSub);
      wNextTxt.font = getTabularFont(TYPE_SCALE.bentoSub, "medium");
      wNextTxt.lineLimit = 1;
      wNextTxt.minimumScaleFactor = 0.75;
    } else {
      const ruleSubTxt = subRow.addText("Revisa regla sabatina y contingencia CAMe");
      ruleSubTxt.textColor = new Color(theme.textSub);
      ruleSubTxt.font = Font.systemFont(TYPE_SCALE.bentoSub);
    }

    subRow.addSpacer();

    if (anySaturdayRestricted) {
      const daysUntilSat = (6 - new Date().getDay() + 7) % 7 || 7;
      const nextSatDate = new Date(Date.now() + daysUntilSat * 86400000);
      const nextSatRule = getCameRuleForDate(nextSatDate);
      const satBadge = subRow.addText(nextSatRule.short);
      satBadge.textColor = new Color(theme.textMuted);
      satBadge.font = Font.semiboldSystemFont(TYPE_SCALE.sectionHeader);
      satBadge.lineLimit = 1;
    }
  }

  return tCard;
}

/**
 * Módulo de clima unificado para Extra Large (elimina repetición de bloques)
 */
function renderUnifiedWeatherHubCard(parentStack, theme, wInfo, showExtendedDays = true, padV = 9) {
  const slots = (wInfo && Array.isArray(wInfo.hourlySlots) && wInfo.hourlySlots.length > 0)
    ? wInfo.hourlySlots
    : [
        { hour: "09h", sf: "cloud.sun.fill", sfColor: "#FBBF24", temp: 14, rain: 0 },
        { hour: "15h", sf: "sun.max.fill", sfColor: "#FBBF24", temp: 21, rain: 5 },
        { hour: "18h", sf: "cloud.sun.fill", sfColor: "#FBBF24", temp: 18, rain: 10 },
        { hour: "21h", sf: "moon.stars.fill", sfColor: "#A5B4FC", temp: 13, rain: 0 }
      ];

  const hCard = createStyledCard(parentStack, theme, [padV, 11, padV, 11], 11);
  const head = hCard.addStack();
  head.centerAlignContent();
  const hLbl = head.addText("PRONÓSTICO POR HORAS · CDMX");
  hLbl.textColor = new Color(theme.textMuted);
  hLbl.font = Font.boldSystemFont(TYPE_SCALE.sectionHeader);
  head.addSpacer();
  const hSub = head.addText("Temperatura y prob. de lluvia");
  hSub.textColor = new Color(theme.textSub);
  hSub.font = Font.systemFont(TYPE_SCALE.sectionHeader);

  hCard.addSpacer(6.5);

  const colsRow = hCard.addStack();
  colsRow.centerAlignContent();

  for (let i = 0; i < slots.length; i++) {
    const sl = slots[i];
    const col = colsRow.addStack();
    col.layoutVertically();
    col.centerAlignContent();

    const tRow = col.addStack();
    tRow.addSpacer();
    const hrTxt = tRow.addText(sl.hour);
    hrTxt.textColor = new Color(theme.textMuted);
    hrTxt.font = getTabularFont(TYPE_SCALE.bentoSub, "bold");
    tRow.addSpacer();

    col.addSpacer(3);

    const mRow = col.addStack();
    mRow.centerAlignContent();
    mRow.addSpacer();
    addInlineSymbol(mRow, sl.sf || "cloud.sun.fill", 11, sl.sfColor || "#FBBF24", "semibold");
    mRow.addSpacer(4);
    const valTxt = mRow.addText(`${sl.temp}°`);
    valTxt.textColor = new Color(theme.textMain);
    valTxt.font = getTabularFont(11.5, "bold");
    mRow.addSpacer();

    col.addSpacer(3);

    const rRow = col.addStack();
    rRow.centerAlignContent();
    rRow.addSpacer();
    addInlineSymbol(rRow, "drop.fill", 7.5, sl.rain >= 30 ? theme.primary : theme.textSub, "medium");
    rRow.addSpacer(2.5);
    const rTxt = rRow.addText(`${sl.rain}%`);
    rTxt.textColor = new Color(sl.rain >= 30 ? theme.primary : theme.textSub);
    rTxt.font = getTabularFont(TYPE_SCALE.sectionHeader, "medium");
    rRow.addSpacer();

    if (i < slots.length - 1) colsRow.addSpacer();
  }

  if (showExtendedDays) {
    hCard.addSpacer(7.5);
    const divWrap = hCard.addStack();
    const divImg = divWrap.addImage(drawHorizontalHairline(theme.border, theme.borderAlpha * 1.3));
    divImg.resizable = true;
    hCard.addSpacer(7);

    const days = (wInfo && Array.isArray(wInfo.extendedDays) && wInfo.extendedDays.length > 0)
      ? wInfo.extendedDays
      : [
          { dayName: "Mañana", sf: "cloud.sun.fill", sfColor: "#FBBF24", conditionText: "Despejado", tempMax: 20, tempMin: 7, rainProb: 5 },
          { dayName: "Pasado", sf: "cloud.fill", sfColor: "#94A3B8", conditionText: "Nublado", tempMax: 21, tempMin: 8, rainProb: 10 },
          { dayName: "+3 días", sf: "sun.max.fill", sfColor: "#FBBF24", conditionText: "Soleado", tempMax: 22, tempMin: 8, rainProb: 0 }
        ];

    const extRow = hCard.addStack();
    extRow.centerAlignContent();

    for (let i = 0; i < days.length; i++) {
      const dy = days[i];
      const dCol = extRow.addStack();
      dCol.layoutVertically();

      const r1 = dCol.addStack();
      r1.centerAlignContent();
      const dName = r1.addText(dy.dayName);
      dName.textColor = new Color(theme.textMain);
      dName.font = Font.boldSystemFont(TYPE_SCALE.bentoSub);
      r1.addSpacer(4);
      addInlineSymbol(r1, dy.sf || "cloud.sun.fill", 9.5, dy.sfColor || "#FBBF24", "semibold");
      r1.addSpacer(3.5);
      const dCond = r1.addText(dy.conditionText);
      dCond.textColor = new Color(theme.textSub);
      dCond.font = Font.mediumSystemFont(TYPE_SCALE.bentoSub);
      dCond.lineLimit = 1;
      dCond.minimumScaleFactor = 0.75;
      r1.addSpacer();

      dCol.addSpacer(2.5);

      const r2 = dCol.addStack();
      r2.centerAlignContent();
      const minPart = dy.tempMin !== null ? `/${dy.tempMin}°` : "";
      const dSub = r2.addText(`${dy.tempMax}°${minPart} · Lluvia ${dy.rainProb}%`);
      dSub.textColor = new Color(theme.textMuted);
      dSub.font = getTabularFont(TYPE_SCALE.sectionHeader, "regular");
      dSub.lineLimit = 1;
      dSub.minimumScaleFactor = 0.75;
      r2.addSpacer();

      if (i < days.length - 1) extRow.addSpacer(8);
    }
  }

  return hCard;
}

function formatTime(isoStr) {
  if (!isoStr) return "--:--";
  const d = new Date(isoStr);
  if (isNaN(d.getTime())) return "--:--";
  return d.toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit", hour12: true });
}

function formatVehicleCountLabel(count) {
  return count === 1 ? "1 vehículo" : `${count} vehículos`;
}

function formatTodayLabel() {
  const d = new Date();
  const dias = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
  const meses = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
  return `${dias[d.getDay()]} ${d.getDate()} ${meses[d.getMonth()]}`;
}

function renderUnifiedFooter(parentStack, theme, leftText, contingency) {
  const footer = parentStack.addStack();
  footer.centerAlignContent();
  const fLeft = footer.addText(leftText);
  fLeft.textColor = new Color(theme.textMuted);
  fLeft.font = getTabularFont(TYPE_SCALE.footer, "regular");
  fLeft.lineLimit = 1;
  fLeft.minimumScaleFactor = 0.78;

  footer.addSpacer();

  const isStale = minutesSince(contingency.checkedAt) > 120;
  const syncColor = isStale ? theme.warning : theme.primary;
  addInlineSymbol(footer, "arrow.clockwise", 8, syncColor, "semibold");
  footer.addSpacer(3);
  const fRight = footer.addText(formatTime(contingency.checkedAt));
  fRight.textColor = new Color(syncColor);
  fRight.font = getTabularFont(TYPE_SCALE.footer, "semibold");
  fRight.lineLimit = 1;
  return footer;
}

function buildWidget(vehicles, contingency, settings, weather, options = {}) {
  const vCfg = resolveVisualConfig(settings);
  const theme = vCfg.theme;
  const widget = new ListWidget();
  const wInfo = weather || readWeatherCache();
  const wTexts = buildWeatherSummaries(wInfo);

  // Soporte nativo para tintado de iOS 18+
  widget.tintColor = new Color(theme.primary);

  const encodedName = encodeURIComponent(Script.name());
  const paramSuffix = args.widgetParameter ? `&widgetParam=${encodeURIComponent(args.widgetParameter)}` : "";
  widget.url = `scriptable:///run?scriptName=${encodedName}&refresh=1${paramSuffix}`;

  const refreshMs = options.immediateRefresh ? 1000 : APP_CONFIG.refreshIntervalMinutes * 60000;
  widget.refreshAfterDate = new Date(Date.now() + refreshMs);

  let list = Array.isArray(vehicles) ? vehicles : [];
  if (vCfg.vehicleFilter && list.length > 0) {
    const filtered = list.filter(v =>
      (v.apodo || "").toLowerCase() === vCfg.vehicleFilter ||
      (v.placa || "").toLowerCase().includes(vCfg.vehicleFilter)
    );
    if (filtered.length > 0) list = filtered;
  }

  // Evaluamos, conservamos su índice real para Deep Link y aplicamos Smart Sort
  const allVehicles = Array.isArray(vehicles) ? vehicles : [];
  const evaluatedRaw = list.map(v => {
    const realIdx = allVehicles.findIndex(orig => (orig.id && orig.id === v.id) || orig.placa === v.placa);
    return { ...evaluateVehicleCirculation(v, contingency), _realIdx: realIdx };
  });
  const evaluated = sortVehiclesByPriority(evaluatedRaw);
  const count = evaluated.length;

  const family = config.widgetFamily || "medium";
  const isSmall = family === "small";
  const isMedium = family === "medium";
  const isLarge = family === "large";
  const isInline = family === "accessoryInline";
  const isRectangular = family === "accessoryRectangular";
  const isCircular = family === "accessoryCircular";

  if (isCircular) {
    widget.setPadding(2, 2, 2, 2);
    const title = widget.addText(contingency.active ? "FASE I" : "CDMX");
    title.font = Font.boldSystemFont(10);
    title.centerAlignText();
    if (count > 0) {
      const first = evaluated[0];
      const sub = widget.addText(`${first.apodo}\n${first.endingLabel}`);
      sub.font = Font.semiboldSystemFont(9);
      sub.centerAlignText();
    }
    return widget;
  }

  if (isInline) {
    if (count === 0) {
      widget.addText("CDMX · Registra tus autos");
    } else {
      const v = evaluated[0];
      const tempTag = wInfo && wInfo.tempC !== null ? ` · ${wInfo.tempC}°C` : "";
      const contTag = contingency.active ? (contingency.phase || "FASE I") : "Sin contingencia";
      widget.addText(`${v.apodo} (${v.estadoMeta.shortName} ${v.endingLabel}) · ${v.pillStatusText} · ${contTag}${tempTag}`);
    }
    return widget;
  }

  if (isRectangular) {
    widget.setPadding(3, 5, 3, 5);
    const wTag = wTexts.tempText ? ` · ${wTexts.tempText}` : "";
    const top = widget.addText((contingency.active ? (contingency.phase || "FASE I") : "CDMX") + wTag);
    top.font = Font.boldSystemFont(10);
    if (count > 0) {
      const v = evaluated[0];
      const l1 = widget.addText(`${v.apodo} (${v.estadoMeta.shortName} ${v.endingLabel}) · ${v.pillStatusText}`);
      l1.font = Font.systemFont(9.5);
      const l2 = widget.addText(`Verif: ${v.verification.compactLabel}`);
      l2.font = Font.semiboldSystemFont(9.5);
    } else {
      widget.addText("Toca para agregar autos");
    }
    return widget;
  }

  widget.setPadding(0, 0, 0, 0);
  applyGradientBackground(widget, theme);

  if (count === 0) {
    renderMacWindowHeader(widget, theme, {
      windowTitle: "Movilidad CDMX",
      contingency,
      compact: isSmall
    });
    const content = widget.addStack();
    content.layoutVertically();
    content.setPadding(14, 14, 14, 14);
    const t = content.addText(APP_CONFIG.appName);
    t.textColor = new Color(theme.primary);
    t.font = Font.boldSystemFont(13);
    content.addSpacer(6);
    const sub = content.addText("Sin vehículos registrados. Toca la ventana para dar de alta tus autos.");
    sub.textColor = new Color(theme.textSub);
    sub.font = Font.systemFont(11.5);
    return widget;
  }

  // ======================================================
  // 1. WIDGET PEQUEÑO (SMALL · 2x2)
  // ======================================================
  if (isSmall) {
    renderMacWindowHeader(widget, theme, {
      windowTitle: wTexts.compact || "CDMX",
      wTexts,
      contingency,
      compact: true
    });

    const content = widget.addStack();
    content.layoutVertically();
    content.setPadding(6, 8, 6, 8);

    if (count === 1) {
      renderAppleStackedVehicleCard(content, evaluated[0], theme, {
        padV: 10,
        padH: 9,
        radius: 11,
        titleSize: TYPE_SCALE.cardTitle,
        subSize: TYPE_SCALE.cardSub,
        verifSize: TYPE_SCALE.cardVerif,
        showRuleLine: false,
        compact: true,
        lineGap: 6.5,
        accentHeight: 56
      });
    } else {
      const maxSmall = Math.min(2, count);
      for (let i = 0; i < maxSmall; i++) {
        renderAppleStackedVehicleCard(content, evaluated[i], theme, {
          padV: 5,
          padH: 8,
          radius: 9.5,
          titleSize: TYPE_SCALE.cardTitleCompact,
          subSize: TYPE_SCALE.cardSubCompact,
          verifSize: TYPE_SCALE.cardVerifCompact,
          showRuleLine: false,
          compact: true,
          lineGap: 2.5,
          accentHeight: 38
        });
        if (i < maxSmall - 1) content.addSpacer(4.5);
      }
    }

    content.addSpacer();
    renderUnifiedFooter(content, theme, count > 2 ? `+${count - 2} más` : formatTodayLabel(), contingency);
    return widget;
  }

  // ======================================================
  // 2. WIDGET MEDIANO (MEDIUM · 2x4)
  // ======================================================
  if (isMedium) {
    renderMacWindowHeader(widget, theme, {
      windowTitle: "Movilidad CDMX",
      wTexts,
      showWeatherInHeader: true,
      contingency,
      compact: false
    });

    const content = widget.addStack();
    content.layoutVertically();
    content.setPadding(6, 11, 6, 11);

    if (contingency.active) {
      const affectedCars = evaluated.filter(v => v.affectedByContingency);
      const aBanner = content.addStack();
      aBanner.centerAlignContent();
      aBanner.backgroundColor = new Color(theme.danger, 0.18);
      aBanner.borderColor = new Color(theme.danger, 0.45);
      aBanner.borderWidth = 0.75;
      aBanner.cornerRadius = 7;
      aBanner.setPadding(2.5, 8, 2.5, 8);
      addInlineSymbol(aBanner, "exclamationmark.triangle.fill", 8.5, theme.danger, "bold");
      aBanner.addSpacer(4);
      const msg = affectedCars.length > 0
        ? `Afectados (5–22h): ${affectedCars.map(a => `${a.apodo} (${a.endingLabel})`).join(", ")}`
        : "Contingencia activa · Tus autos registrados circulan hoy.";
      const aTxt = aBanner.addText(msg);
      aTxt.textColor = new Color(theme.textMain);
      aTxt.font = Font.boldSystemFont(8);
      aTxt.lineLimit = 1;
      aTxt.minimumScaleFactor = 0.8;
      content.addSpacer(4.5);
    }

    const maxM = Math.min(2, count);

    if (count === 1) {
      const item = evaluated[0];
      const bentoRow = content.addStack();
      bentoRow.centerAlignContent();

      renderAppleStackedVehicleCard(bentoRow, item, theme, {
        padV: 9,
        padH: 10,
        radius: 11,
        titleSize: TYPE_SCALE.cardTitle,
        subSize: TYPE_SCALE.cardSub,
        verifSize: TYPE_SCALE.cardVerif,
        showRuleLine: true,
        compact: false,
        lineGap: 4.5,
        accentHeight: 64,
        cardUrl: item.id ? `scriptable:///run?scriptName=${encodedName}&editId=${encodeURIComponent(item.id)}` : null
      });

      bentoRow.addSpacer(7);

      const cameSum = getTodayCameCompactSummary();
      const rightCardOpts = cameSum.tintHex
        ? { tintHex: cameSum.tintHex, tintAlpha: 0.13, borderAlpha: 0.40 }
        : {};
      const rightCard = createStyledCard(bentoRow, theme, [8.5, 9, 8.5, 9], 11, rightCardOpts);
      const rtTitle = rightCard.addText("REGLA CAME HOY");
      rtTitle.textColor = new Color(cameSum.tintHex || theme.textMuted);
      rtTitle.font = Font.boldSystemFont(7.5);

      rightCard.addSpacer(4.5);

      const rtRule = rightCard.addText(cameSum.title);
      rtRule.textColor = new Color(theme.textMain);
      rtRule.font = Font.boldSystemFont(9.5);
      rtRule.lineLimit = 1;
      rtRule.minimumScaleFactor = 0.75;

      rightCard.addSpacer(3.5);

      const rtSub = rightCard.addText(cameSum.sub);
      rtSub.textColor = new Color(theme.textSub);
      rtSub.font = Font.systemFont(8.5);
      rtSub.lineLimit = 1;
      rtSub.minimumScaleFactor = 0.75;

      rightCard.addSpacer(4.5);

      const weatherSimple = (wInfo && wInfo.tempC !== null)
        ? `${wInfo.conditionText} · Lluvia ${wInfo.rainProb ?? 0}%`
        : `Bimestre: ${item.schedule.periodoTxt}`;
      const rtSem = rightCard.addText(weatherSimple);
      rtSem.textColor = new Color(theme.primary);
      rtSem.font = Font.semiboldSystemFont(8);
      rtSem.lineLimit = 1;
      rtSem.minimumScaleFactor = 0.75;
    } else {
      const cardPadV = contingency.active ? 5 : 6;
      for (let i = 0; i < maxM; i++) {
        renderAppleStackedVehicleCard(content, evaluated[i], theme, {
          padV: cardPadV,
          padH: 10,
          radius: 10,
          titleSize: TYPE_SCALE.cardTitle,
          subSize: TYPE_SCALE.cardSub,
          verifSize: TYPE_SCALE.cardVerif,
          showRuleLine: false,
          compact: false,
          lineGap: 3,
          accentHeight: 44,
          cardUrl: evaluated[i].id ? `scriptable:///run?scriptName=${encodedName}&editId=${encodeURIComponent(evaluated[i].id)}` : null
        });
        if (i < maxM - 1) content.addSpacer(contingency.active ? 4 : 5);
      }
    }

    content.addSpacer();

    const extraM = count - maxM;
    const fLeftText = extraM > 0
      ? `+${extraM} vehículo(s) más · Toca para ver todos`
      : `${formatTodayLabel()} · ${formatVehicleCountLabel(count)}`;
    renderUnifiedFooter(content, theme, fLeftText, contingency);

    return widget;
  }

  // ======================================================
  // 3. WIDGET GRANDE (LARGE · 4x4)
  // ======================================================
  if (isLarge) {
    renderMacWindowHeader(widget, theme, {
      windowTitle: "CDMX · Movilidad y Verificación",
      wTexts,
      showWeatherInHeader: count >= 4,
      contingency,
      compact: false
    });

    const content = widget.addStack();
    content.layoutVertically();
    content.setPadding(8, 12, 7, 12);

    if (contingency.active) {
      const affectedCars = evaluated.filter(v => v.affectedByContingency);
      const alertCard = content.addStack();
      alertCard.centerAlignContent();
      alertCard.backgroundColor = new Color(theme.danger, 0.18);
      alertCard.borderColor = new Color(theme.danger, 0.45);
      alertCard.borderWidth = 0.75;
      alertCard.cornerRadius = 8.5;
      alertCard.setPadding(5, 10, 5, 10);
      addInlineSymbol(alertCard, "exclamationmark.triangle.fill", 9.5, theme.danger, "bold");
      alertCard.addSpacer(5);

      const msg = affectedCars.length > 0
        ? `Afectados (5–22h): ${affectedCars.map(a => `${a.apodo} (${a.endingLabel})`).join(", ")}`
        : "Contingencia activa · Tus autos registrados circulan hoy.";
      const aTxt = alertCard.addText(msg);
      aTxt.textColor = new Color(theme.textMain);
      aTxt.font = Font.boldSystemFont(9);
      aTxt.lineLimit = 1;
      aTxt.minimumScaleFactor = 0.78;
      content.addSpacer(6);
    }

    const maxLarge = Math.min(4, count);
    const visibleCars = evaluated.slice(0, maxLarge);
    const hasMoreThanFour = count > 4;

    const cardPadVL = visibleCars.length === 1 ? 11 : visibleCars.length === 2 ? 9 : visibleCars.length === 3 ? 7.5 : 6;
    const lineGapL = visibleCars.length === 1 ? 5.5 : visibleCars.length === 2 ? 4 : 3;
    const showRuleL = visibleCars.length <= 2;
    const accentHL = visibleCars.length <= 2 ? 66 : 42;

    for (let i = 0; i < visibleCars.length; i++) {
      renderAppleStackedVehicleCard(content, visibleCars[i], theme, {
        padV: cardPadVL,
        padH: 11,
        radius: 11,
        titleSize: visibleCars.length <= 3 ? TYPE_SCALE.cardTitle : 12.5,
        subSize: visibleCars.length <= 3 ? TYPE_SCALE.cardSub : 9.5,
        verifSize: visibleCars.length <= 3 ? TYPE_SCALE.cardVerif : 9.5,
        showRuleLine: showRuleL,
        compact: false,
        lineGap: lineGapL,
        accentHeight: accentHL,
        cardUrl: visibleCars[i].id ? `scriptable:///run?scriptName=${encodedName}&editId=${encodeURIComponent(visibleCars[i].id)}` : null
      });

      if (i < visibleCars.length - 1) {
        content.addSpacer(6);
      }
    }

    if (visibleCars.length === 1) {
      const v0 = visibleCars[0];
      content.addSpacer(6);
      const semCard = createStyledCard(content, theme, [8, 10, 8, 10], 11);
      const sHead = semCard.addStack();
      sHead.centerAlignContent();
      const sLbl = sHead.addText("CALENDARIO ANUAL DE VERIFICACIÓN");
      sLbl.textColor = new Color(theme.textMuted);
      sLbl.font = Font.boldSystemFont(7.5);
      sHead.addSpacer();
      const sEng = sHead.addText(`Engomado ${v0.schedule.engomado}`);
      sEng.textColor = new Color(v0.schedule.hex);
      sEng.font = Font.boldSystemFont(8);

      semCard.addSpacer(4);
      const sRow = semCard.addStack();
      sRow.centerAlignContent();
      const sMain = sRow.addText(`1er Semestre: ${v0.schedule.b1Txt}   ·   2º Semestre: ${v0.schedule.b2Txt}`);
      sMain.textColor = new Color(theme.textMain);
      sMain.font = Font.semiboldSystemFont(9.5);
      sMain.lineLimit = 1;
      sMain.minimumScaleFactor = 0.75;
      sRow.addSpacer();
    }

    if (visibleCars.length <= 2) {
      content.addSpacer(6);
      renderNextJourneyCard(content, theme, list, contingency, wInfo, 8.5, true);
    }

    if (visibleCars.length <= 3) {
      content.addSpacer(6);
      renderLargeBentoFooterGrid(content, theme, wInfo, contingency, false, 8.5);
    } else if (visibleCars.length === 4 && !hasMoreThanFour) {
      content.addSpacer(6);
      const cameToday = getTodayCameCompactSummary();
      const stripOpts = cameToday.tintHex
        ? { tintHex: cameToday.tintHex, tintAlpha: 0.13, borderAlpha: 0.40 }
        : {};
      const ruleStrip = createStyledCard(content, theme, [6, 10, 6, 10], 9.5, stripOpts);
      const sRow = ruleStrip.addStack();
      sRow.centerAlignContent();
      const sTxt = sRow.addText(`${cameToday.title} · ${cameToday.sub}`);
      sTxt.textColor = new Color(theme.textMain);
      sTxt.font = Font.semiboldSystemFont(8.5);
      sTxt.lineLimit = 1;
      sTxt.minimumScaleFactor = 0.75;
      sRow.addSpacer();
    } else if (hasMoreThanFour) {
      content.addSpacer(6);
      const extraCars = evaluated.slice(4);
      const extraCard = createStyledCard(content, theme, [6, 10, 6, 10], 9.5);
      const eRow = extraCard.addStack();
      eRow.centerAlignContent();
      const extraListStr = extraCars.map(c => `${c.apodo} (${c.endingLabel}: ${c.circulatesTodayFinal ? "OK" : "NO"})`).join(" · ");
      const eTxt = eRow.addText(`+${extraCars.length} más: ${extraListStr}`);
      eTxt.textColor = new Color(theme.textMain);
      eTxt.font = Font.semiboldSystemFont(8.5);
      eTxt.lineLimit = 1;
      eTxt.minimumScaleFactor = 0.75;
      eRow.addSpacer();
    }

    content.addSpacer();

    const lfLeftText = `${formatTodayLabel()} · ${formatVehicleCountLabel(count)}`;
    renderUnifiedFooter(content, theme, lfLeftText, contingency);

    return widget;
  }

  // ======================================================
  // 4. WIDGET EXTRA GRANDE (EXTRA LARGE · PANTALLA COMPLETA · HASTA 6 AUTOS + CLIMA UNIFICADO)
  // ======================================================
  renderMacWindowHeader(widget, theme, {
    windowTitle: "CDMX · Centro de Movilidad, Verificación y Clima",
    wTexts,
    showWeatherInHeader: false,
    contingency,
    compact: false
  });

  const xlContent = widget.addStack();
  xlContent.layoutVertically();
  xlContent.setPadding(12, 14, 10, 14);

  if (contingency.active) {
    const affectedCars = evaluated.filter(v => v.affectedByContingency);
    const alertCard = xlContent.addStack();
    alertCard.centerAlignContent();
    alertCard.backgroundColor = new Color(theme.danger, 0.18);
    alertCard.borderColor = new Color(theme.danger, 0.45);
    alertCard.borderWidth = 0.75;
    alertCard.cornerRadius = 9.5;
    alertCard.setPadding(6, 11, 6, 11);
    addInlineSymbol(alertCard, "exclamationmark.triangle.fill", 10, theme.danger, "bold");
    alertCard.addSpacer(6);

    const msg = affectedCars.length > 0
      ? `Contingencia Activa (5–22h) · No circulan: ${affectedCars.map(a => `${a.apodo} (${a.endingLabel})`).join(", ")}`
      : "Contingencia Ambiental Activa · Todos tus vehículos registrados circulan hoy.";
    const aTxt = alertCard.addText(msg);
    aTxt.textColor = new Color(theme.textMain);
    aTxt.font = Font.boldSystemFont(9.5);
    aTxt.lineLimit = 1;
    aTxt.minimumScaleFactor = 0.78;
    xlContent.addSpacer(9);
  }

  const maxXL = Math.min(6, count);
  const visibleXL = evaluated.slice(0, maxXL);
  const hasMoreThanSix = count > 6;

  // Calibración vertical para llenar el contenedor completo sin espacio vacío abajo
  const xlPadV = visibleXL.length <= 2 ? 15 : visibleXL.length <= 4 ? 11.5 : 8.5;
  const xlGap = visibleXL.length <= 2 ? 7 : visibleXL.length <= 4 ? 5 : 4;
  const xlShowRule = visibleXL.length <= 4;
  const xlAccentH = visibleXL.length <= 2 ? 72 : visibleXL.length <= 4 ? 64 : 44;
  const xlBlockGap = visibleXL.length <= 2 ? 10.5 : 8.5;

  for (let i = 0; i < visibleXL.length; i++) {
    renderAppleStackedVehicleCard(xlContent, visibleXL[i], theme, {
      padV: xlPadV,
      padH: 12,
      radius: 11,
      titleSize: visibleXL.length <= 4 ? TYPE_SCALE.cardTitle : 12.5,
      subSize: visibleXL.length <= 4 ? TYPE_SCALE.cardSub : 9.5,
      verifSize: visibleXL.length <= 4 ? TYPE_SCALE.cardVerif : 9.5,
      showRuleLine: xlShowRule,
      compact: false,
      lineGap: xlGap,
      accentHeight: xlAccentH,
      cardUrl: visibleXL[i].id ? `scriptable:///run?scriptName=${encodedName}&editId=${encodeURIComponent(visibleXL[i].id)}` : null
    });

    if (i < visibleXL.length - 1) {
      xlContent.addSpacer(xlBlockGap);
    }
  }

  if (hasMoreThanSix) {
    xlContent.addSpacer(8);
    const extraXL = evaluated.slice(6);
    const extraCardXL = createStyledCard(xlContent, theme, [7, 11, 7, 11], 10);
    const eRowXL = extraCardXL.addStack();
    eRowXL.centerAlignContent();
    const extraStr = extraXL.map(c => `${c.apodo} (${c.endingLabel}: ${c.circulatesTodayFinal ? "OK" : "NO"})`).join(" · ");
    const eTxtXL = eRowXL.addText(`+${extraXL.length} vehículo(s) adicional(es): ${extraStr}`);
    eTxtXL.textColor = new Color(theme.textMain);
    eTxtXL.font = Font.semiboldSystemFont(9);
    eTxtXL.lineLimit = 1;
    eTxtXL.minimumScaleFactor = 0.75;
    eRowXL.addSpacer();
  }

  if (visibleXL.length <= 4) {
    xlContent.addSpacer(xlBlockGap);
    renderNextJourneyCard(xlContent, theme, list, contingency, wInfo, visibleXL.length <= 2 ? 11.5 : 9.5, false);
  }

  if (visibleXL.length <= 4) {
    xlContent.addSpacer(xlBlockGap);
    renderUnifiedWeatherHubCard(xlContent, theme, wInfo, visibleXL.length <= 2, visibleXL.length <= 2 ? 12 : 10);
  }

  xlContent.addSpacer(xlBlockGap);
  renderLargeBentoFooterGrid(xlContent, theme, wInfo, contingency, true, visibleXL.length <= 2 ? 11.5 : 9.5);

  xlContent.addSpacer();

  const xlFooterLeft = `${formatTodayLabel()} · ${formatVehicleCountLabel(count)}`;
  renderUnifiedFooter(xlContent, theme, xlFooterLeft, contingency);

  return widget;
}

// ======================================================
// PANEL DE CONTROL NATIVO APPLE HIG (WKWebView INTERACTIVO)
// ======================================================

function buildAppleHIGAppHTML(initialStateJSON, startInAdd = false, initialEditIdx = -1) {
  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover">
<style>
  :root {
    --bg: #F2F2F7;
    --card: #FFFFFF;
    --card-elevated: #FFFFFF;
    --text: #000000;
    --text-sec: #8E8E93;
    --sep: rgba(60, 60, 67, 0.14);
    --blue: #007AFF;
    --green: #34C759;
    --red: #FF3B30;
    --orange: #FF9500;
    --purple: #AF52DE;
    --indigo: #5856D6;
    --seg-bg: rgba(118, 118, 128, 0.12);
    --seg-thumb: #FFFFFF;
    --input-bg: rgba(118, 118, 128, 0.08);
    --nav-bg: rgba(242, 242, 247, 0.82);
  }
  @media (prefers-color-scheme: dark) {
    :root {
      --bg: #000000;
      --card: #1C1C1E;
      --card-elevated: #2C2C2E;
      --text: #FFFFFF;
      --text-sec: #8E8E93;
      --sep: rgba(84, 84, 88, 0.36);
      --blue: #0A84FF;
      --green: #30D158;
      --red: #FF453A;
      --orange: #FF9F0A;
      --purple: #BF5AF2;
      --indigo: #5E5CE6;
      --seg-bg: rgba(118, 118, 128, 0.24);
      --seg-thumb: #3A3A3C;
      --input-bg: rgba(118, 118, 128, 0.18);
      --nav-bg: rgba(28, 28, 30, 0.82);
    }
  }
  * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", sans-serif; }
  body { margin: 0; padding: 0; background: var(--bg); color: var(--text); overflow-x: hidden; user-select: none; -webkit-user-select: none; }

  .screen {
    position: fixed; inset: 0; background: var(--bg);
    overflow-y: auto; -webkit-overflow-scrolling: touch;
    transition: transform 0.34s cubic-bezier(0.28, 0.84, 0.42, 1), opacity 0.28s ease;
    padding-bottom: calc(34px + env(safe-area-inset-bottom));
  }
  .screen.hidden-right { transform: translateX(100%); pointer-events: none; }
  .screen.hidden-left { transform: translateX(-28%); opacity: 0.5; pointer-events: none; }

  .nav-bar {
    position: sticky; top: 0; z-index: 20;
    background: var(--nav-bg);
    backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px);
    border-bottom: 0.5px solid var(--sep);
    padding: calc(10px + env(safe-area-inset-top)) 16px 10px;
    display: flex; align-items: center; justify-content: space-between;
    min-height: 46px;
  }
  .nav-btn {
    color: var(--blue); font-size: 16px; font-weight: 400;
    background: none; border: none; padding: 4px 0; cursor: pointer;
    display: flex; align-items: center; gap: 4px;
  }
  .nav-btn.bold { font-weight: 600; }
  .nav-title { font-size: 16px; font-weight: 600; letter-spacing: -0.2px; }

  .large-title-wrap { padding: 14px 20px 6px; }
  .large-title { font-size: 28px; font-weight: 700; letter-spacing: -0.6px; margin: 0; }
  .large-subtitle { font-size: 13px; color: var(--text-sec); margin: 3px 0 0; }

  .section-header {
    font-size: 12px; font-weight: 600; color: var(--text-sec);
    text-transform: uppercase; letter-spacing: 0.4px;
    padding: 18px 20px 6px 32px;
  }
  .group-card {
    margin: 0 16px; background: var(--card);
    border-radius: 14px; overflow: hidden;
  }
  .row {
    display: flex; align-items: center; justify-content: space-between;
    padding: 12px 16px; min-height: 48px; position: relative;
    transition: background 0.15s ease;
  }
  .row.tappable:active { background: var(--seg-bg); }
  .row:not(:last-child)::after {
    content: ""; position: absolute; left: 54px; right: 0; bottom: 0;
    height: 0.5px; background: var(--sep);
  }
  .row.no-icon:not(:last-child)::after { left: 16px; }
  .row-left { display: flex; align-items: center; gap: 12px; flex: 1; min-width: 0; }
  .icon-badge {
    width: 28px; height: 28px; border-radius: 7px;
    display: flex; align-items: center; justify-content: center;
    color: #FFFFFF; flex-shrink: 0; font-size: 14px;
  }
  .row-text { display: flex; flex-direction: column; min-width: 0; }
  .row-title { font-size: 16px; font-weight: 400; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .row-sub { font-size: 12px; color: var(--text-sec); margin-top: 1px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .row-right { display: flex; align-items: center; gap: 6px; color: var(--text-sec); font-size: 15px; flex-shrink: 0; }
  .chevron { font-size: 17px; font-weight: 600; opacity: 0.45; }

  .env-banner {
    margin: 10px 16px 0; background: var(--card); border-radius: 16px;
    padding: 13px 16px; display: flex; align-items: center; justify-content: space-between;
  }
  .env-pill {
    padding: 4px 10px; border-radius: 99px; font-size: 11.5px; font-weight: 700;
    display: inline-flex; align-items: center; gap: 5px;
  }

  .vehicles-grid { display: flex; flex-direction: column; gap: 10px; margin: 12px 16px 0; }
  .veh-card {
    background: var(--card); border-radius: 16px; padding: 14px 16px;
    box-shadow: 0 1px 3px rgba(0,0,0,0.04); cursor: pointer;
    transition: transform 0.15s ease;
  }
  .veh-card:active { transform: scale(0.985); }
  .vc-top { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; }
  .vc-left { display: flex; align-items: center; gap: 10px; }
  .engomado-badge {
    width: 34px; height: 34px; border-radius: 10px;
    display: flex; align-items: center; justify-content: center;
    font-weight: 800; font-size: 13px; color: #000;
  }
  .vc-name { font-size: 17px; font-weight: 700; }
  .vc-plate { font-size: 12.5px; color: var(--text-sec); font-family: ui-monospace, Menlo, monospace; font-weight: 600; }
  .circ-badge {
    padding: 4px 9px; border-radius: 7px; font-size: 11px; font-weight: 800;
  }
  .vc-mid { font-size: 13px; color: var(--text-sec); margin-bottom: 8px; }
  .vc-foot {
    display: flex; align-items: center; justify-content: space-between;
    padding-top: 8px; border-top: 0.5px solid var(--sep); font-size: 12px;
  }
  .verif-tag { display: flex; align-items: center; gap: 6px; font-weight: 600; }
  .dot-sm { width: 8px; height: 8px; border-radius: 50%; display: inline-block; }

  .ios-switch {
    position: relative; width: 51px; height: 31px;
    background: var(--seg-bg); border-radius: 99px;
    transition: background 0.25s ease; cursor: pointer; flex-shrink: 0;
  }
  .ios-switch.on { background: var(--green); }
  .ios-switch::after {
    content: ""; position: absolute; top: 2px; left: 2px;
    width: 27px; height: 27px; border-radius: 50%; background: #FFF;
    box-shadow: 0 2px 5px rgba(0,0,0,0.22);
    transition: transform 0.25s cubic-bezier(0.3, 1.3, 0.3, 1);
  }
  .ios-switch.on::after { transform: translateX(20px); }

  .seg-control {
    display: flex; background: var(--seg-bg); border-radius: 9px; padding: 2px;
  }
  .seg-btn {
    flex: 1; border: none; background: transparent; color: var(--text);
    font-size: 12.5px; font-weight: 600; padding: 6px 8px; border-radius: 7px;
    cursor: pointer; transition: all 0.2s ease;
  }
  .seg-btn.active {
    background: var(--seg-thumb);
    box-shadow: 0 1px 3px rgba(0,0,0,0.14);
  }

  .preview-stage {
    margin: 12px 16px; border-radius: 22px; padding: 18px 14px;
    background: radial-gradient(circle at 20% 20%, #2563EB 0%, #1E3A8A 48%, #0F172A 100%);
    box-shadow: 0 10px 25px rgba(0,0,0,0.18);
  }
  .theme-grid {
    display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px;
    margin: 12px 16px;
  }
  .theme-tile {
    background: var(--card); border-radius: 14px; padding: 12px;
    border: 2px solid transparent; cursor: pointer;
    transition: transform 0.15s ease, border-color 0.2s ease;
  }
  .theme-tile:active { transform: scale(0.97); }
  .theme-tile.selected { border-color: var(--blue); }
  .tt-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; }
  .tt-swatch {
    width: 32px; height: 32px; border-radius: 9px;
    border: 1px solid rgba(128,128,128,0.25);
    display: flex; align-items: center; justify-content: center;
  }
  .tt-check {
    width: 20px; height: 20px; border-radius: 50%; background: var(--blue);
    color: #FFF; font-size: 12px; font-weight: 700;
    display: flex; align-items: center; justify-content: center;
    opacity: 0; transition: opacity 0.2s ease;
  }
  .theme-tile.selected .tt-check { opacity: 1; }
  .tt-name { font-size: 13.5px; font-weight: 600; }

  .form-group { padding: 11px 16px; display: flex; flex-direction: column; gap: 6px; }
  .form-label { font-size: 12px; font-weight: 600; color: var(--text-sec); }
  .ios-input, .ios-select {
    width: 100%; background: var(--input-bg); border: 1px solid transparent;
    border-radius: 10px; padding: 11px 12px; font-size: 16px; color: var(--text);
    outline: none; -webkit-appearance: none; appearance: none;
  }
  .ios-input:focus, .ios-select:focus { border-color: var(--blue); }
  #f-placa { text-transform: uppercase; font-weight: 700; letter-spacing: 1px; }

  .primary-action-btn {
    margin: 18px 16px 0; width: calc(100% - 32px);
    background: var(--blue); color: #FFFFFF; border: none;
    border-radius: 13px; padding: 14px; font-size: 16px; font-weight: 600;
    cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 8px;
  }
  .primary-action-btn:active { opacity: 0.78; }
  .danger-action-btn {
    margin: 12px 16px 0; width: calc(100% - 32px);
    background: rgba(255, 59, 48, 0.14); color: var(--red); border: 1px solid rgba(255, 59, 48, 0.35);
    border-radius: 13px; padding: 13px; font-size: 15px; font-weight: 600;
    cursor: pointer;
  }

  @keyframes spin { to { transform: rotate(360deg); } }
  .spinner {
    width: 15px; height: 15px; border: 2px solid currentColor;
    border-top-color: transparent; border-radius: 50%;
    animation: spin 0.75s linear infinite; display: inline-block;
  }

  .toast {
    position: fixed; top: calc(14px + env(safe-area-inset-top)); left: 50%;
    transform: translate(-50%, -140%); z-index: 100;
    background: var(--card-elevated); color: var(--text);
    padding: 10px 18px; border-radius: 99px;
    box-shadow: 0 8px 24px rgba(0,0,0,0.24);
    border: 0.5px solid var(--sep);
    font-size: 13.5px; font-weight: 600;
    transition: transform 0.32s cubic-bezier(0.28, 0.84, 0.42, 1);
    white-space: nowrap;
  }
  .toast.show { transform: translate(-50%, 0); }

  .code-pill {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    background: var(--seg-bg); padding: 3px 8px; border-radius: 6px;
    font-size: 12.5px; color: var(--blue); font-weight: 600;
    user-select: text; -webkit-user-select: text;
    word-break: break-all;
  }
</style>
</head>
<body>

<div id="toast" class="toast">Listo</div>

<!-- ==================== PANTALLA 1: MENÚ PRINCIPAL ==================== -->
<div id="screen-main" class="screen">
  <div class="nav-bar">
    <span style="width:60px"></span>
    <span class="nav-title">Movilidad CDMX</span>
    <button class="nav-btn bold" onclick="closeApp()">Listo</button>
  </div>

  <div class="large-title-wrap">
    <h1 class="large-title">Monitor Vehicular</h1>
    <p class="large-subtitle">CDMX & CAMe · Hoy No Circula y Verificación</p>
  </div>

  <div class="env-banner">
    <div>
      <div id="env-contingency-pill" class="env-pill">Sin contingencia</div>
      <div id="env-weather-txt" style="font-size:12.5px; color:var(--text-sec); margin-top:5px;">Cargando clima...</div>
    </div>
    <button id="sync-env-btn" class="nav-btn bold" style="font-size:14px;" onclick="triggerSync()">↻ Actualizar</button>
  </div>

  <div class="section-header">Mis Vehículos</div>
  <div id="vehicles-container" class="vehicles-grid"></div>

  <div class="group-card" style="margin-top:12px;">
    <div class="row tappable" onclick="openVehicleForm(-1)">
      <div class="row-left">
        <div class="icon-badge" style="background: var(--green); font-weight:700;">+</div>
        <div class="row-text">
          <span class="row-title" style="color: var(--green); font-weight: 600;">Agregar nuevo vehículo</span>
          <span class="row-sub">Registrar apodo, placa, estado y holograma</span>
        </div>
      </div>
    </div>
  </div>

  <div class="section-header">Apariencia y Notificaciones</div>
  <div class="group-card">
    <div class="row tappable" onclick="navigateTo('screen-themes')">
      <div class="row-left">
        <div class="icon-badge" style="background: var(--purple);">🎨</div>
        <div class="row-text">
          <span class="row-title">Tema visual</span>
          <span class="row-sub">Ventana macOS con vista previa en vivo</span>
        </div>
      </div>
      <div class="row-right">
        <span id="current-theme-label">macOS Sequoia Dark</span>
        <span class="chevron">›</span>
      </div>
    </div>

    <div class="row tappable" onclick="navigateTo('screen-preview')">
      <div class="row-left">
        <div class="icon-badge" style="background: var(--indigo);"></div>
        <div class="row-text">
          <span class="row-title">Vista previa por tamaño</span>
          <span class="row-sub">Small, Medium, Large, XL y Lock Screen</span>
        </div>
      </div>
      <div class="row-right">
        <span>Abrir</span>
        <span class="chevron">›</span>
      </div>
    </div>

    <div class="row">
      <div class="row-left">
        <div class="icon-badge" style="background: var(--orange);">🌤️</div>
        <div class="row-text">
          <span class="row-title">Clima CDMX en widgets</span>
          <span class="row-sub">Pronóstico actual, por horas y próximos días</span>
        </div>
      </div>
      <div id="weather-switch" class="ios-switch on" onclick="toggleSetting('showWeather')"></div>
    </div>

    <div class="row">
      <div class="row-left">
        <div class="icon-badge" style="background: var(--red);">🔔</div>
        <div class="row-text">
          <span class="row-title">Alertas inteligentes</span>
          <span class="row-sub">Contingencia ambiental y cierre de verificación</span>
        </div>
      </div>
      <div id="notif-switch" class="ios-switch on" onclick="toggleSetting('notificationsEnabled')"></div>
    </div>

    <div class="row tappable" onclick="navigateTo('screen-help')">
      <div class="row-left">
        <div class="icon-badge" style="background: #8E8E93;">?</div>
        <div class="row-text">
          <span class="row-title">Guía de configuración en iOS</span>
          <span class="row-sub">Toque rápido y filtro por auto individual</span>
        </div>
      </div>
      <div class="row-right">
        <span class="chevron">›</span>
      </div>
    </div>
  </div>
</div>

<!-- ==================== PANTALLA 2: EDITOR DE VEHÍCULO ==================== -->
<div id="screen-editor" class="screen hidden-right">
  <div class="nav-bar">
    <button id="ed-cancel-btn" class="nav-btn" onclick="goBack()">Cancelar</button>
    <span id="ed-nav-title" class="nav-title">Nuevo Vehículo</span>
    <button class="nav-btn bold" onclick="saveVehicleForm()">Guardar</button>
  </div>

  <div class="section-header">Datos del Automóvil</div>
  <div class="group-card">
    <div class="form-group">
      <label class="form-label">1. Apodo identificador</label>
      <input id="f-apodo" class="ios-input" type="text" placeholder="Ej. Camioneta, Sedán, Cisne">
    </div>
    <div class="form-group" style="border-top: 0.5px solid var(--sep);">
      <label class="form-label">2. Placa completa</label>
      <input id="f-placa" class="ios-input" type="text" placeholder="Ej. PYV433D" autocapitalize="characters">
    </div>
    <div class="form-group" style="border-top: 0.5px solid var(--sep);">
      <label class="form-label">3. Motorización</label>
      <select id="f-tipo" class="ios-select" onchange="onTipoChanged()">
        <option value="Gasolina / Diésel">Gasolina / Diésel</option>
        <option value="Híbrido (HEV / PHEV)">Híbrido (HEV / PHEV)</option>
        <option value="Eléctrico (EV)">Eléctrico (EV)</option>
      </select>
    </div>
    <div class="form-group" style="border-top: 0.5px solid var(--sep);">
      <label class="form-label">4. Entidad federativa de placas</label>
      <select id="f-estado" class="ios-select"></select>
    </div>
    <div class="form-group" style="border-top: 0.5px solid var(--sep);">
      <label class="form-label">5. Holograma vigente</label>
      <select id="f-holograma" class="ios-select"></select>
      <span style="font-size:11.5px; color:var(--text-sec); margin-top:2px;">Holograma 0, 00 y Exento circulan diario (salvo Contingencia Fase I/II).</span>
    </div>
    <div id="f-verified-row" class="row no-icon" style="border-top: 0.5px solid var(--sep);">
      <div class="row-text">
        <span class="row-title" style="font-size:15px;">Verificación del semestre al día</span>
        <span class="row-sub">Actívalo si ya verificaste en el semestre actual</span>
      </div>
      <div id="f-verified-switch" class="ios-switch on" onclick="toggleFormVerifiedSwitch()"></div>
    </div>
  </div>

  <button id="ed-verify-btn" class="primary-action-btn" style="display:none; background:var(--green);" onclick="toggleEditorVerification()">✓ Marcar verificación exitosa</button>
  <button class="primary-action-btn" onclick="saveVehicleForm()">Guardar Vehículo</button>
  <button id="ed-delete-btn" class="danger-action-btn" style="display:none;" onclick="deleteCurrentVehicle()">Eliminar este vehículo</button>
</div>

<!-- ==================== PANTALLA 3: SELECTOR DE TEMAS EN VIVO ==================== -->
<div id="screen-themes" class="screen hidden-right">
  <div class="nav-bar">
    <button class="nav-btn" onclick="goBack()">‹ Ajustes</button>
    <span class="nav-title">Tema Visual</span>
    <button class="nav-btn bold" onclick="applyThemeAndBack()">Aplicar</button>
  </div>

  <div class="preview-stage">
    <div id="theme-preview-mount" style="display:flex; justify-content:center;"></div>
  </div>

  <div class="section-header">Selecciona una paleta</div>
  <div id="theme-grid" class="theme-grid"></div>
</div>

<!-- ==================== PANTALLA 4: ESTUDIO DE VISTA PREVIA POR TAMAÑO ==================== -->
<div id="screen-preview" class="screen hidden-right">
  <div class="nav-bar">
    <button class="nav-btn" onclick="goBack()">‹ Ajustes</button>
    <span class="nav-title">Vista Previa</span>
    <span style="width:60px"></span>
  </div>

  <div style="margin: 12px 16px 8px;">
    <div class="seg-control">
      <button id="sz-small" class="seg-btn" onclick="setPreviewSize('small')">Small</button>
      <button id="sz-medium" class="seg-btn active" onclick="setPreviewSize('medium')">Medium</button>
      <button id="sz-large" class="seg-btn" onclick="setPreviewSize('large')">Large</button>
      <button id="sz-xl" class="seg-btn" onclick="setPreviewSize('xl')">XL</button>
      <button id="sz-lock" class="seg-btn" onclick="setPreviewSize('lock')">Lock</button>
    </div>
  </div>

  <div class="preview-stage" style="min-height: 245px; display:flex; align-items:center; justify-content:center;">
    <div id="size-preview-mount" style="width:100%; display:flex; justify-content:center;"></div>
  </div>

  <div class="section-header">Formato seleccionado</div>
  <div class="group-card" style="padding: 12px 16px; font-size: 13px; color: var(--text-sec); line-height: 1.45;" id="preview-size-desc">
    Widget Mediano (2x4): Diseño minimalista con barra lateral de engomado y reglas claras.
  </div>
</div>

<!-- ==================== PANTALLA 5: GUÍA DE CONFIGURACIÓN ==================== -->
<div id="screen-help" class="screen hidden-right">
  <div class="nav-bar">
    <button class="nav-btn" onclick="goBack()">‹ Ajustes</button>
    <span class="nav-title">Guía de Widgets</span>
    <span style="width:60px"></span>
  </div>

  <div class="section-header">Actualización automática y toque rápido</div>
  <div class="group-card" style="padding: 14px 16px; font-size: 14px; line-height: 1.5;">
    1. El widget consulta contingencia ambiental CAMe automáticamente <strong>cada hora</strong>.<br>
    2. Para forzar actualización manual al tocar el widget: mantén presionado el widget → <strong>Editar widget</strong> → <strong>When Interacting: Open URL</strong>.
  </div>

  <div class="section-header">Integración con Siri y Atajos (Shortcuts)</div>
  <div class="group-card" style="padding: 14px 16px; font-size: 13.5px; line-height: 1.5; margin-bottom: 4px;">
    Crea un atajo en iOS con la acción <strong>Abrir URL</strong> pegando este enlace:<br>
    <div id="siri-shortcut-url" class="code-pill" style="margin-top:8px;">scriptable:///run?scriptName=${encodeURIComponent(Script.name())}&action=check</div>
    <button type="button" onclick="copyShortcutURL()" style="margin-top:10px; width:100%; background:rgba(0,122,255,0.14); color:var(--blue); border:1px solid rgba(0,122,255,0.35); border-radius:9px; padding:8px 12px; font-size:13px; font-weight:600; cursor:pointer;">
      Copiar enlace para Atajos
    </button>
    <div style="color:var(--text-sec); font-size:12px; margin-top:7px;">Ideal para automatizaciones matutinas o preguntar a Siri antes de salir.</div>
  </div>

  <div class="section-header">Parámetros opcionales (Parameter)</div>
  <div class="group-card">
    <div class="row no-icon">
      <div class="row-text">
        <span class="row-title"><span class="code-pill">Apodo</span> o <span class="code-pill">Placa</span></span>
        <span class="row-sub">Muestra únicamente ese vehículo en el widget</span>
      </div>
    </div>
    <div class="row no-icon">
      <div class="row-text">
        <span class="row-title"><span class="code-pill">macos</span> · <span class="code-pill">oled</span> · <span class="code-pill">light</span></span>
        <span class="row-sub">Fuerza un tema específico por widget</span>
      </div>
    </div>
  </div>

  <div class="section-header">Respaldo y Actualizaciones</div>
  <div class="group-card" style="padding: 13px 16px; font-size: 12.5px; color: var(--text-sec); line-height: 1.45;">
    Tus vehículos y ajustes se guardan localmente en tu iPhone. Si actualizas el código del script en el futuro, tus autos registrados se conservarán intactos.
  </div>

  <div style="text-align:center; font-size:11.5px; color:var(--text-sec); margin-top:22px; opacity:0.75;">
    Monitor Vehicular CDMX & CAMe · Desarrollado por JBDA
  </div>
</div>

<script>
  let STATE = ${initialStateJSON};
  let navStack = ["screen-main"];
  let editingIdx = -1;
  let draftTheme = STATE.settings.theme || "macos";
  let currentPreviewSize = "medium";
  let formVerifiedState = true;

  function sendBridge(action, payload = {}) {
    window.location.href = "jbda://vehicular?data=" + encodeURIComponent(JSON.stringify({ action, ...payload }));
  }

  function showToast(msg) {
    const t = document.getElementById("toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(window._toastTimer);
    window._toastTimer = setTimeout(() => t.classList.remove("show"), 2200);
  }

  function navigateTo(screenId) {
    const current = navStack[navStack.length - 1];
    if (current === screenId) return;
    document.getElementById(current).classList.add("hidden-left");
    const target = document.getElementById(screenId);
    target.classList.remove("hidden-right", "hidden-left");
    navStack.push(screenId);

    if (screenId === "screen-themes") {
      draftTheme = STATE.settings.theme || "macos";
      renderThemeStudio();
    } else if (screenId === "screen-preview") {
      renderSizePreview();
    }
  }

  function goBack() {
    if (navStack.length <= 1) return;
    const closing = navStack.pop();
    const prev = navStack[navStack.length - 1];
    document.getElementById(closing).classList.add("hidden-right");
    document.getElementById(prev).classList.remove("hidden-left");
  }

  function closeApp() {
    sendBridge("close");
  }

  function copyShortcutURL() {
    const urlText = document.getElementById("siri-shortcut-url").textContent.trim();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(urlText).catch(() => {});
    }
    sendBridge("copyText", { text: urlText });
    showToast("Enlace copiado al portapapeles");
  }

  function initSelectOptions() {
    const estSel = document.getElementById("f-estado");
    estSel.innerHTML = STATE.estadosLista.map(e => \`<option value="\${e}">\${e}</option>\`).join("");
    const holSel = document.getElementById("f-holograma");
    holSel.innerHTML = STATE.hologramasLista.map(h => \`<option value="\${h}">\${h}</option>\`).join("");
  }

  function renderMain() {
    const s = STATE.settings;
    const c = STATE.contingency;
    const w = STATE.weather;
    const tObj = STATE.themes[s.theme] || STATE.themes.macos;

    document.getElementById("current-theme-label").textContent = tObj.name;
    document.getElementById("weather-switch").classList.toggle("on", s.showWeather !== false);
    document.getElementById("notif-switch").classList.toggle("on", s.notificationsEnabled !== false);

    const pill = document.getElementById("env-contingency-pill");
    if (c.active) {
      pill.style.background = "rgba(255, 59, 48, 0.16)";
      pill.style.color = "#FF3B30";
      pill.textContent = \`⚠️ Contingencia \${c.phase || "Fase I"} ACTIVA\`;
    } else {
      pill.style.background = "rgba(52, 199, 89, 0.16)";
      pill.style.color = "#34C759";
      pill.textContent = "● Sin contingencia ambiental";
    }

    const wTxt = document.getElementById("env-weather-txt");
    if (s.showWeather === false) {
      wTxt.textContent = "Clima oculto en widgets";
    } else if (w && w.tempC !== null && w.tempC !== undefined) {
      wTxt.textContent = \`\${w.icon} CDMX \${w.tempC}°C (\${w.conditionText}) · Lluvia \${w.rainProb ?? 0}%\`;
    } else {
      wTxt.textContent = "CDMX · Sin conexión";
    }

    const container = document.getElementById("vehicles-container");
    container.innerHTML = "";

    if (!STATE.evaluated || STATE.evaluated.length === 0) {
      container.innerHTML = \`<div class="veh-card" style="text-align:center; color:var(--text-sec); padding:22px;">No tienes vehículos registrados todavía.</div>\`;
      return;
    }

    STATE.evaluated.forEach((ev, idx) => {
      const card = document.createElement("div");
      card.className = "veh-card";
      card.onclick = () => openVehicleForm(idx);

      const circBg = ev.circulatesTodayFinal ? "rgba(52, 199, 89, 0.16)" : "rgba(255, 59, 48, 0.16)";
      const circCol = ev.circulatesTodayFinal ? "#34C759" : "#FF3B30";

      let verifyActionHTML = "";
      if (ev.verification.isDueNow) {
        verifyActionHTML = \`
          <button type="button" onclick="event.stopPropagation(); markVehicleVerified(\${idx}, true)"
            style="margin-top:10px; width:100%; background:rgba(52,199,89,0.16); color:var(--green); border:1px solid rgba(52,199,89,0.45); border-radius:10px; padding:9px 12px; font-size:13px; font-weight:700; cursor:pointer; display:flex; align-items:center; justify-content:center; gap:6px;">
            ✓ Marcar verificación como exitosa
          </button>\`;
      } else if (ev.verification.verifiedCompleted) {
        verifyActionHTML = \`
          <div style="margin-top:10px; display:flex; align-items:center; justify-content:space-between; background:rgba(52,199,89,0.12); border-radius:9px; padding:7px 10px; font-size:12px;">
            <span style="color:var(--green); font-weight:600;">✓ Verificación del bimestre completada</span>
            <button type="button" onclick="event.stopPropagation(); markVehicleVerified(\${idx}, false)"
              style="background:none; border:none; color:var(--text-sec); font-size:11.5px; text-decoration:underline; cursor:pointer;">Deshacer</button>
          </div>\`;
      }

      card.innerHTML = \`
        <div class="vc-top">
          <div class="vc-left">
            <div class="engomado-badge" style="background:\${ev.schedule.hex}">\${ev.endingLabel}</div>
            <div>
              <div class="vc-name">\${ev.apodo}</div>
              <div class="vc-plate">\${ev.placa} · \${ev.estadoMeta.shortName} · H-\${ev.holograma}</div>
            </div>
          </div>
          <span class="circ-badge" style="background:\${circBg}; color:\${circCol};">\${ev.pillStatusText}</span>
        </div>
        <div class="vc-mid">\${ev.statusSubExtended}</div>
        <div class="vc-foot">
          <div class="verif-tag" style="color:\${ev.verification.colorHex};">
            <span class="dot-sm" style="background:\${ev.verification.colorHex};"></span>
            <span>\${ev.verification.shortLabel}</span>
          </div>
          <span style="color:var(--blue); font-weight:600;">Editar ›</span>
        </div>
        \${verifyActionHTML}
      \`;
      container.appendChild(card);
    });
  }

  function triggerSync() {
    const btn = document.getElementById("sync-env-btn");
    btn.innerHTML = '<span class="spinner"></span>';
    sendBridge("sync");
  }

  function onStateUpdated(newState, toastMsg) {
    STATE = newState;
    document.getElementById("sync-env-btn").textContent = "↻ Actualizar";
    renderMain();
    if (toastMsg) showToast(toastMsg);
  }

  function toggleSetting(key) {
    const next = STATE.settings[key] === false;
    STATE.settings[key] = next;
    renderMain();
    sendBridge("saveSetting", { key, value: next });
    showToast("Ajuste guardado");
  }

  function toggleFormVerifiedSwitch() {
    formVerifiedState = !formVerifiedState;
    document.getElementById("f-verified-switch").classList.toggle("on", formVerifiedState);
  }

  function openVehicleForm(idx, isInitial = false) {
    editingIdx = idx;
    const isEdit = idx >= 0 && STATE.vehicles[idx];
    const v = isEdit ? STATE.vehicles[idx] : {
      apodo: "",
      placa: "",
      tipo: "Gasolina / Diésel",
      estado: "CDMX",
      holograma: "0"
    };

    document.getElementById("ed-nav-title").textContent = isEdit ? "Editar Vehículo" : "Nuevo Vehículo";
    document.getElementById("ed-cancel-btn").style.visibility = isInitial ? "hidden" : "visible";
    document.getElementById("ed-delete-btn").style.display = isEdit ? "block" : "none";

    const verifiedRow = document.getElementById("f-verified-row");
    verifiedRow.style.display = isEdit ? "none" : "flex";
    formVerifiedState = true;
    document.getElementById("f-verified-switch").classList.add("on");

    const evObj = isEdit && STATE.evaluated ? STATE.evaluated[idx] : null;
    const verBtn = document.getElementById("ed-verify-btn");
    if (evObj && (evObj.verification.isDueNow || evObj.verification.verifiedCompleted)) {
      verBtn.style.display = "flex";
      if (evObj.verification.verifiedCompleted) {
        verBtn.style.background = "var(--seg-bg)";
        verBtn.style.color = "var(--text)";
        verBtn.textContent = "Desmarcar verificación completada";
      } else {
        verBtn.style.background = "var(--green)";
        verBtn.style.color = "#FFFFFF";
        verBtn.textContent = "✓ Marcar verificación exitosa";
      }
    } else {
      verBtn.style.display = "none";
    }

    document.getElementById("f-apodo").value = v.apodo || "";
    document.getElementById("f-placa").value = v.placa || "";
    document.getElementById("f-tipo").value = v.tipo || "Gasolina / Diésel";
    document.getElementById("f-estado").value = v.estado || "CDMX";
    document.getElementById("f-holograma").value = v.holograma || "0";

    navigateTo("screen-editor");
  }

  function onTipoChanged() {
    if (document.getElementById("f-tipo").value === "Eléctrico (EV)") {
      document.getElementById("f-holograma").value = "Exento";
    }
  }

  function saveVehicleForm() {
    const apodo = document.getElementById("f-apodo").value.trim();
    const placa = document.getElementById("f-placa").value.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (!apodo || !placa) {
      showToast("⚠️ Escribe el apodo y la placa");
      return;
    }
    const payload = {
      editIndex: editingIdx,
      markCurrentSemesterVerified: editingIdx < 0 ? formVerifiedState : null,
      vehicle: {
        apodo,
        placa,
        tipo: document.getElementById("f-tipo").value,
        estado: document.getElementById("f-estado").value,
        holograma: document.getElementById("f-holograma").value
      }
    };
    sendBridge("saveVehicle", payload);
    goBack();
  }

  function markVehicleVerified(idx, completed) {
    sendBridge("markVerified", { editIndex: idx, completed });
  }

  function toggleEditorVerification() {
    if (editingIdx < 0 || !STATE.evaluated[editingIdx]) return;
    const isAlreadyDone = !!STATE.evaluated[editingIdx].verification.verifiedCompleted;
    sendBridge("markVerified", { editIndex: editingIdx, completed: !isAlreadyDone });
    goBack();
  }

  function deleteCurrentVehicle() {
    if (editingIdx < 0) return;
    sendBridge("deleteVehicle", { editIndex: editingIdx });
    goBack();
  }

  /* ==================== SIMULADOR DE VENTANA macOS + APPLE HIG ==================== */
  function buildMacWindowSimHTML(themeKey, sizeMode) {
    const t = STATE.themes[themeKey] || STATE.themes.macos;
    const list = (STATE.evaluated && STATE.evaluated.length > 0) ? STATE.evaluated : [{
      apodo: "Camioneta",
      placa: "PYV433D",
      endingLabel: "•3",
      holograma: "0",
      motorShort: "Gasolina",
      estadoMeta: { shortName: "CDMX", isCame: true },
      schedule: { engomado: "Rojo", hex: "#EF4444", diaShort: "Mié", periodoTxt: "Mar-Abr y Sep-Oct" },
      hasSaturdayRestriction: false,
      statusSubExtended: "Solo en Contingencia Fase I descansa Miércoles (5–22h)",
      pillStatusText: "CIRCULA",
      circulatesTodayFinal: true,
      verification: { status: "green", colorHex: "#30D158", shortLabel: "Próx: Mar-Abr 2027 · Faltan 120d", compactLabel: "Próx: Mar-Abr (120d)" }
    }];

    const c = STATE.contingency;
    const w = STATE.weather;
    const wTag = (STATE.settings.showWeather !== false && w && w.tempC !== null) ? \`\${w.icon} \${w.tempC}°\` : "";
    const stCol = c.active ? t.danger : t.success;
    const stLabel = c.active ? (c.phase ? c.phase.toUpperCase() : "FASE I") : (sizeMode === "small" ? "OK" : "Sin conting.");
    const showHeaderWeather = wTag && (sizeMode === "medium" || (sizeMode === "large" && list.length >= 4));
    const headerTitle = sizeMode === "small"
      ? (wTag || "CDMX")
      : sizeMode === "xl"
        ? "CDMX · Centro de Movilidad, Verificación y Clima"
        : sizeMode === "large"
          ? "CDMX · Movilidad y Verificación"
          : "Movilidad CDMX";

    const macHeader = \`
      <div style="background:\${t.titleBarBg || t.bgStart}; padding:6px 11px; display:flex; align-items:center; justify-content:space-between; border-bottom:0.5px solid rgba(255,255,255,0.12);">
        <div style="display:flex; gap:4.5px;">
          <i style="width:7.5px; height:7.5px; border-radius:50%; background:#FF5F56; display:block;"></i>
          <i style="width:7.5px; height:7.5px; border-radius:50%; background:#FFBD2E; display:block;"></i>
          <i style="width:7.5px; height:7.5px; border-radius:50%; background:#27C93F; display:block;"></i>
        </div>
        <div style="display:flex; align-items:center; gap:6px;">
          \${showHeaderWeather ? \`<span style="font-size:9.5px; font-weight:600; color:\${t.textSub};">\${wTag}</span>\` : ""}
          <span style="font-size:10px; font-weight:600; color:\${t.textMain};">\${headerTitle}</span>
          <span style="font-size:8px; font-weight:800; color:\${stCol}; background:\${stCol}2A; border:0.5px solid \${stCol}75; padding:1px 5px; border-radius:5px;">\${stLabel}</span>
        </div>
      </div>\`;

    if (sizeMode === "lock") {
      const first = list[0];
      return \`
        <div style="display:flex; flex-direction:column; align-items:center; gap:12px; color:#FFF; padding:6px 0;">
          <div style="font-size:42px; font-weight:700; letter-spacing:-1px; line-height:1;">09:41</div>
          <div style="background:rgba(255,255,255,0.15); backdrop-filter:blur(10px); border-radius:12px; padding:8px 14px; width:210px;">
            <div style="font-size:10px; font-weight:700; opacity:0.85;">\${c.active ? (c.phase || "FASE I") : "CDMX"} \${wTag ? "· " + wTag : ""}</div>
            <div style="font-size:12px; font-weight:600; margin:2px 0;">\${first.apodo} (\${first.endingLabel}) · \${first.pillStatusText}</div>
            <div style="font-size:10.5px; opacity:0.9;">Verif: \${first.verification.compactLabel}</div>
          </div>
        </div>\`;
    }

    const renderSimCard = (item, showRule = true) => {
      const pCol = item.circulatesTodayFinal ? t.success : t.danger;
      const pillTxt = (sizeMode === "small" && !item.circulatesTodayFinal) ? "NO CIRCULA" : item.pillStatusText;
      const cardBg = !item.circulatesTodayFinal
        ? \`\${t.danger}22\`
        : (t.isLight ? "rgba(255,255,255,0.85)" : "rgba(255,255,255,0.055)");
      const cardBorder = !item.circulatesTodayFinal
        ? \`\${t.danger}66\`
        : (t.isLight ? "rgba(0,0,0,0.08)" : "rgba(255,255,255,0.09)");

      const line2 = sizeMode === "small"
        ? \`<span>\${item.placa} (\${item.endingLabel}) · H-\${item.holograma}</span><span style="color:\${item.schedule.hex}; font-weight:700;">\${item.schedule.diaShort || ""}</span>\`
        : \`<span>\${item.placa} (\${item.endingLabel}) · H-\${item.holograma} · \${item.estadoMeta.shortName} · \${item.motorShort}</span>\`;
      const verifLbl = sizeMode === "small" ? item.verification.compactLabel : item.verification.shortLabel;
      return \`
        <div style="width:100%; background:\${cardBg}; border:0.5px solid \${cardBorder}; border-radius:10px; padding:7.5px 9px; display:flex; align-items:center; gap:8px;">
          <div style="width:3.5px; align-self:stretch; border-radius:99px; background:\${item.schedule.hex}; flex-shrink:0;"></div>
          <div style="flex:1; display:flex; flex-direction:column; gap:3.5px; min-width:0;">
            <div style="display:flex; justify-content:space-between; align-items:center;">
              <strong style="font-size:12px; color:\${t.textMain};">\${item.apodo}</strong>
              <span style="font-size:7.5px; font-weight:800; color:\${pCol}; background:\${pCol}24; border:0.5px solid \${pCol}70; padding:1px 5.5px; border-radius:5px;">\${pillTxt}</span>
            </div>
            <div style="display:flex; justify-content:space-between; align-items:center; font-size:8.5px; color:\${t.textSub}; font-weight:500;">
              \${line2}
            </div>
            \${showRule ? \`<div style="font-size:8px; color:\${!item.circulatesTodayFinal ? t.danger : t.textMuted};">\${item.statusSubExtended}</div>\` : ""}
            <div style="display:flex; align-items:center; gap:4px; font-size:8.5px; font-weight:600; color:\${item.verification.colorHex};">
              <i style="width:6px; height:6px; border-radius:50%; background:\${item.verification.colorHex}; display:block;"></i>
              <span>\${verifLbl}</span>
            </div>
          </div>
        </div>\`;
    };

    if (sizeMode === "small") {
      const cardsS = list.slice(0, 2).map(it => renderSimCard(it, false)).join("");
      const footL = list.length > 2 ? \`+\${list.length - 2} más\` : "Hoy";
      return \`
        <div style="width:170px; height:170px; border-radius:22px; overflow:hidden; background:linear-gradient(180deg,\${t.bgStart},\${t.bgEnd}); border:1px solid rgba(255,255,255,0.16); box-shadow:0 10px 24px rgba(0,0,0,0.35); display:flex; flex-direction:column;">
          \${macHeader}
          <div style="padding:6px 8px 6px; flex:1; display:flex; flex-direction:column; gap:5px;">
            \${cardsS}
            <div style="display:flex; justify-content:space-between; font-size:8px; color:\${t.textMuted}; margin-top:auto;">
              <span>\${footL}</span>
              <span style="color:\${t.primary}; font-weight:600;">↻ Ahora</span>
            </div>
          </div>
        </div>\`;
    }

    if (sizeMode === "medium") {
      const cardsHTML = list.slice(0, 2).map(it => renderSimCard(it, false)).join("");
      return \`
        <div style="width:100%; max-width:330px; border-radius:20px; overflow:hidden; background:linear-gradient(180deg,\${t.bgStart},\${t.bgEnd}); border:1px solid rgba(255,255,255,0.16); box-shadow:0 10px 24px rgba(0,0,0,0.35);">
          \${macHeader}
          <div style="padding:7px 11px; display:flex; flex-direction:column; gap:5px;">
            \${cardsHTML}
            <div style="display:flex; justify-content:space-between; font-size:8.5px; color:\${t.textMuted}; padding-top:2px;">
              <span>\${list.length} vehículo(s)</span>
              <span style="color:\${t.primary}; font-weight:600;">↻ Actualizado</span>
            </div>
          </div>
        </div>\`;
    }

    const dayColors = ["#94A3B8", "#FACC15", "#F472B6", "#EF4444", "#22C55E", "#3B82F6", "#94A3B8"];
    const todayDay = new Date().getDay();
    const nextDay = (todayDay + 1) % 7;
    const todayHex = dayColors[todayDay] || "#FACC15";
    const nextHex = dayColors[nextDay] || "#F472B6";
    const dayNamesShort = ["Dom: Libre", "Lun: Amarillo (5 y 6)", "Mar: Rosa (7 y 8)", "Mié: Rojo (3 y 4)", "Jue: Verde (1 y 2)", "Vie: Azul (9 y 0)", "Sáb: Sabatino"];
    const dayNamesFull = ["Dom · Circulan todos", "Lun · Engomado Amarillo", "Mar · Engomado Rosa", "Mié · Engomado Rojo", "Jue · Engomado Verde", "Vie · Engomado Azul", "Sáb · Hoy No Circula"];

    const maxShow = sizeMode === "xl" ? 6 : 4;
    const visibleL = list.slice(0, maxShow);
    const largeCards = visibleL.map(it => renderSimCard(it, visibleL.length <= (sizeMode === "xl" ? 4 : 2))).join("");

    const tmrWeatherStr = (w && w.tomorrow && w.tomorrow.tempMax !== null)
      ? \`Mañana: \${w.tomorrow.conditionText} \${w.tomorrow.tempMax}°/\${w.tomorrow.tempMin ?? "--"}° · Lluvia \${w.tomorrow.rainProb ?? 0}%\`
      : "Pronóstico disponible";

    const nextJourneyCard = visibleL.length <= (sizeMode === "xl" ? 4 : 2) ? \`
      <div style="background:\${nextHex}14; border:0.5px solid \${nextHex}45; border-radius:10px; padding:7px 9px;">
        <div style="display:flex; justify-content:space-between; font-size:7.5px; font-weight:700; color:\${t.textMuted}; margin-bottom:2px;">
          <span>PRÓXIMA JORNADA</span>
          <span style="color:\${nextHex};">\${dayNamesShort[nextDay]}</span>
        </div>
        <div style="font-size:9px; font-weight:600; color:\${t.success}; margin-bottom:2px;">Tus \${list.length} vehículo(s) circulan sin restricción</div>
        \${sizeMode !== "xl" ? \`<div style="font-size:8px; color:\${t.textSub};">\${tmrWeatherStr}</div>\` : ""}
      </div>\` : "";

    const hourlyBlock = (sizeMode === "xl" && visibleL.length <= 4) ? \`
      <div style="background:rgba(255,255,255,0.055); border:0.5px solid rgba(255,255,255,0.09); border-radius:10px; padding:7px 9px;">
        <div style="font-size:7.5px; font-weight:700; color:\${t.textMuted}; margin-bottom:4px;">PRONÓSTICO POR HORAS · CDMX</div>
        <div style="display:grid; grid-template-columns:repeat(4,1fr); text-align:center; font-size:8.5px; color:\${t.textMain}; font-weight:600;">
          <div>16h<br>☀️ 19°</div><div>19h<br>🌙 16°</div><div>22h<br>🌙 13°</div><div>01h<br>🌙 10°</div>
        </div>
      </div>\` : "";

    const bentoGrid = (sizeMode === "xl" || visibleL.length <= 3) ? \`
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:6px;">
        <div style="background:rgba(255,255,255,0.055); border:0.5px solid rgba(255,255,255,0.09); border-radius:10px; padding:7px 9px;">
          <div style="display:flex; justify-content:space-between; font-size:7.5px; font-weight:700; color:\${t.textMuted}; margin-bottom:3px;">
            <span>CLIMA CDMX</span>
            <span style="color:\${t.primary};">💧 \${w?.rainProb ?? 0}%</span>
          </div>
          <div style="font-size:9px; font-weight:600; color:\${t.textMain};">\${w?.conditionText || "Despejado"} · \${w?.tempC ?? 19}°C</div>
        </div>
        <div style="background:\${todayHex}20; border:0.5px solid \${todayHex}65; border-radius:10px; padding:7px 9px;">
          <div style="display:flex; justify-content:space-between; font-size:7.5px; font-weight:700; color:\${todayHex}; margin-bottom:3px;">
            <span>REGLA CAME HOY</span>
            <span style="color:\${t.success};">Normal</span>
          </div>
          <div style="font-size:9px; font-weight:600; color:\${t.textMain};">\${dayNamesFull[todayDay]}</div>
        </div>
      </div>\` : "";

    return \`
      <div style="width:100%; max-width:340px; border-radius:22px; overflow:hidden; background:linear-gradient(180deg,\${t.bgStart},\${t.bgEnd}); border:1px solid rgba(255,255,255,0.16); box-shadow:0 10px 24px rgba(0,0,0,0.35);">
        \${macHeader}
        <div style="padding:8px 12px; display:flex; flex-direction:column; gap:6px;">
          \${largeCards}
          \${nextJourneyCard}
          \${hourlyBlock}
          \${bentoGrid}
          <div style="display:flex; justify-content:space-between; font-size:9px; color:\${t.textMuted}; padding-top:2px;">
            <span>\${list.length} vehículo(s) guardados</span>
            <span style="color:\${t.primary}; font-weight:600;">↻ Actualizado</span>
          </div>
        </div>
      </div>\`;
  }

  function selectDraftTheme(key) {
    draftTheme = key;
    renderThemeStudio();
  }

  function applyThemeAndBack() {
    STATE.settings.theme = draftTheme;
    sendBridge("saveSetting", { key: "theme", value: draftTheme });
    renderMain();
    goBack();
    showToast("Tema aplicado: " + (STATE.themes[draftTheme]?.name || draftTheme));
  }

  function renderThemeStudio() {
    document.getElementById("theme-preview-mount").innerHTML = buildMacWindowSimHTML(draftTheme, "medium");

    const grid = document.getElementById("theme-grid");
    grid.innerHTML = "";
    Object.keys(STATE.themes).forEach(k => {
      const item = STATE.themes[k];
      const tile = document.createElement("div");
      tile.className = "theme-tile" + (k === draftTheme ? " selected" : "");
      tile.onclick = () => selectDraftTheme(k);
      tile.innerHTML = \`
        <div class="tt-header">
          <div class="tt-swatch" style="background: linear-gradient(135deg, \${item.bgStart}, \${item.bgEnd});">
            <span style="width:12px; height:12px; border-radius:50%; background:\${item.primary}; display:block;"></span>
          </div>
          <div class="tt-check">✓</div>
        </div>
        <div class="tt-name">\${item.name}</div>
      \`;
      grid.appendChild(tile);
    });
  }

  function setPreviewSize(sz) {
    currentPreviewSize = sz;
    renderSizePreview();
  }

  function renderSizePreview() {
    ["small", "medium", "large", "xl", "lock"].forEach(k => {
      document.getElementById("sz-" + k).classList.toggle("active", currentPreviewSize === k);
    });
    const descs = {
      small: "Widget Pequeño (2x2): Muestra el vehículo prioritario con tipografía amplia y barra lateral de engomado.",
      medium: "Widget Mediano (2x4): Ordenamiento inteligente por urgencia y ventana macOS.",
      large: "Widget Grande (4x4): Tarjeta de Próxima Jornada, clima CDMX y regla CAMe coloreada.",
      xl: "Widget Extra Grande (Pantalla completa): Soporta hasta 6 vehículos, hub de clima unificado con SF Symbols y viento.",
      lock: "Pantalla de Bloqueo: Resumen en alto contraste integrado junto al reloj de iOS."
    };
    document.getElementById("preview-size-desc").textContent = descs[currentPreviewSize] || "";
    document.getElementById("size-preview-mount").innerHTML = buildMacWindowSimHTML(STATE.settings.theme || "macos", currentPreviewSize);
  }

  initSelectOptions();
  renderMain();
  const initEditIdx = ${Number.isInteger(0) ? "INITIAL_EDIT_IDX_PLACEHOLDER" : "-1"};
  if (${startInAdd ? "true" : "false"}) {
    openVehicleForm(-1, true);
  } else if (initEditIdx >= 0 && STATE.vehicles[initEditIdx]) {
    openVehicleForm(initEditIdx, false);
  }
</script>
</body>
</html>`;
}

function buildAppStateSnapshot(vehicles, contingency, settings, weather) {
  const evaluated = (vehicles || []).map(v => evaluateVehicleCirculation(v, contingency));
  return {
    settings,
    themes: THEMES,
    vehicles,
    evaluated,
    contingency,
    weather,
    estadosLista: ESTADOS_LISTA,
    hologramasLista: HOLOGRAMAS_LISTA
  };
}

async function showAppMenu(startInAdd = false, initialEditIdx = -1) {
  const webView = new WebView();
  let vehicles = readVehicles();
  let settings = readSettings();

  const [contingency, weather] = await Promise.all([
    fetchContingencyStatus(false),
    fetchCDMXWeather(false)
  ]);

  const html = buildAppleHIGAppHTML(
    JSON.stringify(buildAppStateSnapshot(vehicles, contingency, settings, weather)),
    startInAdd,
    initialEditIdx
  );
  await webView.loadHTML(html);

  webView.shouldAllowRequest = (req) => {
    const url = req.url || "";
    if (!url.startsWith("jbda://vehicular")) return true;

    try {
      const raw = decodeURIComponent(url.split("data=")[1] || "{}");
      const msg = JSON.parse(raw);

      if (msg.action === "copyText") {
        if (msg.text && typeof Pasteboard !== "undefined") {
          Pasteboard.copyString(String(msg.text));
        }
        return false;
      }

      if (msg.action === "close") {
        const vNow = readVehicles();
        const sNow = readSettings();
        Script.setWidget(buildWidget(vNow, readContingencyCache(), sNow, readWeatherCache(), { immediateRefresh: true }));
        if (typeof App !== "undefined" && App.close) App.close();
        return false;
      }

      if (msg.action === "saveSetting") {
        const sNow = readSettings();
        sNow[msg.key] = msg.value;
        saveSettings(sNow);
        Script.setWidget(buildWidget(readVehicles(), readContingencyCache(), sNow, readWeatherCache(), { immediateRefresh: true }));
        return false;
      }

      if (msg.action === "sync") {
        (async () => {
          const [cFresh, wFresh] = await Promise.all([
            fetchContingencyStatus(true),
            fetchCDMXWeather(true)
          ]);
          const vNow = readVehicles();
          const sNow = readSettings();
          await evaluateSmartNotifications(vNow, cFresh, sNow);
          const snapJSON = JSON.stringify(buildAppStateSnapshot(vNow, cFresh, sNow, wFresh));
          await webView.evaluateJavaScript(`onStateUpdated(${snapJSON}, "✅ Clima y contingencia actualizados")`);
          Script.setWidget(buildWidget(vNow, cFresh, sNow, wFresh, { immediateRefresh: true }));
        })();
        return false;
      }

      if (msg.action === "markVerified") {
        (async () => {
          const vList = readVehicles();
          const idx = parseInt(msg.editIndex, 10);
          if (idx >= 0 && vList[idx]) {
            const now = new Date();
            const periodKey = `${now.getFullYear()}-${(now.getMonth() + 1) <= 6 ? "1" : "2"}`;
            vList[idx].verifiedPeriod = msg.completed ? periodKey : null;
            saveVehicles(vList);
          }
          const sNow = readSettings();
          const cNow = readContingencyCache();
          const wNow = readWeatherCache();
          const snapJSON = JSON.stringify(buildAppStateSnapshot(vList, cNow, sNow, wNow));
          const toastText = msg.completed
            ? "✅ Verificación registrada · Siguiente bimestre asignado"
            : "Estado de verificación restaurado";
          await webView.evaluateJavaScript(`onStateUpdated(${snapJSON}, ${JSON.stringify(toastText)})`);
          Script.setWidget(buildWidget(vList, cNow, sNow, wNow, { immediateRefresh: true }));
        })();
        return false;
      }

      if (msg.action === "saveVehicle") {
        (async () => {
          const vList = readVehicles();
          const idx = parseInt(msg.editIndex, 10);
          const isEdit = idx >= 0 && vList[idx];
          const now = new Date();
          const currentPeriodKey = `${now.getFullYear()}-${(now.getMonth() + 1) <= 6 ? "1" : "2"}`;

          let verifiedPeriodVal = null;
          if (isEdit) {
            verifiedPeriodVal = vList[idx].verifiedPeriod || null;
          } else if (msg.markCurrentSemesterVerified === true) {
            verifiedPeriodVal = currentPeriodKey;
          }

          const rec = {
            id: isEdit ? vList[idx].id : `${Date.now()}_${Math.floor(Math.random() * 1000)}`,
            apodo: String(msg.vehicle.apodo || "").trim(),
            placa: String(msg.vehicle.placa || "").trim().toUpperCase(),
            tipo: msg.vehicle.tipo || "Gasolina / Diésel",
            estado: msg.vehicle.estado || "CDMX",
            holograma: msg.vehicle.holograma || "0",
            verifiedPeriod: verifiedPeriodVal
          };
          if (rec.apodo && rec.placa) {
            if (isEdit) vList[idx] = rec;
            else vList.push(rec);
            saveVehicles(vList);
          }
          const sNow = readSettings();
          const cNow = readContingencyCache();
          const wNow = readWeatherCache();
          const snapJSON = JSON.stringify(buildAppStateSnapshot(vList, cNow, sNow, wNow));
          await webView.evaluateJavaScript(`onStateUpdated(${snapJSON}, ${JSON.stringify(isEdit ? "✅ Vehículo actualizado" : "✅ Vehículo agregado")})`);
          Script.setWidget(buildWidget(vList, cNow, sNow, wNow, { immediateRefresh: true }));
        })();
        return false;
      }

      if (msg.action === "deleteVehicle") {
        (async () => {
          const vList = readVehicles();
          const idx = parseInt(msg.editIndex, 10);
          if (idx >= 0 && vList[idx]) {
            vList.splice(idx, 1);
            saveVehicles(vList);
          }
          const sNow = readSettings();
          const cNow = readContingencyCache();
          const wNow = readWeatherCache();
          const snapJSON = JSON.stringify(buildAppStateSnapshot(vList, cNow, sNow, wNow));
          await webView.evaluateJavaScript(`onStateUpdated(${snapJSON}, "🗑️ Vehículo eliminado")`);
          Script.setWidget(buildWidget(vList, cNow, sNow, wNow, { immediateRefresh: true }));
        })();
        return false;
      }
    } catch (e) {}

    return false;
  };

  await webView.present(false);

  const finalVehicles = readVehicles();
  const finalSettings = readSettings();
  Script.setWidget(buildWidget(finalVehicles, readContingencyCache(), finalSettings, readWeatherCache(), { immediateRefresh: true }));
}

// ======================================================
// PUNTO DE ENTRADA PRINCIPAL
// ======================================================

async function main() {
  if (config.runsInWidget) {
    const vehicles = readVehicles();
    const settings = readSettings();
    const [contingency, weather] = await Promise.all([
      fetchContingencyStatus(false),
      fetchCDMXWeather(false)
    ]);
    await evaluateSmartNotifications(vehicles, contingency, settings);
    const widget = buildWidget(vehicles, contingency, settings, weather);
    Script.setWidget(widget);
    Script.complete();
    return;
  }

  const qp = args.queryParameters || {};

  // Soporte rápido para Siri / Atajos (?action=check)
  if (qp.action === "check") {
    const vehicles = readVehicles();
    const [contingency, weather] = await Promise.all([
      fetchContingencyStatus(true),
      fetchCDMXWeather(true)
    ]);
    const evaluated = sortVehiclesByPriority(vehicles.map(v => evaluateVehicleCirculation(v, contingency)));
    const lines = evaluated.map(v => `${v.apodo} (${v.endingLabel}): ${v.pillStatusText} · ${v.verification.compactLabel}`);
    const header = contingency.active ? `⚠️ Contingencia ${contingency.phase || "Fase I"} ACTIVA` : "✅ Sin contingencia ambiental";
    const weatherLine = (weather && weather.tempC !== null) ? `🌤️ CDMX: ${weather.tempC}°C (${weather.conditionText})` : "";
    const summaryText = [header, weatherLine, ...lines].filter(Boolean).join("\n");
    if (typeof Script.setShortcutOutput === "function") {
      Script.setShortcutOutput(summaryText);
    }
    const n = new Notification();
    n.title = "Monitor Vehicular CDMX";
    n.body = summaryText;
    await n.schedule();
    Script.complete();
    return;
  }

  if (qp.refresh === "1") {
    if (!args.widgetParameter && qp.widgetParam) {
      args.widgetParameter = qp.widgetParam;
    }
    const vehicles = readVehicles();
    const settings = readSettings();
    const [contingency, weather] = await Promise.all([
      fetchContingencyStatus(true),
      fetchCDMXWeather(true)
    ]);
    await evaluateSmartNotifications(vehicles, contingency, settings);
    const widget = buildWidget(vehicles, contingency, settings, weather, { immediateRefresh: true });
    Script.setWidget(widget);
    Script.complete();
    if (typeof App !== "undefined" && App.close) {
      App.close();
    }
    return;
  }

  const vehicles = readVehicles();
  const startInAdd = !vehicles || vehicles.length === 0;
  let resolvedEditIdx = -1;
  if (qp.editId) {
    resolvedEditIdx = vehicles.findIndex(v => String(v.id) === String(qp.editId));
  } else if (qp.editIdx !== undefined) {
    const parsedIdx = parseInt(qp.editIdx, 10);
    if (Number.isFinite(parsedIdx)) resolvedEditIdx = parsedIdx;
  }
  await showAppMenu(startInAdd, resolvedEditIdx);

  Script.complete();
}

await main();
