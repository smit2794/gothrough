// Shared status color, background, and icon styling utility for GoThrough app

export const getBookingStatusStyle = (status) => {
  switch (status) {
    case 'cancelled':
      return {
        bg: '#fee2e2',
        color: '#991b1b',
        border: '#fca5a5',
        label: 'Cancelled',
        icon: '🚫',
      };
    case 'delivered':
      return {
        bg: '#dcfce7',
        color: '#166534',
        border: '#86efac',
        label: 'Delivered',
        icon: '✅',
      };
    case 'unloaded_at_destination':
      return {
        bg: '#f3e8ff',
        color: '#6b21a8',
        border: '#d8b4fe',
        label: 'At Destination Hub',
        icon: '📍',
      };
    case 'reached_destination':
      return {
        bg: '#f3e8ff',
        color: '#6b21a8',
        border: '#d8b4fe',
        label: 'Reached Destination',
        icon: '📍',
      };
    case 'in_transit':
      return {
        bg: '#dbeafe',
        color: '#1e40af',
        border: '#93c5fd',
        label: 'In Transit',
        icon: '🚌',
      };
    case 'loaded_on_bus':
      return {
        bg: '#e0e7ff',
        color: '#3730a3',
        border: '#c7d2fe',
        label: 'Loaded on Bus',
        icon: '🚌',
      };
    case 'dropped_at_origin':
      return {
        bg: '#fef3c7',
        color: '#92400e',
        border: '#fde68a',
        label: 'Dropped at Hub',
        icon: '🏪',
      };
    case 'collected':
      return {
        bg: '#eff6ff',
        color: '#1d4ed8',
        border: '#bfdbfe',
        label: 'Collected',
        icon: '📦',
      };
    case 'waiting_for_pickup':
      return {
        bg: '#fef3c7',
        color: '#92400e',
        border: '#fde68a',
        label: 'Waiting for Pickup',
        icon: '⏳',
      };
    case 'booking_confirmed':
    default:
      return {
        bg: '#f1f5f9',
        color: '#334155',
        border: '#cbd5e1',
        label: status ? status.replace(/_/g, ' ') : 'Confirmed',
        icon: '📝',
      };
  }
};

export const getBusStatusStyle = (status, isCancelled = false) => {
  if (isCancelled) {
    return {
      bg: '#fee2e2',
      color: '#991b1b',
      border: '#fca5a5',
      label: 'Cancelled by Operator',
      icon: '🚫',
    };
  }

  switch (status) {
    case 'completed':
      return {
        bg: '#dcfce7',
        color: '#166534',
        border: '#86efac',
        label: 'Completed',
        icon: '🏁',
      };
    case 'in_progress':
      return {
        bg: '#dbeafe',
        color: '#1e40af',
        border: '#93c5fd',
        label: 'In Progress',
        icon: '🚌',
      };
    case 'scheduled':
    default:
      return {
        bg: '#f1f5f9',
        color: '#334155',
        border: '#cbd5e1',
        label: 'Scheduled',
        icon: '📅',
      };
  }
};

export const getPaymentStatusStyle = (paymentStatus, paymentMethod) => {
  const isPaid = paymentStatus === 'paid';
  const isCash = paymentMethod === 'cash';
  const isUpi = paymentMethod === 'upi';

  if (isPaid) {
    return {
      bg: '#dcfce7',
      color: '#166534',
      border: '#86efac',
      label: isCash ? 'Paid (Cash)' : isUpi ? 'Paid (UPI)' : 'Paid (Online)',
      icon: isCash ? '💵' : isUpi ? '📱' : '💳',
    };
  }

  if (isCash) {
    return {
      bg: '#fef3c7',
      color: '#92400e',
      border: '#fde68a',
      label: 'Cash Payment — Pay at Pickup',
      icon: '💵',
    };
  }

  return {
    bg: '#fef3c7',
    color: '#92400e',
    border: '#fde68a',
    label: 'Pay at branch',
    icon: '🏪',
  };
};

export const getIssueStatusStyle = (status) => {
  switch (status) {
    case 'resolved':
      return {
        bg: '#dcfce7',
        color: '#166534',
        border: '#86efac',
        label: 'Resolved',
        icon: '✅',
      };
    case 'open':
    default:
      return {
        bg: '#fef3c7',
        color: '#92400e',
        border: '#fde68a',
        label: 'Open / Pending',
        icon: '⏳',
      };
  }
};

export const getDriverAssignmentStyle = (hasDriver) => {
  if (hasDriver) {
    return {
      bg: '#dbeafe',
      color: '#1e40af',
      border: '#93c5fd',
      label: 'Driver Assigned',
      icon: '👨‍✈️',
    };
  }
  return {
    bg: '#fef3c7',
    color: '#92400e',
    border: '#fde68a',
    label: 'No Driver Assigned',
    icon: '⚠️',
  };
};

