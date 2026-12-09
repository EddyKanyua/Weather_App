const form = document.getElementById('searchForm');
const cityInput = document.getElementById('cityInput');
const statusEl = document.getElementById('status');
const weatherEl = document.getElementById('weather');

const WEATHER_CODES = {
    0: ['☀️', 'Clear sky'],
    1: ['🌤️', 'Mostly clear'],
    2: ['🌥️', 'Partly cloudy'],
    3: ['☁️', 'Overcast'],
    45: ['🌫️', 'Fog'], 48: ['🌫️', 'Fog'],
    51: ['🌦️', 'Light drizzle'], 53: ['🌦️','Drizzle'], 55:['🌦️','Heavy drizzle'],
    61: ['🌧️','Light rain'], 63: ['🌧️','Moderate rain'], 65: ['🌧️',' rain'],
    71: ['🌨️','Light snow'], 73: ['🌨️','Light snow'], 75: ['🌨️','Light snow'],
    80: ['🌦️','Rain showers'], 81: ['🌧️','Rain showers'], 82: ['⛈️','Violent showers'],
    95: ['⛈️','Thunderstorm'], 96: ['⛈️','Thunderstorm, hail'], 99: ['⛈️','Thunderstorm, hail']
};

function describe(code) {
    return WEATHER_CODES[code] || ['🌡️', 'unknown'];
}

const round = (n) => Math.round(n);
const deg = (n) => `${round(n)}°`;

function showStatus(message, isError = false) {
    statusEl.textContent = message;
    statusEl.classList.toggle('error', isError);
}

async function findCity(name) {
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=1`;
    const res = await fetch(url);
    if(!res.ok) throw new Error('Could not reach the server service');
    const data = await res.json();
    if(!data.results || data.results.length === 0 ) throw new Error(`No city Found for '${name}'.`);
    return data.results[0];
}

async function getWeather(lat, lon) {
    const url = 
    'https://api.open-meteo.com/v1/forecast'+
    `?latitude=${lat}&longitude=${lon}`+
    '&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m'+
    '&hourly=temperature_2m,weather_code'+
    '&daily=weather_code,temperature_2m_max,temperature_2m_min'+
    '&timezone=auto&forecast_days=6';

  const res = await fetch(url);
  if(!res.ok) throw new Error('Could not load the weather.');
  return res.json();  
}

function showWeather(city, data){
    const cur = data.current;
    const [icon, text] = describe(cur.weather_code);

    document.getElementById('place').textContent = `📍 ${city.name}, ${city.country || ''}`;
    document.getElementById('icon').textContent = icon;
    document.getElementById('temp').textContent = deg(cur.temperature_2m);
    document.getElementById('condition').textContent = text;
    document.getElementById('hilo').textContent = 
    `H: ${deg(data.daily.temperature_2m_max[0])} L: ${deg(data.daily.temperature_2m_min[0])}`;
    document.getElementById('humidity').textContent = `${cur.relative_humidity_2m}%`;
    document.getElementById('wind').textContent = `${round(cur.wind_speed_10m)} km/h`;
    document.getElementById('feels').textContent = deg(cur.apparent_temperature);
    
    const nowHour = cur.time.slice(0, 13) + ':00';
    let start = data.hourly.time.findIndex((t) => t >= nowHour);
    if(start === -1) start = 0 ;
    const hourlyEl = document.getElementById('hourly');
    hourlyEl.innerHTML = '';
    for (let i = start; i < start + 6 && i < data.hourly.time.length; i++) {
        const label = i === start ? 'Now' : data.hourly.time[i].slice(11, 16);
        const box = document.createElement('div');
        box.className = 'hour';
        box.innerHTML = `<div>${label}</div><div>${describe(data.hourly.weather_code[i])[0]}</div><b>${deg(data.hourly.temperature_2m[i])}</b>`;
        hourlyEl.appendChild(box);
    }
    const dailyEl = document.getElementById("daily");
    dailyEl.innerHTML = "";
 
    for (let i = 1; i < data.daily.time.length; i++) {
      const dayName = new Date(data.daily.time[i] + "T12:00").toLocaleDateString("en-US", { weekday: "long" });
      const row = document.createElement("div");
      row.className = "day";
      row.innerHTML =
      `<span class="name">${dayName}</span>` +
      `<span>${describe(data.daily.weather_code[i])[0]}</span>` +
      `<span class="temps"><b>${deg(data.daily.temperature_2m_max[i])}</b> / ${deg(data.daily.temperature_2m_min[i])}</span>`;
    dailyEl.appendChild(row);
  }
     weatherEl.classList.remove("hidden");
}

async function search(name) {
  showStatus("Loading...");
  weatherEl.classList.add("hidden");
  try {
    const city = await findCity(name);                         
    const data = await getWeather(city.latitude, city.longitude);
    showWeather(city, data);
    showStatus("");
    localStorage.setItem("lastCity", name);         
  } catch (err) {
    showStatus(err.message, true);                            
  }
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const name = cityInput.value.trim();
  if (name) search(name);
});

const themeBtn = document.getElementById("themeToggle");
function setTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  themeBtn.textContent = theme === "dark" ? "☀️" : "🌙";
  localStorage.setItem("theme", theme);
}
const saved = localStorage.getItem("theme");
const systemDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
setTheme(saved || (systemDark ? "dark" : "light"));
themeBtn.addEventListener("click", () => {
  setTheme(document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark");
});

const first = localStorage.getItem("lastCity") || "London";
cityInput.value = first;
search(first);