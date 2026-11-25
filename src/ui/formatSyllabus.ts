// Syllabus numbers as a short badge: [12, 13, 14] → "12–14", [5] → "05"
export function formatSyllabus(nums: number[]) {
  const pad = (n: number) => String(n).padStart(2, '0')
  const first = Math.min(...nums)
  const last = Math.max(...nums)
  return first === last ? pad(first) : `${pad(first)}–${pad(last)}`
}
