export function getDisplayEmail(user) {
  return user?.deletedOriginalEmail || user?.email || '—';
}

export function getDisplayUsername(user) {
  return user?.deletedOriginalUsername || user?.username || 'user';
}

export function getUserStatusMeta(user) {
  if (user?.isDeleted) {
    if (user.isPiiPurged) {
      return {
        label: 'Deleted (Purged)',
        badgeClass: 'bg-gray-800 text-gray-400 border-gray-700',
        subtitle: user.purgedAt
          ? `Purged ${new Date(user.purgedAt).toLocaleDateString()}`
          : 'PII scrubbed',
      };
    }
    const daysLeft = user.purgeAfter
      ? Math.max(
          0,
          Math.ceil((new Date(user.purgeAfter).getTime() - Date.now()) / (24 * 60 * 60 * 1000))
        )
      : null;
    return {
      label: 'Deleted',
      badgeClass: 'bg-slate-700/40 text-slate-200 border-slate-500/40',
      subtitle:
        daysLeft === null
          ? '30-day retention'
          : daysLeft === 0
            ? 'Due for purge'
            : `Purges in ${daysLeft}d`,
    };
  }

  if (user?.isBan) {
    return {
      label: 'Banned',
      badgeClass: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
      subtitle: null,
    };
  }

  if (user?.isDeactivated) {
    return {
      label: 'Deactivated',
      badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
      subtitle: null,
    };
  }

  return {
    label: 'Active',
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    subtitle: null,
  };
}
