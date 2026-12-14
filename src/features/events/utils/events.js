export function isValidEventRange(start, end) {
  const startTime = new Date(start).getTime();
  const endTime = new Date(end).getTime();
  return Number.isFinite(startTime) && Number.isFinite(endTime) && endTime >= startTime;
}

export function rsvpCount(event, status) {
  return event.guests.filter((guest) => guest.rsvp === status).length;
}

export function expenseTotal(event) {
  return event.expenses.reduce((total, expense) => total + Number(expense.amount || 0), 0);
}

export function contributionTotal(event) {
  return event.contributions.reduce((total, contribution) => total + Number(contribution.amount || 0), 0);
}

export function taskProgress(event) {
  return event.tasks.length ? Math.round((event.tasks.filter((task) => task.done).length / event.tasks.length) * 100) : 0;
}

export function castPollVote(poll, optionId, memberId) {
  if (poll.closed || poll.voterIds.includes(memberId) || !poll.options.some((option) => option.id === optionId)) return poll;
  return { ...poll, voterIds: [...poll.voterIds, memberId], options: poll.options.map((option) => option.id === optionId ? { ...option, votes: [...option.votes, memberId] } : option) };
}
export const EVENT_CATEGORIES = ["birthday", "wedding", "anniversary", "gathering", "religious", "trip", "meeting", "other"];
