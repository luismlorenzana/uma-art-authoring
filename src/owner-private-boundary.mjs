/** @param {string} path */
export const ownerPrivatePath = path => path.split(/[\\/]/).some(part =>
  /^(?:private|owner-private|owner-only|private-variants|private-art-outbox|art-private|secrets|personal-studio)$/i.test(part) || /\.private\./i.test(part))
