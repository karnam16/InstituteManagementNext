export function isPaymentDue(joiningDate, lastPaidDate) {
  const baseDate = lastPaidDate
    ? new Date(lastPaidDate)
    : new Date(joiningDate)

  const nextDueDate = new Date(baseDate)
  nextDueDate.setMonth(nextDueDate.getMonth() + 1)

  const today = new Date()

  return today >= nextDueDate
}
