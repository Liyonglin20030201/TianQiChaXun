class WeatherApp {
  constructor() {
    this.currentCity = null;
    this.favoriteCities = this.loadFavoriteCities();
    this.initElements();
    this.initEventListeners();
    this.loadFavoriteCitiesToSelect();
  }

  initElements() {
    this.cityInput = document.getElementById('cityInput');
    this.searchBtn = document.getElementById('searchBtn');
    this.favoriteBtn = document.getElementById('favoriteBtn');
    this.favoriteSelect = document.getElementById('favoriteCities');
    this.loading = document.getElementById('loading');
    this.errorMessage = document.getElementById('errorMessage');
    this.errorText = document.getElementById('errorText');
    this.weatherInfo = document.getElementById('weatherInfo');
    this.forecastCards = document.getElementById('forecastCards');
    this.scrollLeftBtn = document.getElementById('scrollLeft');
    this.scrollRightBtn = document.getElementById('scrollRight');
    this.appContainer = document.getElementById('appContainer');
  }

  initEventListeners() {
    this.searchBtn.addEventListener('click', () => this.searchWeather());
    this.cityInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') {
        this.searchWeather();
      }
    });
    this.favoriteBtn.addEventListener('click', () => this.toggleFavorite());
    this.favoriteSelect.addEventListener('change', (e) => {
      if (e.target.value) {
        this.cityInput.value = e.target.value;
        this.searchWeather();
        e.target.value = '';
      }
    });
    this.scrollLeftBtn.addEventListener('click', () => this.scrollForecast('left'));
    this.scrollRightBtn.addEventListener('click', () => this.scrollForecast('right'));
  }

  loadFavoriteCities() {
    const stored = localStorage.getItem('favoriteCities');
    return stored ? JSON.parse(stored) : [];
  }

  saveFavoriteCities() {
    localStorage.setItem('favoriteCities', JSON.stringify(this.favoriteCities));
  }

  loadFavoriteCitiesToSelect() {
    this.favoriteSelect.innerHTML = '<option value="">收藏城市</option>';
    this.favoriteCities.forEach(city => {
      const option = document.createElement('option');
      option.value = city;
      option.textContent = city;
      this.favoriteSelect.appendChild(option);
    });
  }

  toggleFavorite() {
    if (!this.currentCity) return;

    const index = this.favoriteCities.indexOf(this.currentCity);
    if (index > -1) {
      this.favoriteCities.splice(index, 1);
      this.favoriteBtn.classList.remove('favorited');
      this.favoriteBtn.textContent = '☆';
    } else {
      this.favoriteCities.push(this.currentCity);
      this.favoriteBtn.classList.add('favorited');
      this.favoriteBtn.textContent = '★';
    }

    this.saveFavoriteCities();
    this.loadFavoriteCitiesToSelect();
  }

  updateFavoriteButtonState() {
    if (!this.currentCity) {
      this.favoriteBtn.classList.remove('favorited');
      this.favoriteBtn.textContent = '☆';
      return;
    }

    const isFavorited = this.favoriteCities.includes(this.currentCity);
    if (isFavorited) {
      this.favoriteBtn.classList.add('favorited');
      this.favoriteBtn.textContent = '★';
    } else {
      this.favoriteBtn.classList.remove('favorited');
      this.favoriteBtn.textContent = '☆';
    }
  }

  showLoading() {
    this.loading.style.display = 'block';
    this.weatherInfo.style.display = 'none';
    this.errorMessage.style.display = 'none';
  }

  hideLoading() {
    this.loading.style.display = 'none';
  }

  showError(message) {
    this.hideLoading();
    this.errorMessage.style.display = 'block';
    this.errorText.textContent = message;
    this.weatherInfo.style.display = 'none';
  }

  showWeather() {
    this.hideLoading();
    this.errorMessage.style.display = 'none';
    this.weatherInfo.style.display = 'grid';
  }

  async searchWeather() {
    const city = this.cityInput.value.trim();
    if (!city) {
      this.showError('请输入城市名称');
      return;
    }

    this.showLoading();

    try {
      const [currentData, forecastData] = await Promise.all([
        this.fetchCurrentWeather(city),
        this.fetchForecast(city)
      ]);

      this.currentCity = currentData.city;
      this.updateFavoriteButtonState();
      this.displayCurrentWeather(currentData);
      this.displayForecast(forecastData.forecasts);
      this.updateBackground(currentData);
      this.generateTravelAdvice(currentData);
      this.showWeather();
    } catch (error) {
      this.showError(error.message || '获取天气数据失败');
    }
  }

  async fetchCurrentWeather(city) {
    const response = await fetch(`/api/weather/current?city=${encodeURIComponent(city)}`);
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || '获取天气数据失败');
    }

    return await response.json();
  }

  async fetchForecast(city) {
    const response = await fetch(`/api/weather/forecast?city=${encodeURIComponent(city)}`);
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || '获取天气预报失败');
    }

    return await response.json();
  }

  displayCurrentWeather(data) {
    document.getElementById('cityName').textContent = `${data.city}, ${data.country}`;
    document.getElementById('weatherDescription').textContent = data.weather.description;
    document.getElementById('weatherIcon').src = `https://openweathermap.org/img/wn/${data.weather.icon}@2x.png`;
    document.getElementById('currentTemp').textContent = Math.round(data.temperature.current);
    document.getElementById('feelsLike').textContent = Math.round(data.temperature.feels_like);
    document.getElementById('humidity').textContent = data.humidity;
    document.getElementById('windSpeed').textContent = data.wind.speed.toFixed(1);
    document.getElementById('pressure').textContent = data.pressure;
    document.getElementById('visibility').textContent = (data.visibility / 1000).toFixed(1);
  }

  displayForecast(forecasts) {
    this.forecastCards.innerHTML = '';

    forecasts.forEach(forecast => {
      const card = document.createElement('div');
      card.className = 'forecast-card';
      card.innerHTML = `
        <div class="forecast-date">${forecast.date}</div>
        <div class="forecast-icon">
          <img src="https://openweathermap.org/img/wn/${forecast.weather.icon}@2x.png" alt="${forecast.weather.description}">
        </div>
        <div class="forecast-temp">
          <span>${Math.round(forecast.temperature.max)}°</span> / ${Math.round(forecast.temperature.min)}°
        </div>
        <div class="forecast-desc">${forecast.weather.description}</div>
        <div class="forecast-details">
          <span>💧${forecast.humidity}%</span>
          <span>💨${forecast.wind.speed.toFixed(1)}m/s</span>
        </div>
      `;
      this.forecastCards.appendChild(card);
    });

    this.updateScrollButtons();
  }

  scrollForecast(direction) {
    const scrollAmount = 200;
    if (direction === 'left') {
      this.forecastCards.scrollBy({ left: -scrollAmount, behavior: 'smooth' });
    } else {
      this.forecastCards.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }

    setTimeout(() => this.updateScrollButtons(), 300);
  }

  updateScrollButtons() {
    const { scrollLeft, scrollWidth, clientWidth } = this.forecastCards;
    this.scrollLeftBtn.disabled = scrollLeft <= 0;
    this.scrollRightBtn.disabled = scrollLeft >= scrollWidth - clientWidth - 10;
  }

  updateBackground(data) {
    const weatherMain = data.weather.main.toLowerCase();
    const hour = new Date().getHours();
    const isNight = hour < 6 || hour >= 18;
    const timeOfDay = isNight ? 'night' : 'day';

    let weatherType = 'default';
    
    if (weatherMain.includes('rain') || weatherMain.includes('drizzle')) {
      weatherType = 'rainy';
    } else if (weatherMain.includes('snow')) {
      weatherType = 'snowy';
    } else if (weatherMain.includes('cloud')) {
      weatherType = 'cloudy';
    } else if (weatherMain.includes('clear') || weatherMain.includes('sun')) {
      weatherType = 'sunny';
    }

    const className = `weather-${weatherType}-${timeOfDay}`;
    
    this.appContainer.className = 'app-container';
    this.appContainer.classList.add(className);
  }

  generateTravelAdvice(data) {
    const weatherMain = data.weather.main.toLowerCase();
    const temp = data.temperature.current;
    const humidity = data.humidity;
    const windSpeed = data.wind.speed;

    let advice = '';
    let icon = '☀️';

    if (weatherMain.includes('rain') || weatherMain.includes('drizzle')) {
      icon = '🌧️';
      advice = '今天有雨，建议随身携带雨具。路面可能湿滑，请注意交通安全。';
      if (temp < 10) {
        advice += ' 气温较低，请注意保暖。';
      }
    } else if (weatherMain.includes('snow')) {
      icon = '❄️';
      advice = '今天有雪，建议穿着防滑鞋。路面可能结冰，请注意安全。外出时注意保暖，佩戴帽子和手套。';
    } else if (weatherMain.includes('cloud')) {
      icon = '☁️';
      if (humidity > 70) {
        advice = '今天阴天，湿度较高，可能会有闷热感。建议穿着透气衣物。';
      } else {
        advice = '今天阴天，天气较为舒适，适合外出活动。';
      }
    } else if (weatherMain.includes('clear') || weatherMain.includes('sun')) {
      icon = '☀️';
      if (temp > 30) {
        advice = '今天天气晴朗但气温较高，建议避免长时间户外活动。外出时注意防晒，多喝水，谨防中暑。';
      } else if (temp > 20) {
        advice = '今天天气晴朗，气温适宜，非常适合外出活动。建议涂抹防晒霜，注意防晒。';
      } else if (temp > 10) {
        advice = '今天天气晴朗，气温适中，适合外出散步和运动。早晚可能较凉，注意适时增减衣物。';
      } else {
        advice = '今天天气晴朗但气温较低，外出时注意保暖。阳光充足，适合晒太阳。';
      }
    } else if (weatherMain.includes('thunder')) {
      icon = '⛈️';
      advice = '今天可能有雷阵雨，建议尽量减少外出。如需外出，请注意避开高大建筑物和大树，谨防雷击。';
    } else if (weatherMain.includes('fog') || weatherMain.includes('mist')) {
      icon = '🌫️';
      advice = '今天有雾，能见度较低。驾车出行请注意安全，保持车距，开启雾灯。';
    } else {
      icon = '🌤️';
      advice = '今天天气状况一般，建议根据实际气温选择合适的衣物。';
    }

    if (windSpeed > 10) {
      icon = '🌬️';
      advice += ' 今天风力较大，请注意关好门窗，避免在高大建筑物或广告牌下逗留。';
    }

    if (humidity > 80 && temp > 25) {
      advice += ' 湿度较高，体感温度可能更高，注意防暑降温。';
    }

    document.getElementById('adviceIcon').textContent = icon;
    document.getElementById('adviceText').textContent = advice;
  }
}

document.addEventListener('DOMContentLoaded', () => {
  new WeatherApp();
});
