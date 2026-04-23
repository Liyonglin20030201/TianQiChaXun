require('dotenv').config();
const express = require('express');
const axios = require('axios');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const API_KEY = process.env.WEATHER_API_KEY;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.get('/api/weather/current', async (req, res) => {
  try {
    const { city } = req.query;
    
    if (!city) {
      return res.status(400).json({ error: '请提供城市名称' });
    }

    const response = await axios.get(
      `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&appid=${API_KEY}&units=metric&lang=zh_cn`
    );

    const data = response.data;
    
    const result = {
      city: data.name,
      country: data.sys.country,
      weather: {
        main: data.weather[0].main,
        description: data.weather[0].description,
        icon: data.weather[0].icon
      },
      temperature: {
        current: data.main.temp,
        feels_like: data.main.feels_like,
        temp_min: data.main.temp_min,
        temp_max: data.main.temp_max
      },
      humidity: data.main.humidity,
      wind: {
        speed: data.wind.speed,
        deg: data.wind.deg
      },
      pressure: data.main.pressure,
      visibility: data.visibility,
      cloudiness: data.clouds.all,
      sunrise: data.sys.sunrise,
      sunset: data.sys.sunset,
      timezone: data.timezone,
      dt: data.dt
    };

    res.json(result);
  } catch (error) {
    console.error('获取当前天气错误:', error.message);
    if (error.response) {
      if (error.response.status === 404) {
        return res.status(404).json({ error: '未找到该城市，请检查城市名称' });
      }
      return res.status(error.response.status).json({ error: '获取天气数据失败' });
    }
    res.status(500).json({ error: '服务器内部错误' });
  }
});

app.get('/api/weather/forecast', async (req, res) => {
  try {
    const { city } = req.query;
    
    if (!city) {
      return res.status(400).json({ error: '请提供城市名称' });
    }

    const response = await axios.get(
      `https://api.openweathermap.org/data/2.5/forecast?q=${encodeURIComponent(city)}&appid=${API_KEY}&units=metric&lang=zh_cn`
    );

    const data = response.data;
    const forecastList = data.list;
    
    const dailyForecasts = [];
    const today = new Date().toDateString();
    let daysAdded = 0;

    for (let i = 0; i < forecastList.length && daysAdded < 3; i++) {
      const forecast = forecastList[i];
      const forecastDate = new Date(forecast.dt * 1000);
      const forecastDateString = forecastDate.toDateString();

      if (forecastDateString === today) continue;

      const existingForecast = dailyForecasts.find(f => 
        new Date(f.dt * 1000).toDateString() === forecastDateString
      );

      if (!existingForecast) {
        dailyForecasts.push({
          dt: forecast.dt,
          date: forecastDate.toLocaleDateString('zh-CN', { 
            month: 'long', 
            day: 'numeric',
            weekday: 'long'
          }),
          weather: {
            main: forecast.weather[0].main,
            description: forecast.weather[0].description,
            icon: forecast.weather[0].icon
          },
          temperature: {
            min: forecast.main.temp_min,
            max: forecast.main.temp_max
          },
          humidity: forecast.main.humidity,
          wind: {
            speed: forecast.wind.speed
          }
        });
        daysAdded++;
      } else {
        existingForecast.temperature.min = Math.min(
          existingForecast.temperature.min, 
          forecast.main.temp_min
        );
        existingForecast.temperature.max = Math.max(
          existingForecast.temperature.max, 
          forecast.main.temp_max
        );
      }
    }

    res.json({
      city: data.city.name,
      country: data.city.country,
      forecasts: dailyForecasts
    });
  } catch (error) {
    console.error('获取天气预报错误:', error.message);
    if (error.response) {
      if (error.response.status === 404) {
        return res.status(404).json({ error: '未找到该城市，请检查城市名称' });
      }
      return res.status(error.response.status).json({ error: '获取天气预报失败' });
    }
    res.status(500).json({ error: '服务器内部错误' });
  }
});

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`天气查询应用已启动，访问地址: http://localhost:${PORT}`);
  console.log(`请确保已在 .env 文件中配置 WEATHER_API_KEY`);
});
