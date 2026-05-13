function pad2(n) {
  return n < 10 ? `0${n}` : `${n}`
}

function formatDate(d) {
  const year = d.getFullYear()
  const month = pad2(d.getMonth() + 1)
  const day = pad2(d.getDate())
  return `${year}-${month}-${day}`
}

function genHourlySlots(startHour = 8, endHour = 22) {
  const slots = []
  for (let h = startHour; h < endHour; h++) {
    const s = `${pad2(h)}:00-${pad2(h + 1)}:00`
    slots.push(s)
  }
  return slots
}

module.exports = {
  formatDate,
  genHourlySlots
}
