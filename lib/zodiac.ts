// Month and day suffice for the standard Western sun-sign calendar.
export const months = [
  { name: "January", days: 31, from: 20, sign: "Aquarius" },
  { name: "February", days: 29, from: 19, sign: "Pisces" },
  { name: "March", days: 31, from: 21, sign: "Aries" },
  { name: "April", days: 30, from: 20, sign: "Taurus" },
  { name: "May", days: 31, from: 21, sign: "Gemini" },
  { name: "June", days: 30, from: 21, sign: "Cancer" },
  { name: "July", days: 31, from: 23, sign: "Leo" },
  { name: "August", days: 31, from: 23, sign: "Virgo" },
  { name: "September", days: 30, from: 23, sign: "Libra" },
  { name: "October", days: 31, from: 23, sign: "Scorpio" },
  { name: "November", days: 30, from: 22, sign: "Sagittarius" },
  { name: "December", days: 31, from: 22, sign: "Capricorn" },
] as const;

export function zodiacSign(month: number, day: number) {
  const current = months[month - 1];
  if (!current || !Number.isInteger(day) || day < 1 || day > current.days) return "";
  const previous = months[(month + 10) % 12];
  return day >= current.from ? current.sign : previous.sign;
}
