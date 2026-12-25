'use strict';

// Получи API-ключ: https://openweathermap.org/api
// Вставь ключ ниже. Если оставить пустым, включится демо-режим.
const API_KEY = '';

const API_BASE = 'https://api.openweathermap.org/data/2.5';
const UNITS = 'metric';
const LANGUAGE = 'ru';

const DEMO_CITIES = {
  bishkek: {
    name: 'Бишкек', country: 'KG', temp: 22, feels: 21, humidity: 38,
    wind: 2.4, pressure: 1016, clouds: 15, condition: 'Clear',
    description: 'ясно', icon: '01d',
    forecast: [
      { offset: 1, min: 14, max: 24, condition: 'Clear', description: 'ясно' },
      { offset: 2, min: 15, max: 26, condition: 'Clouds', description: 'облачно' },
      { offset: 3, min: 13, max: 21, condition: 'Rain', description: 'дождь' },
      { offset: 4, min: 12, max: 23, condition: 'Clear', description: 'ясно' },
      { offset: 5, min: 14, max: 25, condition: 'Clouds', description: 'облачно' }
    ]
  },
  london: {
    name: 'Лондон', country: 'GB', temp: 15, feels: 14, humidity: 72,
    wind: 4.1, pressure: 1012, clouds: 80, condition: 'Clouds',
    description: 'облачно', icon: '04d',
    forecast: [
      { offset: 1, min: 11, max: 16, condition: 'Clouds', description: 'облачно' },
      { offset: 2, min: 10, max: 14, condition: 'Rain', description: 'дождь' },
      { offset: 3, min: 9, max: 15, condition: 'Drizzle', description: 'морось' },
      { offset: 4, min: 10, max: 17, condition: 'Clear', description: 'ясно' },
      { offset: 5, min: 12, max: 18, condition: 'Clouds', description: 'облачно' }
    ]
  },
  tokyo: {
    name: 'Токио', country: 'JP', temp: 25, feels: 27, humidity: 65,
    wind: 3.2, pressure: 1010, clouds: 35, condition: 'Clouds',
    description: 'переменная облачность', icon: '02d',
    forecast: [
      { offset: 1, min: 20, max: 27, condition: 'Clear', description: 'ясно' },
      { offset: 2, min: 21, max: 28, condition: 'Clouds', description: 'облачно' },
      { offset: 3, min: 19, max: 24, condition: 'Rain', description: 'дождь' },
      { offset: 4, min: 20, max: 26, condition: 'Clear', description: 'ясно' },
      { offset: 5, min: 21, max: 27, condition: 'Clouds', description: 'облачно' }
    ]
  },
  dubai: {
    name: 'Дубай', country: 'AE', temp: 34, feels: 37, humidity: 48,
    wind: 3.8, pressure: 1007, clouds: 5, condition: 'Clear',
    description: 'ясно', icon: '01d',
    forecast: [
      { offset: 1, min: 29, max: 36, condition: 'Clear', description: 'ясно' },
      { offset: 2, min: 30, max: 37, condition: 'Clear', description: 'ясно' },
      { offset: 3, min: 29, max: 35, condition: 'Clouds', description: 'облачно' },
      { offset: 4, min: 30, max: 38, condition: 'Clear', description: 'ясно' },
      { offset: 5, min: 29, max: 36, condition: 'Clear', description: 'ясно' }
    ]
  }
};

const $ = (selector) => document.querySelector(selector);
const form = $('#search-form');
const cityInput = $('#city-input');
const searchButton = $('#search-button');
const statusMessage = $('#status-message');
const forecastList = $('#forecast-list');
let requestId = 0;

function setStatus(message = '', isError = false) {
  statusMessage.textContent = message;
  statusMessage.classList.toggle('error', isError);
}

function setLoading(loading) {
  searchButton.disabled = loading;
  searchButton.innerHTML = loading ? 'Поиск...' : 'Найти <span>→</span>';
}

function round(value) {
  return Math.round(Number(value));
}

function formatTemperature(value) {
  return `${round(value)}°`;
}

function formatDate(date, options = {}) {
  return new Intl.DateTimeFormat('ru-RU', options).format(date);
}

function weatherEmoji(condition, icon = '') {
  const type = String(condition || '').toLowerCase();
  const isNight = String(icon).endsWith('n');

  if (type.includes('thunder')) return '⛈️';
  if (type.includes('drizzle')) return '🌦️';
  if (type.includes('rain')) return '🌧️';
  if (type.includes('snow')) return '❄️';
  if (['mist', 'fog', 'haze', 'smoke', 'dust', 'sand', 'squall', 'ash'].some(x => type.includes(x))) return '🌫️';
  if (type.includes('cloud')) return icon.startsWith('02') ? '🌤️' : '☁️';
  if (type.includes('clear')) return isNight ? '🌙' : '☀️';
  return '🌤️';
}

function weatherBackground(condition) {
  const type = String(condition || '').toLowerCase();
  if (type.includes('thunder')) return 'weather-thunderstorm';
  if (type.includes('drizzle')) return 'weather-drizzle';
  if (type.includes('rain')) return 'weather-rain';
  if (type.includes('snow')) return 'weather-snow';
  if (['mist', 'fog', 'haze', 'smoke', 'dust', 'sand', 'ash'].some(x => type.includes(x))) return 'weather-mist';
  if (type.includes('cloud')) return 'weather-clouds';
  return 'weather-clear';
}

function applyWeatherBackground(condition) {
  document.body.classList.remove(
    'weather-clear', 'weather-clouds', 'weather-rain', 'weather-drizzle',
    'weather-snow', 'weather-thunderstorm', 'weather-mist'
  );
  document.body.classList.add(weatherBackground(condition));
}

function updateText(selector, value) {
  $(selector).textContent = value;
}

function makeDemoWeather(city) {
  const key = city.trim().toLocaleLowerCase('ru-RU');
  const aliases = {
    'бишкек': 'bishkek',
    'лондон': 'london',
    'токио': 'tokyo',
    'дубай': 'dubai'
  };
  const lookup = aliases[key] || key;

  if (DEMO_CITIES[lookup]) return DEMO_CITIES[lookup];

  return {
    name: city.trim(), country: '', temp: 18, feels: 17, humidity: 52,
    wind: 3.1, pressure: 1013, clouds: 25, condition: 'Clouds',
    description: 'переменная облачность', icon: '02d',
    forecast: [
      { offset: 1, min: 13, max: 20, condition: 'Clear', description: 'ясно' },
      { offset: 2, min: 12, max: 19, condition: 'Clouds', description: 'облачно' },
      { offset: 3, min: 11, max: 16, condition: 'Rain', description: 'дождь' },
      { offset: 4, min: 12, max: 18, condition: 'Clouds', description: 'облачно' },
      { offset: 5, min: 14, max: 21, condition: 'Clear', description: 'ясно' }
    ]
  };
}

function renderDemoForecast(data) {
  const today = new Date();
  return data.forecast.map(item => {
    const date = new Date(today);
    date.setDate(today.getDate() + item.offset);
    return {
      date, min: item.min, max: item.max,
      condition: item.condition, description: item.description, icon: ''
    };
  });
}

async function fetchJSON(url) {
  const response = await fetch(url);
  if (!response.ok) {
    if (response.status === 401) throw new Error('API-ключ недействителен. Проверьте API_KEY.');
    if (response.status === 404) throw new Error('Город не найден. Проверьте название.');
    if (response.status === 429) throw new Error('Превышен лимит запросов API. Попробуйте позже.');
    throw new Error(`Ошибка сервера погоды (${response.status}).`);
  }
  return response.json();
}

async function fetchRealWeather(city) {
  const params = new URLSearchParams({
    q: city, appid: API_KEY.trim(), units: 'metric', lang: 'ru'
  });

  const [current, forecast] = await Promise.all([
    fetchJSON(`${API_BASE}/weather?${params}`),
    fetchJSON(`${API_BASE}/forecast?${params}`)
  ]);

  const weather = current.weather?.[0] || {};
  const forecastItems = forecast.list || [];
  if (!forecastItems.length) throw new Error('Сервис не вернул прогноз для этого города.');

  return {
    name: current.name, country: current.sys?.country || '',
    temp: current.main.temp, feels: current.main.feels_like,
    humidity: current.main.humidity, wind: current.wind?.speed ?? 0,
    pressure: current.main.pressure, clouds: current.clouds?.all ?? 0,
    condition: weather.main || 'Clear',
    description: weather.description || 'Нет описания',
    icon: weather.icon || '',
    forecast: groupForecastByDay(forecastItems)
  };
}

function groupForecastByDay(items) {
  const today = new Date().toDateString();
  const groups = new Map();

  for (const item of items) {
    const date = new Date(item.dt * 1000);
    if (date.toDateString() === today) continue;
    const key = date.toISOString().slice(0, 10);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(item);
  }

  return Array.from(groups.values()).slice(0, 5).map(dayItems => {
    const midday = dayItems.reduce((best, item) => {
      const hour = new Date(item.dt * 1000).getHours();
      const bestHour = new Date(best.dt * 1000).getHours();
      return Math.abs(hour - 12) < Math.abs(bestHour - 12) ? item : best;
    });
    const temps = dayItems.map(item => item.main.temp);
    const weather = midday.weather?.[0] || {};
    return {
      date: new Date(midday.dt * 1000),
      min: Math.min(...temps), max: Math.max(...temps),
      condition: weather.main || 'Clear',
      description: weather.description || 'Нет описания',
      icon: weather.icon || ''
    };
  });
}

function renderCurrentWeather(data) {
  updateText('#city-name', data.country ? `${data.name}, ${data.country}` : data.name);
  updateText('#current-date', formatDate(new Date(), {
    weekday: 'long', day: 'numeric', month: 'long'
  }));
  updateText('#current-temp', formatTemperature(data.temp));
  updateText('#feels-like', `Ощущается как ${formatTemperature(data.feels)}`);
  updateText('#weather-description', data.description);
  updateText('#humidity', `${round(data.humidity)}%`);
  updateText('#wind', `${Number(data.wind).toLocaleString('ru-RU')} м/с`);
  updateText('#pressure', `${round(data.pressure)} гПа`);
  updateText('#clouds', `${round(data.clouds)}%`);
  $('#weather-icon').textContent = weatherEmoji(data.condition, data.icon);
  applyWeatherBackground(data.condition);
}

function renderForecast(days) {
  forecastList.replaceChildren();

  if (!days || days.length === 0) {
    const message = document.createElement('div');
    message.className = 'forecast-loading';
    message.textContent = 'Прогноз пока недоступен.';
    forecastList.appendChild(message);
    return;
  }

  days.forEach((day, index) => {
    const card = document.createElement('article');
    card.className = 'forecast-card';
    card.style.animationDelay = `${index * 65}ms`;

    const title = document.createElement('span');
    title.className = 'forecast-day';
    title.textContent = formatDate(day.date, { weekday: 'short' });

    const dateLabel = document.createElement('span');
    dateLabel.className = 'forecast-description';
    dateLabel.textContent = formatDate(day.date, { day: 'numeric', month: 'short' });

    const weatherIcon = document.createElement('span');
    weatherIcon.className = 'forecast-icon';
    weatherIcon.setAttribute('aria-hidden', 'true');
    weatherIcon.textContent = weatherEmoji(day.condition, day.icon);

    const temperatures = document.createElement('div');
    temperatures.className = 'forecast-temps';

    const high = document.createElement('span');
    high.textContent = formatTemperature(day.max);
    const low = document.createElement('span');
    low.className = 'forecast-low';
    low.textContent = formatTemperature(day.min);
    temperatures.append(high, low);

    const description = document.createElement('span');
    description.className = 'forecast-description';
    description.textContent = day.description;

    card.append(title, dateLabel, weatherIcon, temperatures, description);
    forecastList.appendChild(card);
  });
}

async function searchWeather(city) {
  const trimmedCity = city.trim();

  if (!trimmedCity) {
    setStatus('Введите название города.', true);
    cityInput.focus();
    return;
  }
  if (trimmedCity.length > 100) {
    setStatus('Название города слишком длинное.', true);
    return;
  }

  const currentRequestId = ++requestId;
  setLoading(true);
  setStatus('');

  forecastList.replaceChildren();
  const loadingMessage = document.createElement('div');
  loadingMessage.className = 'forecast-loading';
  loadingMessage.textContent = 'Получаем прогноз погоды...';
  forecastList.appendChild(loadingMessage);

  try {
    let data;
    let forecast;

    if (API_KEY.trim()) {
      data = await fetchRealWeather(trimmedCity);
      forecast = data.forecast;
      updateText('#data-source', 'Данные: OpenWeatherMap');
    } else {
      data = makeDemoWeather(trimmedCity);
      forecast = renderDemoForecast(data);
      updateText('#data-source', 'Демо-данные · добавь API-ключ для реальной погоды');
    }

    if (currentRequestId !== requestId) return;

    renderCurrentWeather(data);
    renderForecast(forecast);

    if (!API_KEY.trim()) {
      const aliases = { 'бишкек': 'bishkek', 'лондон': 'london', 'токио': 'tokyo', 'дубай': 'dubai' };
      const key = trimmedCity.toLocaleLowerCase('ru-RU');
      const isKnown = Boolean(DEMO_CITIES[aliases[key] || key]);
      setStatus(isKnown
        ? 'Демонстрационный режим: показаны примерные значения.'
        : 'Демо-режим: город не найден в примерах, показаны условные данные.');
    } else {
      setStatus('');
    }
  } catch (error) {
    if (currentRequestId !== requestId) return;
    console.error('Weather App:', error);
    setStatus(
      error instanceof TypeError
        ? 'Не удалось подключиться. Проверь интернет и попробуй снова.'
        : error.message || 'Не удалось загрузить погоду.',
      true
    );
    forecastList.replaceChildren();
    const message = document.createElement('div');
    message.className = 'forecast-loading';
    message.textContent = 'Не удалось загрузить прогноз.';
    forecastList.appendChild(message);
  } finally {
    if (currentRequestId === requestId) setLoading(false);
  }
}

form.addEventListener('submit', event => {
  event.preventDefault();
  searchWeather(cityInput.value);
});

document.querySelectorAll('.city-chip').forEach(button => {
  button.addEventListener('click', () => {
    const city = button.dataset.city;
    cityInput.value = city;
    searchWeather(city);
  });
});

searchWeather('Bishkek');
