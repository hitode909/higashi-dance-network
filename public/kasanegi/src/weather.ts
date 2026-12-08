import * as $ from "jquery";
import { getPrefectureId } from "./prefectures";

interface City {
  id: string;
  name: string;
  lat: number;
  lon: number;
};

const Cities = require('./cities.json') as City[];

interface Report {
  date: string;
  description: string;
  min: number
  max: number;
}

interface RawWeather {
  id: number;
  main: string;
  description: string;
  icon: string;
}
interface RawDailyReport {
  dt: number;
  temp: {
    max: number;
    min: number;
  }
  weather: RawWeather[];
};
  interface RawReport {
    daily: RawDailyReport[];
  };

export class Weather {
  readonly newCities = Cities;

  public getLastCityName() {
    return localStorage.getItem('pref_name');
  }

  public setLastCityName(city_code: string): void {
    return localStorage.setItem('pref_name', city_code);
  }

  public async getCurrentPosition(): Promise<GeolocationPosition> {
    return new Promise((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 10000 });
    })
  }

  public async getCurrentCity(): Promise<City> {
    const position = await this.getCurrentPosition();

    const lat = position.coords.latitude;
    const lon = position.coords.longitude;
    return await this.getCityFromLatLon(lat, lon);
  }

  public getLastPageId(): string {
    return localStorage.getItem('last_page_id') || 'main';
  }

  public setLastPageId(last_page_id: string) {
    return localStorage.setItem('last_page_id', last_page_id);
  }

  public async getCityFromLatLon(lat: number, lon: number): Promise<City> {
    const id = await getPrefectureId(lat, lon);
    const city = Cities.find(candidate => candidate.id === id);
    if (!city) {
      throw new Error('Could not determine a prefecture for the current location');
    }
    return city;
  }

  public getCityByCityName(name: string): City | undefined {
    return Cities.find(c => c.name === name);
  }

  // 最新の天気を返します．今日か明日．
  // return: { date description min max }
  public async getWeatherReportForCity(city: City): Promise<Report> {

    const data = await $.ajax({
      type: 'GET',
      url: `/weather?lat=${city.lat}&lon=${city.lon}`,
      dataType: 'json',
    }) as RawReport;

    let day = (new Date()).getHours() < 18 ? data.daily[0] : data.daily[1];

    return {
      date: new Date(day.dt * 1000).toLocaleDateString(),
      description: day.weather[0].description,
      min: day.temp.min,
      max: day.temp.max,
    };
  }
}
