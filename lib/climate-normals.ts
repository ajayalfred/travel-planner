// Monthly climate normals from the WMO World Weather Information Service.
// January to December: average daily low and high (°C), then wet days per month.
// A wet day follows the reporting station's precipitation threshold.
export type ClimateStation = {
  names: string[];
  zone: string;
  id: number;
  period: string;
  months: [lowC: number, highC: number, wetDays: number][];
};
export const stations: ClimateStation[] = [
  {
    names: ["San Francisco", "San Francisco, California"],
    zone: "America/Los_Angeles",
    id: 272,
    period: "1981–2010",
    months: [
      [7.6, 13.8, 11.7],
      [8.6, 15.7, 11.1],
      [9.2, 16.6, 11.0],
      [9.6, 17.3, 6.5],
      [10.6, 17.9, 3.8],
      [11.6, 19.1, 1.5],
      [12.3, 19.2, 0.3],
      [12.8, 20.1, 1.0],
      [12.8, 21.2, 1.7],
      [12.1, 20.7, 3.9],
      [10.1, 17.3, 8.9],
      [7.8, 13.9, 11.6],
    ],
  },
  {
    names: [
      "Ho Chi Minh City",
      "Ho Chi Minh",
      "Saigon",
      "Hồ Chí Minh City",
      "Thành phố Hồ Chí Minh",
    ],
    zone: "Asia/Ho_Chi_Minh",
    id: 309,
    period: "1991–2020",
    months: [
      [23.4, 32.0, 2.0],
      [23.1, 32.7, 1.0],
      [24.9, 33.6, 1.0],
      [26.4, 34.5, 4.0],
      [26.4, 34.9, 13.0],
      [25.5, 33.5, 16.0],
      [25.2, 33.0, 19.0],
      [25.1, 32.9, 17.0],
      [25.0, 32.6, 18.0],
      [25.0, 32.3, 16.0],
      [24.9, 32.4, 9.0],
      [23.9, 31.6, 5.0],
    ],
  },
  {
    names: ["Hong Kong", "Hong Kong SAR"],
    zone: "Asia/Hong_Kong",
    id: 1,
    period: "1991–2020",
    months: [
      [14.6, 18.7, 5.7],
      [15.3, 19.4, 8.0],
      [17.6, 21.9, 10.5],
      [21.1, 25.6, 11.4],
      [24.5, 28.8, 15.4],
      [26.5, 30.7, 19.3],
      [26.9, 31.6, 18.4],
      [26.7, 31.3, 17.5],
      [26.1, 30.5, 14.9],
      [23.9, 28.1, 7.8],
      [20.3, 24.5, 5.7],
      [16.2, 20.4, 5.3],
    ],
  },
  {
    names: ["Osaka", "Osaka City"],
    zone: "Asia/Tokyo",
    id: 184,
    period: "1991–2020",
    months: [
      [3.0, 9.7, 5.6],
      [3.2, 10.5, 6.3],
      [6.0, 14.2, 9.1],
      [10.9, 19.9, 9.2],
      [16.0, 24.9, 9.5],
      [20.3, 28.0, 11.3],
      [24.6, 31.8, 10.0],
      [25.8, 33.7, 7.2],
      [21.9, 29.5, 9.5],
      [16.0, 23.7, 8.3],
      [10.2, 17.8, 6.2],
      [5.3, 12.3, 6.1],
    ],
  },
  {
    names: ["Tokyo"],
    zone: "Asia/Tokyo",
    id: 183,
    period: "1991–2020",
    months: [
      [1.2, 9.8, 4.5],
      [2.1, 10.9, 5.2],
      [5.0, 14.2, 9.2],
      [9.8, 19.4, 9.5],
      [14.6, 23.6, 10.1],
      [18.5, 26.1, 11.6],
      [22.4, 29.9, 10.5],
      [23.5, 31.3, 7.9],
      [20.3, 27.5, 11.0],
      [14.8, 22.0, 10.5],
      [8.8, 16.7, 7.4],
      [3.8, 12.0, 5.2],
    ],
  },
];
