import crypto from 'crypto';

/**
 * Generate a readable unique registration code, e.g. REG-8A4F2C91.
 */
export function generateRegistrationCode(prefix = 'REG') {
  const token = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `${prefix}-${token}`;
}

/**
 * Compute whether public registrations are currently open and remaining seat counts.
 */
export function computeRegistrationAvailability(event, categories = [], now = new Date()) {
  const mappedCategories = categories.map((cat) => {
    const remaining = Math.max(0, (cat.quantity || 0) - (cat.bookedCount || 0));
    return {
      _id: cat._id,
      name: cat.name,
      description: cat.description || '',
      quantity: cat.quantity,
      bookedCount: cat.bookedCount || 0,
      remainingSeats: remaining,
    };
  });

  const totalBooked = mappedCategories.reduce((sum, c) => sum + c.bookedCount, 0);
  const categoryRemainingSum = mappedCategories.reduce((sum, c) => sum + c.remainingSeats, 0);
  const eventCapRemaining = Math.max(0, (event.maxCapacity || 0) - totalBooked);
  const overallRemainingSeats = Math.min(categoryRemainingSum, eventCapRemaining);

  let isOpen = true;
  let closedReason = '';
  let closedMessage = '';

  if (event.status === 'cancelled') {
    isOpen = false;
    closedReason = 'cancelled';
    closedMessage = 'This event has been cancelled by the organizer.';
  } else if (event.status === 'closed') {
    isOpen = false;
    closedReason = 'closed';
    closedMessage = 'Registrations have been closed by the organizer.';
  } else if (event.status !== 'published') {
    isOpen = false;
    closedReason = 'unpublished';
    closedMessage = 'This event is not currently accepting registrations.';
  } else if (event.regStartDate && now < new Date(event.regStartDate)) {
    isOpen = false;
    closedReason = 'not_started';
    closedMessage = `Registrations open on ${new Date(event.regStartDate).toLocaleString('en-IN')}.`;
  } else if (event.regEndDate && now > new Date(event.regEndDate)) {
    isOpen = false;
    closedReason = 'expired';
    closedMessage = 'Registration deadline has passed.';
  } else if (overallRemainingSeats <= 0) {
    isOpen = false;
    closedReason = 'sold_out';
    closedMessage = 'All seats are sold out!';
  }

  return {
    isOpen,
    closedReason,
    closedMessage,
    totalBooked,
    overallRemainingSeats,
    categories: mappedCategories,
  };
}
