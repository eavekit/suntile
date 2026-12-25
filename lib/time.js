// 网站自己的时区：data/site.yml 的 timezone，没写就是北京时间。不看生成的机器和访客的电脑在哪
export const HOME = 'Asia/Shanghai'
export const zoneOf = config => {
  const zone = config?.timezone ?? HOME
  try { if (!/^[a-z]/i.test(zone)) throw 0; new Intl.DateTimeFormat('en', { timeZone: zone }) } catch { throw new Error('data/site.yml：timezone 要写成 Asia/Shanghai 这样的名字') }
  return zone
}
// 那里现在几号几点，2026-01-31 08:00:00
export const clock = (zone = HOME, now = Date.now()) => new Date(now).toLocaleString('sv', { timeZone: zone })
export const today = (zone, now) => clock(zone, now).slice(0, 10)

const offset = (zone, now) => new Intl.DateTimeFormat('en', { timeZone: zone, timeZoneName: 'longOffset' }).formatToParts(now).find(one => one.type === 'timeZoneName').value.slice(3) || '+00:00'
// 那里的某天某刻，带上时差：2026-01-31T08:00:00+08:00。有夏令时的地方，时差按那一天的算
export const at = (day, time = '00:00:00', zone = HOME) => {
  const near = Date.parse(`${day}T${time}Z`) || Date.parse(`${day}T00:00Z`) || 0
  return `${day}T${time}${offset(zone, Date.parse(new Date(near).toISOString().replace('Z', offset(zone, near))))}`
}
