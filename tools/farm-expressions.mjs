import { planFarmExpressions } from '../src/farm-expression-plan.ts'

const [operation, ...args] = process.argv.slice(2)
if (operation === '--help') {
  console.log('Plan the shared Spring set with plan [--all-looks | --outfits spring]. Use album-components --verify for installed coverage.')
} else if (operation === 'plan' && (args.length === 0 || args.length === 1 && args[0] === '--all-looks')) {
  console.log(JSON.stringify(planFarmExpressions()))
} else if (operation === 'plan' && args.length === 2 && args[0] === '--outfits') {
  console.log(JSON.stringify(planFarmExpressions(args[1].split(','))))
} else {
  throw Error('Outfit reviews have retired. Use the shared Spring workflow and album-components --verify.')
}
