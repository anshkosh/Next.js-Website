export function countLabel(count: number, singular: string, plural = `${singular}s`) {
  return `${count} ${Math.abs(count) === 1 ? singular : plural}`;
}
