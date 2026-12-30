export function canonDuoRoster() {
  throw Error('Duos are retired. The historical roster is frozen.')
}
if (process.argv[1]?.endsWith('migrate-soul-duos.mjs')) canonDuoRoster()
