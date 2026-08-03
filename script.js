const cityForm = document.getElementById('city-form');
const cityInput = document.getElementById('city-input');
const resultSection = document.getElementById('result');
const cityNameElement = document.getElementById('city-name');
const temperatureElement = document.getElementById('temperature');
const windSpeedElement = document.getElementById('wind-speed');
const windDirectionElement = document.getElementById('wind-direction');
const timeElement = document.getElementById('time');
const messageElement = document.getElementById('message');

const GEO_API_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const WEATHER_API_URL = 'https://api.open-meteo.com/v1/forecast';
const CACHE_TTL_MS = 60 * 60 * 1000;

const cacheStore = (() => {
  const inMemoryCache = new Map();
  return {
    getItem: (key) => (inMemoryCache.has(key) ? inMemoryCache.get(key) : null),
    setItem: (key, value) => {
      inMemoryCache.set(key, value);
    },
    removeItem: (key) => {
      inMemoryCache.delete(key);
    },
  };
})();

function normalizeCacheKey(value) {
  return value.trim().toLowerCase();
}

function getLocationCacheKey(city) {
  return `location-${normalizeCacheKey(city)}`;
}

function getWeatherCacheKey(latitude, longitude) {
  return `weather-${latitude.toFixed(4)}-${longitude.toFixed(4)}`;
}

function getForecastCacheKey(latitude, longitude) {
  return `forecast-${latitude.toFixed(4)}-${longitude.toFixed(4)}`;
}

cityForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  const city = cityInput.value.trim();
  if (!city) {
    showMessage('Ingresa el nombre de una ciudad.', 'error');
    return;
  }

  showMessage('Buscando ubicación...', 'success');

  try {
    const compareSection = document.getElementById('compare-results');
    const compareCards = document.getElementById('compare-cards');
    compareCards.innerHTML = '';
    compareSection.classList.add('hidden');

    const cities = city.split(',').map((item) => item.trim()).filter(Boolean);
    if (cities.length > 1) {
      showMessage('Consultando clima para varias ciudades...', 'success');
      const compareResults = await fetchMultipleCitiesWeather(cities);
      displayCompareResults(compareResults);
      resultSection.classList.add('hidden');
      document.getElementById('forecast').classList.add('hidden');
      showMessage('Comparativa de clima cargada.', 'success');
      return;
    }

    const location = await fetchLocation(city);
    if (!location) {
      showMessage('No se encontró la ciudad. Verifica el nombre e intenta de nuevo.', 'error');
      resultSection.classList.add('hidden');
      return;
    }

    showMessage('Consultando clima...', 'success');
    const weather = await getWeatherWithCache(location.latitude, location.longitude);
    updateResult(city, weather);
    const forecast = await fetchForecast(location.latitude, location.longitude);
    displayForecast(forecast);
    showMessage('Clima cargado correctamente.', 'success');
  } catch (error) {
    console.error(error);
    showMessage('Ocurrió un error al obtener el clima. Intenta más tarde.', 'error');
    resultSection.classList.add('hidden');
  }
});

async function fetchWithRetries(url, options = {}, retries = 3, delayMs = 500) {
  let attempt = 0;
  let lastError;

  while (attempt < retries) {
    try {
      const response = await fetch(url, options);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status} ${response.statusText}`);
      }
      return response;
    } catch (error) {
      lastError = error;
      attempt += 1;
      if (attempt >= retries) {
        break;
      }
      await new Promise((resolve) => setTimeout(resolve, delayMs * attempt));
    }
  }

  throw new Error(`Error en la geocodificación: ${lastError?.message ?? 'sin respuesta'}`);
}

async function fetchLocation(city) {
  const cacheKey = getLocationCacheKey(city);
  const cachedLocation = cacheStore.getItem(cacheKey);

  if (cachedLocation) {
    try {
      const parsed = JSON.parse(cachedLocation);
      if (parsed?.timestamp && Date.now() - parsed.timestamp < CACHE_TTL_MS) {
        return parsed.data;
      }
    } catch {
      cacheStore.removeItem(cacheKey);
    }
  }

  const url = `${GEO_API_URL}?name=${encodeURIComponent(city)}&count=1&language=es&format=json`;
  const response = await fetchWithRetries(url, {}, 3, 700);

  const data = await response.json();
  const location = data.results?.[0] ?? null;
  cacheStore.setItem(cacheKey, JSON.stringify({ timestamp: Date.now(), data: location }));
  return location;
}

/**
 * Obtiene el clima actual desde la API de Open‑Meteo para unas coordenadas.
 *
 * @async
 * @function fetchWeather
 * @param {number} latitude - Latitud en grados decimales (ej. 40.4168).
 * @param {number} longitude - Longitud en grados decimales (ej. -3.7038).
 * @param {number} [timeoutMs=10000] - Tiempo máximo en milisegundos para esperar la respuesta.
 * @returns {Promise<{temperature: number, windspeed: number, winddirection: number, time: string}>}
 *   Promesa que resuelve con el objeto `current_weather` que contiene:
 *   - `temperature` (number): temperatura (°C — la función solicita `temperature_unit=celsius`).
 *   - `windspeed` (number): velocidad del viento (km/h — `windspeed_unit=kmh`).
 *   - `winddirection` (number): dirección del viento en grados.
 *   - `time` (string): sello temporal ISO de la medición.
 *
 * @throws {Error} Si la petición HTTP no es `ok`, la API devuelve datos inválidos,
 *   o si la consulta se aborta por timeout.
 *
 * @example
 * // Uso con async/await
 * try {
 *   const weather = await fetchWeather(40.4168, -3.7038, 8000);
 *   console.log(`Temperatura: ${weather.temperature} °C`);
 *   console.log(`Viento: ${weather.windspeed} km/h, dirección ${weather.winddirection}°`);
 *   console.log(`Hora: ${weather.time}`);
 * } catch (err) {
 *   console.error('No se pudo obtener el clima:', err.message);
 * }
 */
async function fetchWeather(latitude, longitude, timeoutMs = 10000) {
  const url = `${WEATHER_API_URL}?latitude=${latitude}&longitude=${longitude}&current_weather=true&hourly=relativehumidity_2m,precipitation&timezone=auto&temperature_unit=celsius&windspeed_unit=kmh&precipitation_unit=mm`;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  const response = await fetch(url, { signal: controller.signal });
  clearTimeout(timeoutId);

  if (!response.ok) {
    throw new Error('Error en la consulta de clima');
  }

  const data = await response.json();
  const current = data.current_weather;
  if (!current) {
    throw new Error('No se recibieron datos de clima actuales');
  }

  const currentTime = current.time;
  const timeIndex = data.hourly?.time?.indexOf(currentTime);
  const humidity = timeIndex >= 0 ? data.hourly.relativehumidity_2m[timeIndex] : null;
  const precipitation = timeIndex >= 0 ? data.hourly.precipitation[timeIndex] : null;

  return {
    ...current,
    humidity,
    precipitation,
  };
}

async function fetchForecast(latitude, longitude, timeoutMs = 10000) {
  const cacheKey = getForecastCacheKey(latitude, longitude);
  const cachedValue = cacheStore.getItem(cacheKey);

  if (cachedValue) {
    try {
      const parsed = JSON.parse(cachedValue);
      if (parsed?.timestamp && Date.now() - parsed.timestamp < CACHE_TTL_MS) {
        return parsed.data;
      }
    } catch {
      cacheStore.removeItem(cacheKey);
    }
  }

  const url = `${WEATHER_API_URL}?latitude=${latitude}&longitude=${longitude}&daily=temperature_2m_max,temperature_2m_min,precipitation_sum&timezone=auto&temperature_unit=celsius&windspeed_unit=kmh`;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, { signal: controller.signal });
    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error('Error en la consulta de pronóstico');
    }

    const data = await response.json();
    const daily = data.daily;
    cacheStore.setItem(cacheKey, JSON.stringify({ timestamp: Date.now(), data: daily }));
    return daily;
  } catch (error) {
    if (cachedValue) {
      try {
        const parsed = JSON.parse(cachedValue);
        return parsed.data;
      } catch {
        cacheStore.removeItem(cacheKey);
      }
    }
    throw error;
  }
}

function getWeatherIcon(precipitation) {
  if (precipitation >= 5) {
    return '🌧️';
  }
  if (precipitation > 0) {
    return '🌦️';
  }
  return '☀️';
}

function displayForecast(daily) {
  const forecastSection = document.getElementById('forecast');
  const forecastCards = document.getElementById('forecast-cards');
  forecastCards.innerHTML = '';

  if (!daily?.time?.length) {
    forecastSection.classList.add('hidden');
    return;
  }

  daily.time.slice(0, 5).forEach((date, index) => {
    const precipitation = daily.precipitation_sum[index] ?? 0;
    const icon = getWeatherIcon(precipitation);
    const card = document.createElement('article');
    card.className = 'forecast-card';
    card.innerHTML = `
      <h3>
        <span class="forecast-icon">${icon}</span>
        ${new Date(date).toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' })}
      </h3>
      <p><strong>Máx:</strong> ${daily.temperature_2m_max[index].toFixed(1)} °C</p>
      <p><strong>Mín:</strong> ${daily.temperature_2m_min[index].toFixed(1)} °C</p>
      <p><strong>Precipitación:</strong> ${precipitation.toFixed(1)} mm</p>
    `;
    forecastCards.appendChild(card);
  });

  forecastSection.classList.remove('hidden');
}

async function fetchMultipleCitiesWeather(cities) {
  const citiesData = [];

  for (const cityName of cities) {
    try {
      const location = await fetchLocation(cityName);
      if (!location) {
        citiesData.push({ cityName, error: 'No encontrada' });
        continue;
      }

      const weather = await getWeatherWithCache(location.latitude, location.longitude);
      const forecast = await fetchForecast(location.latitude, location.longitude);
      citiesData.push({ cityName, weather, forecast });
    } catch (error) {
      citiesData.push({ cityName, error: error.message });
    }
  }

  return citiesData;
}

function displayCompareResults(results) {
  const compareSection = document.getElementById('compare-results');
  const compareCards = document.getElementById('compare-cards');
  compareCards.innerHTML = '';

  results.forEach((entry) => {
    const card = document.createElement('article');
    card.className = 'compare-card';

    const title = document.createElement('h3');
    title.textContent = entry.cityName;
    card.appendChild(title);

    if (entry.error) {
      const errorMessage = document.createElement('p');
      errorMessage.innerHTML = `<strong>Error:</strong> ${entry.error}`;
      card.appendChild(errorMessage);
    } else {
      const weatherInfo = document.createElement('div');
      weatherInfo.innerHTML = `
        <p><strong>Temperatura:</strong> ${entry.weather.temperature.toFixed(1)} °C</p>
        <p><strong>Viento:</strong> ${entry.weather.windspeed.toFixed(1)} km/h</p>
        <p><strong>Dirección:</strong> ${entry.weather.winddirection.toFixed(0)}°</p>
        <p><strong>Hora:</strong> ${entry.weather.time}</p>
      `;
      card.appendChild(weatherInfo);

      if (entry.forecast?.time?.length) {
        const forecastWrapper = document.createElement('div');
        forecastWrapper.className = 'compare-forecast';

        const forecastTitle = document.createElement('h4');
        forecastTitle.textContent = 'Pronóstico 5 días';
        forecastWrapper.appendChild(forecastTitle);

        const forecastRow = document.createElement('div');
        forecastRow.className = 'forecast-row';

        entry.forecast.time.slice(0, 5).forEach((date, index) => {
          const precipitation = entry.forecast.precipitation_sum[index] ?? 0;
          const icon = getWeatherIcon(precipitation);

          const forecastCard = document.createElement('article');
          forecastCard.className = 'forecast-card small';
          forecastCard.innerHTML = `
            <h5>${new Date(date).toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' })}</h5>
            <p class="forecast-icon">${icon}</p>
            <p>Máx: ${entry.forecast.temperature_2m_max[index].toFixed(1)} °C</p>
            <p>Mín: ${entry.forecast.temperature_2m_min[index].toFixed(1)} °C</p>
          `;

          forecastRow.appendChild(forecastCard);
        });

        forecastWrapper.appendChild(forecastRow);
        card.appendChild(forecastWrapper);
      }
    }

    compareCards.appendChild(card);
  });

  compareSection.classList.remove('hidden');
}

/**
 * Devuelve resultados de clima en caché durante una hora y actualiza la caché si es necesario.
 *
 * @async
 * @param {number} latitude - Latitud en grados decimales.
 * @param {number} longitude - Longitud en grados decimales.
 * @param {number} [timeoutMs=10000] - Tiempo máximo para la consulta de la API.
 * @returns {Promise<Object>} Objeto `current_weather` con datos del clima.
 */
async function getWeatherWithCache(latitude, longitude, timeoutMs = 10000) {
  const cacheKey = getWeatherCacheKey(latitude, longitude);
  const cachedValue = cacheStore.getItem(cacheKey);

  if (cachedValue) {
    try {
      const parsed = JSON.parse(cachedValue);
      if (parsed?.timestamp && Date.now() - parsed.timestamp < CACHE_TTL_MS) {
        return parsed.data;
      }
    } catch {
      cacheStore.removeItem(cacheKey);
    }
  }

  try {
    const weather = await fetchWeather(latitude, longitude, timeoutMs);
    const payload = JSON.stringify({ timestamp: Date.now(), data: weather });
    cacheStore.setItem(cacheKey, payload);
    return weather;
  } catch (error) {
    // Si la API falla, intentar devolver datos en caché aunque estén caducados.
    if (cachedValue) {
      try {
        const parsed = JSON.parse(cachedValue);
        return parsed.data;
      } catch {
        cacheStore.removeItem(cacheKey);
      }
    }
    throw error;
  }
}

function updateResult(city, weather) {
  cityNameElement.textContent = city;
  temperatureElement.textContent = weather.temperature.toFixed(1);
  windSpeedElement.textContent = weather.windspeed.toFixed(1);
  windDirectionElement.textContent = weather.winddirection.toFixed(0);
  timeElement.textContent = weather.time;

  const humidityElement = document.getElementById('humidity');
  const precipitationElement = document.getElementById('precipitation');
  if (humidityElement) {
    humidityElement.textContent = weather.humidity != null ? `${weather.humidity.toFixed(0)} %` : 'N/A';
  }
  if (precipitationElement) {
    precipitationElement.textContent = weather.precipitation != null ? `${weather.precipitation.toFixed(1)} mm` : 'N/A';
  }

  resultSection.classList.remove('hidden');
}

function showMessage(text, type) {
  messageElement.textContent = text;
  messageElement.className = `message ${type}`;
}
