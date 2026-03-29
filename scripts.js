const searchForm = document.getElementById("searchForm");
const locationInput = document.getElementById("locationInput");
const locationBtn = document.getElementById("locationBtn");
const statusMessage = document.getElementById("statusMessage");
const weatherPanel = document.getElementById("weatherPanel");

const locationName = document.getElementById("locationName");
const weatherDescription = document.getElementById("weatherDescription");
const weatherIcon = document.getElementById("weatherIcon");
const temperature = document.getElementById("temperature");
const feelsLike = document.getElementById("feelsLike");
const windSpeed = document.getElementById("windSpeed");
const humidity = document.getElementById("humidity");
const dayNight = document.getElementById("dayNight");

const weatherCodeMap = {
  0: { label: "Clear sky", icon: "SUN" },
  1: { label: "Mainly clear", icon: "SUN" },
  2: { label: "Partly cloudy", icon: "CLOUD" },
  3: { label: "Overcast", icon: "CLOUD" },
  45: { label: "Fog", icon: "FOG" },
  48: { label: "Depositing rime fog", icon: "FOG" },
  51: { label: "Light drizzle", icon: "RAIN" },
  53: { label: "Moderate drizzle", icon: "RAIN" },
  55: { label: "Dense drizzle", icon: "RAIN" },
  56: { label: "Light freezing drizzle", icon: "SLEET" },
  57: { label: "Dense freezing drizzle", icon: "SLEET" },
  61: { label: "Slight rain", icon: "RAIN" },
  63: { label: "Moderate rain", icon: "RAIN" },
  65: { label: "Heavy rain", icon: "STORM" },
  66: { label: "Light freezing rain", icon: "SLEET" },
  67: { label: "Heavy freezing rain", icon: "SLEET" },
  71: { label: "Slight snow fall", icon: "SNOW" },
  73: { label: "Moderate snow fall", icon: "SNOW" },
  75: { label: "Heavy snow fall", icon: "SNOW" },
  77: { label: "Snow grains", icon: "SNOW" },
  80: { label: "Slight rain showers", icon: "RAIN" },
  81: { label: "Moderate rain showers", icon: "RAIN" },
  82: { label: "Violent rain showers", icon: "STORM" },
  85: { label: "Slight snow showers", icon: "SNOW" },
  86: { label: "Heavy snow showers", icon: "SNOW" },
  95: { label: "Thunderstorm", icon: "STORM" },
  96: { label: "Thunderstorm with slight hail", icon: "STORM" },
  99: { label: "Thunderstorm with heavy hail", icon: "STORM" },
};

function setStatus(message, isError = false) {
  statusMessage.textContent = message;
  statusMessage.style.color = isError ? "#ffd6d6" : "";
}

function showWeather(data) {
  const weatherInfo = weatherCodeMap[data.weathercode] ?? {
    label: "Weather unavailable",
    icon: "N/A",
  };

  locationName.textContent = data.place;
  weatherDescription.textContent = weatherInfo.label;
  weatherIcon.textContent = weatherInfo.icon;
  temperature.textContent = `${Math.round(data.temperature)} C`;
  feelsLike.textContent = `${Math.round(data.feelsLike)} C`;
  windSpeed.textContent = `${Math.round(data.windSpeed)} km/h`;
  humidity.textContent = `${Math.round(data.humidity)}%`;
  dayNight.textContent = data.isDay ? "Day" : "Night";

  weatherPanel.classList.remove("hidden");
}

async function fetchWeatherByCoordinates(latitude, longitude, placeLabel) {
  setStatus("Fetching latest weather...");

  try {
    const response = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,apparent_temperature,relative_humidity_2m,is_day,weather_code,wind_speed_10m&timezone=auto`
    );

    if (!response.ok) {
      throw new Error("Unable to fetch weather data.");
    }

    const data = await response.json();
    const current = data.current;

    showWeather({
      place: placeLabel,
      temperature: current.temperature_2m,
      feelsLike: current.apparent_temperature,
      humidity: current.relative_humidity_2m,
      isDay: current.is_day === 1,
      weathercode: current.weather_code,
      windSpeed: current.wind_speed_10m,
    });

    setStatus(`Weather updated for ${placeLabel}.`);
  } catch (error) {
    weatherPanel.classList.add("hidden");
    setStatus(error.message || "Something went wrong while fetching weather.", true);
  }
}

async function fetchWeatherByCity(city) {
  setStatus("Searching for location...");

  try {
    const response = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`
    );

    if (!response.ok) {
      throw new Error("Unable to find that location.");
    }

    const data = await response.json();
    const result = data.results?.[0];

    if (!result) {
      throw new Error("No matching city found. Try a different search.");
    }

    const placeLabel = [result.name, result.admin1, result.country].filter(Boolean).join(", ");
    await fetchWeatherByCoordinates(result.latitude, result.longitude, placeLabel);
  } catch (error) {
    weatherPanel.classList.add("hidden");
    setStatus(error.message || "Unable to search for this city.", true);
  }
}

function fetchWeatherByCurrentLocation() {
  if (!navigator.geolocation) {
    setStatus("Geolocation is not supported in this browser.", true);
    return;
  }

  setStatus("Getting your current location...");

  navigator.geolocation.getCurrentPosition(
    async (position) => {
      const { latitude, longitude } = position.coords;
      await fetchWeatherByCoordinates(latitude, longitude, "Your Current Location");
    },
    () => {
      setStatus("Location access was denied. Please search by city instead.", true);
    }
  );
}

searchForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const city = locationInput.value.trim();

  if (!city) {
    setStatus("Please enter a city name.", true);
    return;
  }

  await fetchWeatherByCity(city);
});

locationBtn.addEventListener("click", fetchWeatherByCurrentLocation);
